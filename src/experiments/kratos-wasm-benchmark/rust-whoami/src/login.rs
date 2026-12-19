use super::{ShaMac, normalize_time, outcome, timestamp};
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use hmac::Mac;
use serde::Deserialize;
use serde_json::{Value, json};
use wasm_bindgen::prelude::*;

fn csrf_mac(secret: &str, browser: &str, id: &str) -> Option<ShaMac> {
    if browser.len() != 64 || !browser.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }
    let mut mac = ShaMac::new_from_slice(secret.as_bytes()).ok()?;
    mac.update(b"mapi/local/kratos/browser-login/v1\0");
    mac.update(id.as_bytes());
    mac.update(b"\0");
    mac.update(browser.as_bytes());
    Some(mac)
}

fn verifies(mac: &ShaMac, proof: &str) -> bool {
    URL_SAFE_NO_PAD
        .decode(proof)
        .is_ok_and(|tag| mac.clone().verify_slice(&tag).is_ok())
}

fn browser_mac(secret: &str, nonce: &str) -> Option<ShaMac> {
    if nonce.len() != 64 || !nonce.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }
    let mut mac = ShaMac::new_from_slice(secret.as_bytes()).ok()?;
    mac.update(b"mapi/local/kratos/browser-cookie/v1\0");
    mac.update(nonce.as_bytes());
    Some(mac)
}

#[wasm_bindgen]
pub fn seal_login_browser(nonce: &str, secret: &str) -> Option<String> {
    let tag = browser_mac(secret, nonce)?.finalize().into_bytes();
    Some(format!("{nonce}.{}", URL_SAFE_NO_PAD.encode(tag)))
}

#[wasm_bindgen]
pub fn open_login_browser(cookie: &str, secret: &str) -> Option<String> {
    let (nonce, tag) = cookie.split_once('.')?;
    verifies(&browser_mac(secret, nonce)?, tag).then(|| nonce.to_owned())
}

#[wasm_bindgen]
pub fn login_flow(
    id: &str,
    base: &str,
    issued: &str,
    expiry: &str,
    browser: &str,
    secret: &str,
) -> Option<String> {
    let proof = URL_SAFE_NO_PAD.encode(csrf_mac(secret, browser, id)?.finalize().into_bytes());
    let input = |group: &str, attributes: Value, meta: Value| json!({"type":"input", "group":group, "attributes": attributes, "messages":[], "meta":meta});
    let label = |id: u32, text: &str| json!({"label":{"id":id,"text":text,"type":"info"}});
    let mut flow = json!({
        "id":id, "organization_id":null, "type":"browser", "expires_at":expiry, "issued_at":issued,
        "request_url":format!("{base}/self-service/login/browser"),
        "created_at":issued, "updated_at":issued, "refresh":false, "requested_aal":"aal1", "state":"choose_method",
        "ui":{
            "action":format!("{base}/self-service/login?flow={id}"), "method":"POST",
            "nodes":[
                input("default",json!({"name":"csrf_token","type":"hidden","value":proof,"required":true,"disabled":false,"node_type":"input"}),json!({})),
                input("default",json!({"name":"identifier","type":"text","value":"","required":true,"disabled":false,"node_type":"input"}),label(1070004,"ID")),
                input("password",json!({"name":"password","type":"password","required":true,"autocomplete":"current-password","disabled":false,"node_type":"input"}),label(1070001,"Password")),
                input("password",json!({"name":"method","type":"submit","value":"password","disabled":false,"node_type":"input"}),label(1010022,"Sign in with password")),
            ]
        }
    });
    for key in ["created_at", "updated_at", "issued_at", "expires_at"] {
        normalize_time(flow.get_mut(key)?)?;
    }
    Some(flow.to_string())
}

#[derive(Deserialize)]
struct PasswordInput {
    method: String,
    identifier: String,
    password: String,
    #[serde(default)]
    csrf_token: String,
}

// The bridge receives a typed decision. The scoped SQL read and native verification
// happen only after the stored flow and both browser proofs pass this check.
#[wasm_bindgen]
pub fn login_decision(
    flow_json: &str,
    body: &str,
    browser: &str,
    secret: &str,
    now_ms: f64,
    submit: bool,
) -> String {
    fn decide(
        flow_json: &str,
        body: &str,
        browser: &str,
        secret: &str,
        now_ms: f64,
        submit: bool,
    ) -> Option<Value> {
        let mut flow: Value = serde_json::from_str(flow_json).ok()?;
        if flow.get("type")?.as_str()? != "browser"
            || flow.get("requested_aal")?.as_str()? != "aal1"
            || flow.get("refresh")?.as_bool()?
        {
            return Some(json!({"status":400}));
        }
        let id = flow.get("id")?.as_str()?;
        let stored = flow.get("_proof")?.as_str()?;
        let mac = csrf_mac(secret, browser, id);
        let browser_verified = mac.as_ref().is_some_and(|value| verifies(value, stored));
        if !submit && !browser_verified {
            return Some(json!({"status":403}));
        }
        let expiry = timestamp(flow.get("expires_at")?)?;
        if expiry.timestamp_millis() as f64 <= now_ms {
            return Some(
                json!({"status":410, "expiredAt":expiry.to_utc().to_rfc3339(), "sinceMs":now_ms - expiry.timestamp_millis() as f64}),
            );
        }
        if !browser_verified {
            return Some(json!({"status":403}));
        }
        flow.as_object_mut()?.remove("_proof");
        for key in ["created_at", "updated_at", "issued_at", "expires_at"] {
            normalize_time(flow.get_mut(key)?)?;
        }
        if !submit {
            return Some(json!({"status":200,"flow":flow}));
        }
        let Ok(input) = serde_json::from_str::<PasswordInput>(body) else {
            return Some(json!({"status":400}));
        };
        if !mac
            .as_ref()
            .is_some_and(|value| verifies(value, &input.csrf_token))
        {
            return Some(json!({"status":403}));
        }
        if input.method != "password"
            || input.identifier.is_empty()
            || input.identifier.len() > 320
            || input.password.is_empty()
            || input.password.len() > 4096
        {
            return Some(json!({"status":400}));
        }
        Some(
            json!({"status":200,"flow":flow,"identifier":input.identifier,"password":input.password}),
        )
    }
    decide(flow_json, body, browser, secret, now_ms, submit)
        .unwrap_or_else(|| json!({"status":404}))
        .to_string()
}

#[wasm_bindgen]
pub fn invalid_credentials(flow_json: &str, identifier: &str) -> Option<String> {
    let mut flow: Value = serde_json::from_str(flow_json).ok()?;
    for node in flow.get_mut("ui")?.get_mut("nodes")?.as_array_mut()? {
        let attributes = node.get_mut("attributes")?.as_object_mut()?;
        if attributes.get("name")?.as_str()? == "identifier" {
            attributes.insert("value".into(), json!(identifier));
        }
    }
    flow["ui"]["messages"] = json!([{"id":4000006,"text":"The provided credentials are invalid, check for spelling mistakes in your password or username, email address, or phone number.","type":"error"}]);
    Some(flow.to_string())
}

#[wasm_bindgen]
pub fn login_success(row: &str, destination: &str, now_ms: f64) -> Option<String> {
    let mut row: Value = serde_json::from_str(row).ok()?;
    let mut result = outcome(&mut row, "", now_ms)?;
    if result["status"] != 200 {
        return None;
    }
    let session = result.as_object_mut()?.remove("session")?;
    Some(json!({"session":session,"continue_with":[{"action":"redirect_browser_to","redirect_browser_to":destination}]}).to_string())
}
