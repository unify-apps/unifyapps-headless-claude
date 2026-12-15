// Loaded with `node --import` by check-plugin-test.mjs: answers every network
// call from the case named in UA_TEST_NETWORK, so nothing leaves the machine.
const CASES = JSON.parse(process.env.UA_TEST_NETWORK ?? '{}');
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const broken = (code) => Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error(code), { code }) });

globalThis.fetch = async (url, init = {}) => {
  const { hostname, pathname } = new URL(url);
  if (hostname === 'api.github.com') { if (CASES.github) throw broken(CASES.github); return json('ok'); }
  if (hostname === 'github.com') throw broken('ENOTFOUND');
  if (pathname === '/api/user-context') {
    if (CASES.tenant) throw broken(CASES.tenant);
    if (CASES.status) return new Response('', { status: CASES.status });
    if (CASES.signIn === 'ended' || !init.headers?.cookie) return json({}, 401);
    return json({ user: { id: 1, email: 'someone@example.com' }, environment: 'uat' });
  }
  const message = JSON.parse(init.body ?? '{}');
  const reply = (result) => json({ jsonrpc: '2.0', id: message.id, result });
  if (message.method === 'tools/list') {
    if (CASES.tools === 'error') return new Response('', { status: 502 });
    return reply({ tools: CASES.tools === 'none' ? [] : [{ name: 'search', inputSchema: { type: 'object' } }] });
  }
  if (CASES.hang && message.method === 'tools/call') return new Promise(() => { setInterval(() => {}, 1000); });
  const answers = { apply_object_batch: CASES.create, get_objects: CASES.get }[message.params?.name];
  if (answers) return reply({ content: [{ type: 'text', text: JSON.stringify(answers) }] });
  if (CASES.call) return reply({ isError: true, content: [{ type: 'text', text: CASES.call }] });
  return reply({ content: [{ type: 'text', text: '{"ok":true,"results":[]}' }] });
};
