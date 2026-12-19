//! Rust/Wasm contract core for the disposable H16 signed issuer arm.
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use serde::{Deserialize, Serialize, de::DeserializeOwned};
use sha2::{Digest, Sha256, Sha384};
use subtle::ConstantTimeEq;
use wasm_bindgen::prelude::*;

fn parse<T: DeserializeOwned>(input: &str) -> Result<T, JsError> {
    serde_json::from_str(input).map_err(|_| JsError::new("invalid issuer input"))
}

fn encode<T: Serialize>(value: &T) -> Result<String, JsError> {
    serde_json::to_vec(value)
        .map(|bytes| URL_SAFE_NO_PAD.encode(bytes))
        .map_err(|_| JsError::new("invalid issuer output"))
}

fn decode<T: DeserializeOwned>(value: &str) -> Option<T> {
    let bytes = URL_SAFE_NO_PAD.decode(value).ok()?;
    serde_json::from_slice(&bytes).ok()
}

#[wasm_bindgen]
pub fn digest(value: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha384::digest(value.as_bytes()))
}

#[wasm_bindgen]
pub fn secret_matches(presented: &str, expected_digest: &str) -> bool {
    bool::from(
        digest(presented)
            .as_bytes()
            .ct_eq(expected_digest.as_bytes()),
    )
}

#[wasm_bindgen]
pub fn pkce_matches(verifier: &str, challenge: &str) -> bool {
    (43..=128).contains(&verifier.len())
        && verifier
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"-._~".contains(&b))
        && bool::from(
            URL_SAFE_NO_PAD
                .encode(Sha256::digest(verifier.as_bytes()))
                .as_bytes()
                .ct_eq(challenge.as_bytes()),
        )
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Header {
    alg: String,
    kid: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    typ: Option<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Mint {
    issuer: String,
    client: String,
    subject: String,
    scopes: String,
    auth_time: u64,
    nonce: Option<String>,
    now: u64,
    jti: String,
    kid: String,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Access {
    iss: String,
    sub: String,
    aud: [String; 1],
    client_id: String,
    scope: String,
    iat: u64,
    exp: u64,
    jti: String,
}

#[derive(Serialize)]
struct Id {
    iss: String,
    sub: String,
    aud: [String; 1],
    iat: u64,
    exp: u64,
    jti: String,
    auth_time: u64,
    at_hash: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    nonce: Option<String>,
}

const TTL: u64 = 300;

fn signed_input<T: Serialize>(kid: String, typ: &str, claims: &T) -> Result<String, JsError> {
    if kid.is_empty() {
        return Err(JsError::new("missing signing purpose"));
    }
    let header = Header {
        alg: "RS256".to_owned(),
        kid,
        typ: Some(typ.to_owned()),
    };
    Ok(format!("{}.{}", encode(&header)?, encode(claims)?))
}

#[wasm_bindgen]
pub fn access_input(request: &str) -> Result<String, JsError> {
    let mint: Mint = parse(request)?;
    let audience = userinfo_url(&mint.issuer);
    signed_input(
        mint.kid,
        "at+jwt",
        &Access {
            iss: mint.issuer,
            sub: mint.subject,
            aud: [audience],
            client_id: mint.client,
            scope: mint.scopes,
            iat: mint.now,
            exp: mint.now.saturating_add(TTL),
            jti: mint.jti,
        },
    )
}

#[wasm_bindgen]
pub fn id_input(request: &str, access: &str) -> Result<String, JsError> {
    let mint: Mint = parse(request)?;
    let at_hash = URL_SAFE_NO_PAD.encode(&Sha256::digest(access.as_bytes())[..16]);
    signed_input(
        mint.kid,
        "JWT",
        &Id {
            iss: mint.issuer,
            sub: mint.subject,
            aud: [mint.client],
            iat: mint.now,
            exp: mint.now.saturating_add(TTL),
            jti: mint.jti,
            auth_time: mint.auth_time,
            at_hash,
            nonce: mint.nonce,
        },
    )
}

fn userinfo_url(issuer: &str) -> String {
    format!("{issuer}/userinfo")
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct AccessScope {
    issuer: String,
    client: String,
    subject: String,
    scopes: String,
    now: u64,
    kid: String,
}

// The host verifies the signature using the one trusted access key selected
// from the issuer-owned scope before exposing the result of this check.
#[wasm_bindgen]
pub fn access_claims_match(compact: &str, scope: &str) -> bool {
    let Ok(scope) = serde_json::from_str::<AccessScope>(scope) else {
        return false;
    };
    let mut parts = compact.split('.');
    let (Some(header), Some(claims), Some(signature), None) =
        (parts.next(), parts.next(), parts.next(), parts.next())
    else {
        return false;
    };
    let (Some(header), Some(access)) = (decode::<Header>(header), decode::<Access>(claims)) else {
        return false;
    };
    !signature.is_empty()
        && header.alg == "RS256"
        && header.kid == scope.kid
        && header.typ.as_deref() == Some("at+jwt")
        && access.iss == scope.issuer
        && access.aud[0] == userinfo_url(&scope.issuer)
        && access.client_id == scope.client
        && access.sub == scope.subject
        && access.scope == scope.scopes
        && !access.jti.is_empty()
        && access.iat <= scope.now.saturating_add(30)
        && access.exp > scope.now
        && access.exp > access.iat
        && access.exp - access.iat <= TTL
}

#[derive(Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
enum Live {
    Active,
    Inactive,
    Unavailable,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Decision {
    owner_available: bool,
    session: Live,
    grant_issuer: String,
    expected_issuer: String,
    grant_client: String,
    expected_client: String,
    bound_epoch: u64,
    current_epoch: u64,
    bound_generation: u64,
    active_generation: Option<u64>,
    grant_closed: bool,
    expires: u64,
    now: u64,
    receipt_matches: bool,
}

// Evaluate the final immutable snapshot under the host's synchronous owner
// transaction. The host must transition the original receipt before release.
#[wasm_bindgen]
pub fn final_decision(snapshot: &str) -> Result<String, JsError> {
    let state: Decision = parse(snapshot)?;
    Ok(
        if !state.owner_available || state.session == Live::Unavailable || !state.receipt_matches {
            "unavailable"
        } else if state.session != Live::Active
            || state.grant_issuer != state.expected_issuer
            || state.grant_client != state.expected_client
            || state.bound_epoch == 0
            || state.bound_epoch != state.current_epoch
            || state.bound_generation == 0
            || Some(state.bound_generation) != state.active_generation
            || state.grant_closed
            || state.now >= state.expires
        {
            "denied"
        } else {
            "allowed"
        }
        .to_owned(),
    )
}
