SELECT json_build_object('session', json_build_object(
  'id', s.id, 'active', s.active, 'expires_at', s.expires_at,
  'authenticated_at', s.authenticated_at, 'issued_at', s.issued_at,
  'authentication_methods', s.authentication_methods,
  '_available_aal', i.available_aal,
  '_credential_types', COALESCE((
    SELECT json_agg(DISTINCT ct.name ORDER BY ct.name)
    FROM identity_credentials c
    JOIN identity_credential_types ct ON ct.id = c.identity_credential_type_id
    WHERE c.identity_id = i.id AND c.nid = i.nid
  ), '[]'::json),
  'devices', (
    SELECT json_agg(json_build_object(
      'id', d.id, 'ip_address', d.ip_address, 'user_agent', d.user_agent, 'location', d.location
    ) ORDER BY d.id)
    FROM session_devices d WHERE d.session_id = s.id AND d.nid = s.nid
  ),
  'identity', json_build_object(
    'id', i.id, 'schema_id', i.schema_id,
    'schema_url', $3::text,
    'state', i.state, 'state_changed_at', i.state_changed_at, 'traits', i.traits,
    'metadata_public', i.metadata_public, 'created_at', i.created_at, 'updated_at', i.updated_at,
    'external_id', i.external_id, 'organization_id', i.organization_id,
    'verifiable_addresses', (
      SELECT json_agg(json_build_object(
        'id', a.id, 'value', a.value, 'verified', a.verified, 'via', a.via, 'status', a.status,
        'verified_at', a.verified_at, 'created_at', a.created_at, 'updated_at', a.updated_at
      ) ORDER BY a.id)
      FROM identity_verifiable_addresses a WHERE a.identity_id = i.id AND a.nid = i.nid
    ),
    'recovery_addresses', (
      SELECT json_agg(json_build_object(
        'id', a.id, 'value', a.value, 'via', a.via, 'created_at', a.created_at, 'updated_at', a.updated_at
      ) ORDER BY a.id)
      FROM identity_recovery_addresses a WHERE a.identity_id = i.id AND a.nid = i.nid
    )
  )
))::text AS payload
FROM sessions s
JOIN identities i ON i.id = s.identity_id AND i.nid = s.nid
WHERE s.token = $1 AND s.nid = $2 AND i.schema_id = 'default'
