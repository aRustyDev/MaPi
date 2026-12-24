use chrono::DateTime;
use hmac::{Hmac, KeyInit, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use uuid::Uuid;
use wasm_bindgen::prelude::*;
use zeroize::Zeroizing;

const PREFIX: &str = "talos_v1_";
const CLOCK_SKEW_MS: f64 = 5.0 * 60_000.0;
const MAX_KEY_AGE_MS: f64 = 365.0 * 24.0 * 60.0 * 60_000.0;

// The scoped Go reactor configures the current Talos v1 prefix and one HMAC key.
// Validate the wire proof before the host uses the public ID for its row lookup.
#[wasm_bindgen]
pub fn issued_key_id(credential: Vec<u8>, secret: Vec<u8>, now_ms: f64) -> Option<String> {
    let credential = Zeroizing::new(credential);
    let secret = Zeroizing::new(secret);
    validate_proof(std::str::from_utf8(&credential).ok()?, &secret, now_ms)
}

fn validate_proof(credential: &str, secret: &[u8], now_ms: f64) -> Option<String> {
    if secret.is_empty() || !now_ms.is_finite() {
        return None;
    }
    let (identifier, checksum) = credential.strip_prefix(PREFIX)?.split_once('_')?;
    if !(20..=128).contains(&identifier.len()) || !(10..=44).contains(&checksum.len()) {
        return None;
    }
    let signature = bs58::decode(checksum).into_vec().ok()?;
    let mut hmac = Hmac::<Sha256>::new_from_slice(secret).ok()?;
    hmac.update(
        credential
            .get(..credential.len() - checksum.len())?
            .as_bytes(),
    );
    hmac.verify_slice(&signature).ok()?;

    let decoded = bs58::decode(identifier).into_vec().ok()?;
    if !(20..=60).contains(&decoded.len()) {
        return None;
    }
    let (seconds, key_id) = std::str::from_utf8(&decoded).ok()?.split_once(':')?;
    let issued_ms = seconds.parse::<i64>().ok()? as f64 * 1_000.0;
    if issued_ms > now_ms + CLOCK_SKEW_MS || now_ms - issued_ms > MAX_KEY_AGE_MS {
        return None;
    }
    Some(Uuid::try_parse(key_id).ok()?.to_string())
}

#[derive(Deserialize)]
struct AuthorityRow {
    status: i32,
    created_at: String,
    updated_at: String,
    last_used_at: Option<String>,
    expires_at: Option<String>,
    allowed_cidrs: Option<String>,
    actor_id: Option<String>,
    scopes: String,
}

#[derive(Serialize)]
#[serde(tag = "decision", rename_all = "lowercase")]
enum Decision {
    Allow {
        #[serde(rename = "actorId")]
        actor_id: String,
        scopes: Vec<String>,
    },
    Deny,
    Unavailable,
}

#[wasm_bindgen]
pub fn assess_authority_row(row: &str, now_ms: f64) -> String {
    let decision = match serde_json::from_str(row) {
        Ok(row) if now_ms.is_finite() => decide(row, now_ms),
        _ => Decision::Unavailable,
    };
    serde_json::to_string(&decision).unwrap_or_else(|_| r#"{"decision":"unavailable"}"#.into())
}

fn decide(row: AuthorityRow, now_ms: f64) -> Decision {
    if [
        Some(row.created_at.as_str()),
        Some(row.updated_at.as_str()),
        row.last_used_at.as_deref(),
    ]
    .into_iter()
    .flatten()
    .any(|value| DateTime::parse_from_rfc3339(value).is_err())
    {
        return Decision::Unavailable;
    }
    if row.status != 1 {
        return Decision::Deny;
    }
    if let Some(expiry) = row.expires_at {
        let Ok(expiry) = DateTime::parse_from_rfc3339(&expiry) else {
            return Decision::Unavailable;
        };
        if expiry.timestamp_millis() as f64 <= now_ms {
            return Decision::Deny;
        }
    }

    // The private machine RPC has no client IP and must reject constrained keys.
    if !matches!(
        row.allowed_cidrs.as_deref(),
        None | Some("" | "[]" | "null")
    ) {
        return Decision::Deny;
    }
    let scopes = match serde_json::from_str::<Option<Vec<Option<String>>>>(&row.scopes) {
        Ok(scopes) => scopes.unwrap_or_default(),
        Err(_) if row.scopes.is_empty() => Vec::new(),
        Err(_) => return Decision::Unavailable,
    };
    match row.actor_id {
        Some(actor_id) if !actor_id.is_empty() => Decision::Allow {
            actor_id,
            scopes: scopes.into_iter().map(Option::unwrap_or_default).collect(),
        },
        _ => Decision::Deny,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn denies_bad_key_shapes_and_bounds() {
        for input in ["", "external-token", "mc_v1_key", "talos_v1_key_123"] {
            assert!(validate_proof(input, b"local synthetic secret", 999_000.0).is_none());
        }
    }

    #[test]
    fn checks_a_signed_issue_time_with_bounded_skew() {
        let now = 1_800_000_000.0 * 1_000.0;
        let secret = b"local synthetic signing key";
        let key_id = "00000000-0000-4000-8000-000000000000";
        let sign = |timestamp: i64| {
            let identifier = bs58::encode(format!("{timestamp}:{key_id}")).into_string();
            let payload = format!("{PREFIX}{identifier}_");
            let mut mac = Hmac::<Sha256>::new_from_slice(secret).unwrap();
            mac.update(payload.as_bytes());
            format!(
                "{payload}{}",
                bs58::encode(mac.finalize().into_bytes()).into_string()
            )
        };
        let valid = sign(1_800_000_000);
        assert_eq!(validate_proof(&valid, secret, now).as_deref(), Some(key_id));
        assert!(validate_proof(&valid, b"different synthetic key", now).is_none());
        assert!(validate_proof(&sign(1_800_000_301), secret, now).is_none());
        let too_old = ((now - MAX_KEY_AGE_MS) / 1_000.0) as i64 - 1;
        assert!(validate_proof(&sign(too_old), secret, now).is_none());
    }

    #[test]
    fn unavailable_on_corrupt_row() {
        let row = r#"{"status":1,"created_at":"2026-01-01T00:00:00Z","updated_at":"2026-01-01T00:00:00Z","last_used_at":null,"expires_at":null,"allowed_cidrs":null,"actor_id":"actor","scopes":"{}"}"#;
        assert_eq!(
            assess_authority_row(row, 999_000.0),
            r#"{"decision":"unavailable"}"#
        );
    }
}
