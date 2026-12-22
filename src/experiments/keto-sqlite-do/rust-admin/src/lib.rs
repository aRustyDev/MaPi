use serde::Deserialize;
use sha2::{Digest, Sha256};
use wasm_bindgen::prelude::wasm_bindgen;

// Pin the two enrolled OPL programs from owner-snapshot/keto-policy.mjs.
// The Rust implementation deliberately supports this private subset only.
const MUTATION_POLICY: &str = "3637bdb60879e1a284087a7708399f580b6ca4b84dc9b445ef3158e35d69ca0d";
const ROSTER_POLICY: &str = "5438a62bc285a1d02f2a1fcebe4bdb4dbb1bd20bffe37e5aead7e1b882b932f2";
const MAX_SNAPSHOT_BYTES: usize = 64 * 1024;
const MAX_ROWS: usize = 100;

type CatalogRow = (String, String, String, String, String, Option<String>);

#[derive(Deserialize)]
struct Snapshot {
    version: u32,
    principal: String,
    catalog: Vec<CatalogRow>,
    user: Vec<(String, String)>,
    assignments: Vec<Assignment>,
    members: Vec<(String, String, String, String)>,
}

#[derive(Deserialize)]
struct Assignment(
    String,
    String,
    String,
    String,
    String,
    String,
    String,
    Option<String>,
    Option<String>,
    Option<String>,
    Option<String>,
);

impl Assignment {
    fn eligible(&self, catalog: &str, list: bool) -> bool {
        let Self(
            _assignment_id,
            catalog_id,
            _,
            _,
            object,
            relation,
            scope,
            team,
            resource,
            expiry,
            revoked,
        ) = self;
        catalog_id == catalog
            && object == "project"
            && scope == "project"
            && team.is_none()
            && resource.is_none()
            && expiry.is_none()
            && revoked.is_none()
            && (relation == "admin" || list && matches!(relation.as_str(), "viewer" | "editor"))
    }
}

fn allows(snapshot: &str, action: &str, policy: &str) -> Result<bool, ()> {
    let (list, enrolled) = match action {
        "list" => (true, ROSTER_POLICY),
        "create" | "delete" => (false, MUTATION_POLICY),
        _ => return Err(()),
    };
    if snapshot.len() > MAX_SNAPSHOT_BYTES || format!("{:x}", Sha256::digest(policy)) != enrolled {
        return Err(());
    }
    let snapshot: Snapshot = serde_json::from_str(snapshot).map_err(|_| ())?;
    if snapshot.version != 1 {
        return Ok(false);
    }
    if snapshot.catalog.len() != 1
        || snapshot.assignments.len() > MAX_ROWS
        || snapshot.members.len() > MAX_ROWS
    {
        return Err(());
    }
    if !matches!(snapshot.user.as_slice(), [(user, status)] if user == &snapshot.principal && status == "active")
    {
        return Ok(false);
    }

    let catalog = &snapshot.catalog[0].0;
    Ok(snapshot.assignments.iter().any(|assignment| {
        let Assignment(_, _, kind, principal, ..) = assignment;
        assignment.eligible(catalog, list)
            && match kind.as_str() {
                "user" => principal == &snapshot.principal,
                "team" => snapshot.members.iter().any(|(kind, user, set, team)| {
                    kind == "user"
                        && user == &snapshot.principal
                        && set == "team"
                        && team == principal
                }),
                _ => false,
            }
    }))
}

#[wasm_bindgen]
pub fn evaluate(snapshot: &str, action: &str, policy: &str) -> i32 {
    match allows(snapshot, action, policy) {
        Ok(false) => 0,
        Ok(true) => 1,
        Err(()) => -1,
    }
}
