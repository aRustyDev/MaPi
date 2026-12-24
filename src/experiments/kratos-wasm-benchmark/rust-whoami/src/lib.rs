use base64::{Engine, engine::general_purpose::URL_SAFE};
use chrono::{DateTime, NaiveDateTime, SecondsFormat};
use hmac::{Hmac, Mac};
use serde_json::{Value, json};
use sha2::Sha256;
use wasm_bindgen::prelude::*;

#[cfg(feature = "login")]
mod login;

const COOKIE: &str = "ory_kratos_session";
// Stock v26.2.0 only emits map[interface{}]interface{} with string keys and values here.
const GOB_MAP: &[u8] = b"\x0d\x7f\x04\x01\x02\xff\x80\x00\x01\x10\x01\x10\x00\x00";
const STRING_TYPE: &[u8] = b"\x06string\x0c";
type ShaMac = Hmac<Sha256>;

fn cookie_mac(key: &str, content: &[u8]) -> ShaMac {
    let mut mac = ShaMac::new_from_slice(key.as_bytes()).expect("HMAC accepts arbitrary keys");
    mac.update(COOKIE.as_bytes());
    mac.update(b"|");
    mac.update(content);
    mac
}

#[wasm_bindgen]
pub fn verify_cookie(value: &str, key: &str, now_ms: f64) -> Option<Vec<u8>> {
    if value.len() > 4096 {
        return None;
    }
    let message = URL_SAFE.decode(value).ok()?;
    let mut parts = message.splitn(3, |byte| *byte == b'|');
    let (issued, encrypted, tag) = (parts.next()?, parts.next()?, parts.next()?);
    cookie_mac(key, message.get(..issued.len() + 1 + encrypted.len())?)
        .verify_slice(tag)
        .ok()?;
    let issued = std::str::from_utf8(issued).ok()?.parse::<i64>().ok()?;
    if issued < (now_ms / 1000.0) as i64 - 86400 {
        return None;
    }
    URL_SAFE
        .decode(encrypted)
        .ok()
        .filter(|bytes| bytes.len() > 16)
}

#[wasm_bindgen]
pub fn sign_cookie(ciphertext: &[u8], key: &str, now_ms: f64) -> String {
    let mut message = format!(
        "{}|{}",
        (now_ms / 1000.0) as i64,
        URL_SAFE.encode(ciphertext)
    )
    .into_bytes();
    let mac = cookie_mac(key, &message).finalize().into_bytes();
    message.push(b'|');
    message.extend_from_slice(&mac);
    URL_SAFE.encode(&message)
}

fn gob_uint(data: &mut &[u8]) -> Option<usize> {
    let (&first, rest) = data.split_first()?;
    *data = rest;
    if first <= 127 {
        return Some(first.into());
    }
    let size = usize::from(0u8.wrapping_sub(first));
    if size > 4 {
        return None;
    }
    let (bytes, rest) = data.split_at_checked(size)?;
    *data = rest;
    Some(
        bytes
            .iter()
            .fold(0, |number, byte| number * 256 + usize::from(*byte)),
    )
}

fn gob_string<'a>(data: &mut &'a [u8]) -> Option<&'a str> {
    *data = data.strip_prefix(STRING_TYPE)?;
    let size = gob_uint(data)?;
    let (value, rest) = data.split_at_checked(size)?;
    let mut value = value.strip_prefix(&[0])?;
    let size = gob_uint(&mut value)?;
    if size != value.len() {
        return None;
    }
    *data = rest;
    std::str::from_utf8(value).ok()
}

#[wasm_bindgen]
pub fn decode_cookie(plaintext: &[u8]) -> Option<String> {
    let mut data = plaintext.strip_prefix(GOB_MAP)?;
    if gob_uint(&mut data)? != data.len() {
        return None;
    }
    data = data.strip_prefix(b"\xff\x80\x00\x03")?;
    let (mut token, mut expiry, mut nonce) = (None, None, None);
    for _ in 0..3 {
        let field = match gob_string(&mut data)? {
            "session_token" => &mut token,
            "expires_at" => &mut expiry,
            "nonce" => &mut nonce,
            _ => return None,
        };
        if field.replace(gob_string(&mut data)?).is_some() {
            return None;
        }
    }
    if !data.is_empty() || token?.is_empty() || nonce?.is_empty() {
        return None;
    }
    Some(json!({"token": token?, "expiry": expiry?}).to_string())
}

