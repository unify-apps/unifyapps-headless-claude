// The only place a tenant cookie is attached to a request. A tenant's cookie
// goes to that tenant's host, or to a subdomain of it when the caller names a
// base on one (the MCP service), and nowhere else.
//
// Whether a tenant serves these tools at all is decided server-side: the
// tenant's NEBULA_MCP_TOOLS module gates the llm-tools MCP routes. This file
// sends whatever it is asked to send.
import fs from 'node:fs';
import tls from 'node:tls';
import { normalizeTenant, UaError } from '../lib/contracts.mjs';
import { readCookie, readExtraCookies } from './auth.mjs';

export const USER_CONTEXT_PATH = '/api/user-context';

// Node's fetch sends `User-Agent: node`. Some tenants sit behind a WAF that
// refuses a User-Agent under 6 characters (403, AAHDR0011), which broke
// sign-in and left every MCP bridge with no tools. So every request names us.
const version = (() => {
  try { return JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version; }
  catch { return 'unknown'; }
})();
export const USER_AGENT = `UnifyAppsHeadless/${version}`;

// A company network that inspects HTTPS through a security proxy re-signs
// it with the company's own certificate. The computer trusts that certificate,
// but Node trusts only its own list, so every tenant call failed with
// SELF_SIGNED_CERT_IN_CHAIN. This trusts the computer's certificates too, as
// `node --use-system-ca` does, once, before the first tenant call (reading them
// takes about 25 ms). setDefaultCACertificates needs Node 22.19 or later; an
// older Node keeps its own list. Answers what happened: 'added', 'skipped' (no
// setDefaultCACertificates) or 'failed' (the store could not be read), which
// the error below uses to say what to do.
const trusted = new WeakMap();
export function trustSystemCertificates(api = tls) {
  if (trusted.has(api)) return trusted.get(api);
  let result = 'skipped';
  if (typeof api.setDefaultCACertificates === 'function') {
    try {
      api.setDefaultCACertificates([...api.getCACertificates('default'), ...api.getCACertificates('system')]);
      result = 'added';
    } catch { result = 'failed'; /* keep Node's own list */ }
  }
  trusted.set(api, result);
  return result;
}

// The codes Node gives a certificate chain it does not trust.
const UNTRUSTED_CERTIFICATE = new Set(['SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'DEPTH_ZERO_SELF_SIGNED_CERT']);

/** A refused certificate, said as what to do; any other error as it is. When
 * the computer's certificates were added, Node and the computer both refuse it,
 * so only the computer's owner can fix it; otherwise a newer Node or the flag does. */
export function certificateError(error, host, trust = trustSystemCertificates()) {
  const code = error?.cause?.code;
  if (!UNTRUSTED_CERTIFICATE.has(code)) return error;
  const what = trust === 'added'
    ? `This computer does not trust that certificate either. A company network that inspects HTTPS re-signs it with its own certificate: ask your IT team to add the company's certificate to this computer, then restart the agent.`
    : `A company network that inspects HTTPS re-signs it with its own certificate, and this Node cannot read the computer's certificates. Update Node to 22.19 or later, or set NODE_OPTIONS=--use-system-ca (Node 22.15 or later); then restart the agent and try again.`;
  return new UaError('PLATFORM_UNREACHABLE', `${host} answered with a certificate Node does not trust (${code}). ${what}`,
    { host, reason: 'certificate' });
}

// Joining strings is not enough: "https://<host>" + "@evil.com/x" is a URL
// whose host is evil.com. So the finished URL is parsed and its host checked.
export function tenantUrl(tenant, pathname, { base } = {}) {
  const host = normalizeTenant(tenant);
  if (!host) throw new UaError('USAGE', 'A tenant is required.');
  const value = String(pathname ?? '');
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    throw new UaError('USAGE', `The tenant path must start with a single "/".`);
  }
  const root = new URL(base ?? `https://${host}`);
  const url = new URL(root.origin + root.pathname.replace(/\/+$/u, '') + value);
  const onHost = url.hostname === host || (base !== undefined && url.hostname.endsWith(`.${host}`));
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !onHost) {
    throw new UaError('USAGE', `The ${host} login is sent only to ${host}.`);
  }
  return url.href;
}

/**
 * fetch() with the tenant's cookie. `cookie` is for callers that already hold
 * the session (the MCP bridge, tests); otherwise the saved one is read. The
 * host's saved extra cookies ride along after `_at`; `extraCookies` sends
 * these pairs instead, for login to check a set before it saves it.
 * A redirect is refused unless the caller asks for `manual`, which never
 * follows it, so the cookie cannot ride a redirect to another host.
 */
export async function tenantFetch(tenant, pathname, init = {}, { base, cookie, extraCookies, fetchImpl = fetch } = {}) {
  const host = normalizeTenant(tenant);
  const url = tenantUrl(host, pathname, { base });
  const value = cookie ?? readCookie(host);
  if (!value) throw new UaError('AUTH_EXPIRED', { host });
  const extra = (extraCookies ?? readExtraCookies(host)).map(({ name, value: v }) => `; ${name}=${v}`).join('');
  trustSystemCertificates();
  try {
    return await fetchImpl(url, {
      ...init,
      redirect: init.redirect === 'manual' ? 'manual' : 'error',
      headers: { 'user-agent': USER_AGENT, ...init.headers, cookie: `_at=${value}${extra}` },
    });
  } catch (error) { throw certificateError(error, host); }
}
