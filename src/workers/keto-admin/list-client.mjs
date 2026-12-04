// The private Admin client keeps the transport error code distinct from its
// restart action, so callers can discard the continuation and fetch page one.
export function decodeProjectAdminList(status, text) {
  let body;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    return { type: 'error', status };
  }
  if (status === 200 && Array.isArray(body?.admins)) {
    return { type: 'page', status, admins: body.admins, nextPageToken: body.next_page_token ?? null };
  }
  if (status === 409 && body?.code === 'mapi.admin_list_restart' && !Object.hasOwn(body, 'admins') &&
      !Object.hasOwn(body, 'next_page_token')) {
    return { type: 'list_restart_required', status, admins: [] };
  }
  return { type: 'error', status };
}
