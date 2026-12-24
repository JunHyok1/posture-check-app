// The OS remains authoritative, including after revocation or a one-time grant.
export async function cameraAccess(read, request, retry = false) {
  const current = await read();
  if (current.granted || !current.canAskAgain) return current;
  if (current.status === 'undetermined' || retry) return request();
  return current;
}