#[wasm_bindgen]
pub fn encode_cookie(token: &str, expiry: &str, nonce: &str) -> Option<Vec<u8>> {
    fn string(out: &mut Vec<u8>, val: &str) -> Option<()> {
        if val.len() > 125 {
            return None;
        }
        let len = val.len() as u8;
        out.extend_from_slice(STRING_TYPE);
        out.extend_from_slice(&[len + 2, 0, len]);
        out.extend_from_slice(val.as_bytes());
        Some(())
    }
    let mut body = b"\xff\x80\x00\x03".to_vec();
    for (key, value) in [
        ("session_token", token),
        ("expires_at", expiry),
        ("nonce", nonce),
    ] {
        string(&mut body, key)?;
        string(&mut body, value)?;
    }
    let mut data = GOB_MAP.to_vec();
    let size = u8::try_from(body.len()).ok()?;
    if size >= 128 {
        data.push(255);
    }
    data.push(size);
    data.extend(body);
    Some(data)
}

fn timestamp(value: &Value) -> Option<DateTime<chrono::FixedOffset>> {
    let text = value.as_str()?;
    DateTime::parse_from_rfc3339(text).ok().or_else(|| {
        // The pinned PostgreSQL schema stores several UTC values without a zone.
        Some(
            NaiveDateTime::parse_from_str(text, "%Y-%m-%dT%H:%M:%S%.f")
                .ok()?
                .and_utc()
                .fixed_offset(),
        )
    })
}

fn normalize_time(value: &mut Value) -> Option<()> {
    *value = json!(
        timestamp(value)?
            .to_utc()
            .to_rfc3339_opts(SecondsFormat::AutoSi, true)
    );
    // Go's RFC3339Nano encoding drops all trailing fractional zeroes.
    if let Some(text) = value.as_str().filter(|text| text.contains('.')) {
        let text = text
            .strip_suffix('Z')?
            .trim_end_matches('0')
            .trim_end_matches('.');
        *value = json!(format!("{text}Z"));
    }
    Some(())
}

fn outcome(row: &mut Value, cookie_expiry: &str, now_ms: f64) -> Option<Value> {
    let session = row.get_mut("session")?.as_object_mut()?;
    let expiry = timestamp(session.get("expires_at")?)?;
    if !session.get("active")?.as_bool()?
        || (expiry.timestamp_micros() as f64) / 1000.0 <= now_ms
        || session.get("identity")?.get("state")?.as_str()? != "active"
    {
        return None;
    }

    let (mut first, mut second) = (false, false);
    for method in session.get("authentication_methods")?.as_array()? {
        match method.get("aal").and_then(Value::as_str) {
            Some("aal1") => first = true,
            Some("aal2") => second = true,
            _ => return None,
        }
    }
    if !first {
        return None;
    }

    let available = session.remove("_available_aal")?;
    let credential_types = session.remove("_credential_types")?;
    if !second {
        match available.as_str() {
            Some("aal2") => return Some(json!({"status": 403})),
            Some("aal0" | "aal1") | None => {
                // The experiment covers password identities under highest_available.
                // Unknown methods could introduce a second factor and must fail closed.
                if credential_types != json!(["password"]) {
                    return None;
                }
            }
            _ => return None,
        }
    }
    session.insert(
        "authenticator_assurance_level".into(),
        json!(if second { "aal2" } else { "aal1" }),
    );
    for key in ["expires_at", "issued_at", "authenticated_at"] {
        normalize_time(session.get_mut(key)?)?;
    }
    let identity = session.get_mut("identity")?.as_object_mut()?;
    if identity
        .get("external_id")
        .is_some_and(|value| value.is_null() || value == "")
    {
        identity.remove("external_id");
    }
    for key in ["created_at", "updated_at", "state_changed_at"] {
        if let Some(date) = identity.get_mut(key).filter(|value| !value.is_null()) {
            normalize_time(date)?;
        }
    }
    for key in ["verifiable_addresses", "recovery_addresses"] {
        if let Some(addresses) = identity.get_mut(key).and_then(Value::as_array_mut) {
            for address in addresses {
                let address = address.as_object_mut()?;
                if address.get("verified_at").is_some_and(Value::is_null) {
                    address.remove("verified_at");
                }
                for key in ["created_at", "updated_at", "verified_at"] {
                    if let Some(date) = address.get_mut(key).filter(|value| !value.is_null()) {
                        normalize_time(date)?;
                    }
                }
            }
        } else {
            identity.remove(key);
        }
    }
    for method in session.get_mut("authentication_methods")?.as_array_mut()? {
        normalize_time(method.get_mut("completed_at")?)?;
    }
    let refresh = if cookie_expiry.is_empty() {
        false
    } else {
        DateTime::parse_from_rfc3339(cookie_expiry).map_or(true, |existing| existing < expiry)
    };
    Some(json!({"status": 200, "session": session, "refresh": refresh}))
}

#[wasm_bindgen]
pub fn evaluate_session(row: &str, cookie_expiry: &str, now_ms: f64) -> String {
    serde_json::from_str(row)
        .ok()
        .and_then(|mut row| outcome(&mut row, cookie_expiry, now_ms))
        .unwrap_or_else(|| json!({"status": 401}))
        .to_string()
}
