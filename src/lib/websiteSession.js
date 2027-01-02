// Isolated to the jaw_ai_website: ten hours from successful login, never renewed.
export const WEBSITE_SESSION_MS = 10 * 60 * 60 * 1000;
export const WEBSITE_SESSION_KEY = 'jaw-website-session-v1';
export function makeWebsiteSession(token, now = Date.now()) {
  if (typeof token !== 'string' || !token || token.length > 8192)
    throw Error('Missing session token');
  return { token, issuedAt:now, expiresAt:now+WEBSITE_SESSION_MS };
}
export function validWebsiteSession(record, now = Date.now()) {
  return Boolean(record && typeof record.token === 'string' && record.token.length>0 &&
    record.token.length<=8192 && Number.isSafeInteger(record.issuedAt) &&
    Number.isSafeInteger(record.expiresAt) &&
    record.expiresAt-record.issuedAt===WEBSITE_SESSION_MS &&
    record.issuedAt<=now+60000 && record.expiresAt>now);
}
