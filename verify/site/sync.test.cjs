const test = require('node:test');
const assert = require('node:assert/strict');
const { boot: bootReader } = require('./reader-harness.cjs');

const en = [
  { id: '101-a', slug: 'chapter-1-a', title: 'Chapter 1: A', nav: 'A', num: '1', part: 'Part 1', md: '# Chapter 1: A\n\nText.' },
  { id: '102-b', slug: 'chapter-2-b', title: 'Chapter 2: B', nav: 'B', num: '2', part: 'Part 1', md: '# Chapter 2: B\n\nText.' },
  { id: '999-whats-new', slug: 'whats-new', title: "What's New", nav: "What's New", num: '', part: "What's New", md: '# What\'s New\n\nNothing.' }
];
const uk = en.map(c => ({ ...c, anchors: [c.slug] }));
const CONFIG = { url: 'https://example.supabase.co/', anonKey: 'sb_publishable_test' };

// An in-memory copy of supabase/schema.sql's sync_get / sync_put (same version rules).
function fakeServer({ failPuts = 0 } = {}) {
  const rows = new Map(); const calls = []; let fails = failPuts;
  const fetch = async (url, init) => {
    const name = url.split('/rpc/')[1]; const body = JSON.parse(init.body);
    calls.push({ name, url, headers: init.headers, body });
    if (name === 'sync_get') {
      const r = rows.get(body.p_key);
      return { ok: true, json: async () => r ? { data: structuredClone(r.data), version: r.version } : { data: {}, version: 0 } };
    }
    const r = rows.get(body.p_key);
    if (fails > 0) { fails--; return { ok: true, json: async () => ({ ok: false, data: r?.data || {}, version: r?.version || 0 }) }; }
    if ((r ? r.version : 0) !== body.p_version) return { ok: true, json: async () => ({ ok: false, data: r.data, version: r.version }) };
    const next = { data: structuredClone(body.p_data), version: (r ? r.version : 0) + 1 };
    rows.set(body.p_key, next);
    return { ok: true, json: async () => ({ ok: true, version: next.version }) };
  };
  return { fetch, rows, calls };
}
const device = (server, storage = {}) => bootReader({ en, uk, storage, sync: CONFIG, fetch: server.fetch });
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
const click = (app, id) => app.elements[id].listeners.click();
const bm = (app, slug) => JSON.parse(app.storage['bm:' + slug] || 'null');
const pos = (app, slug) => JSON.parse(app.storage['pos:' + slug] || 'null');

test('the sync row is hidden unless a Supabase project is configured', () => {
  assert.equal(bootReader({ en, uk }).elements.syncRow.hidden, true);
  assert.equal(device(fakeServer()).elements.syncRow.hidden, false);
});

const type = (app, nick) => { app.elements.syncInput.value = nick; return click(app, 'syncJoin'); };

test('an unknown nickname asks before creating the account; confirming uploads local progress', async () => {
  const server = fakeServer();
  const a = device(server, { 'pos:chapter-1-a': '{"p":40,"d":0,"i":3}' });
  await type(a, '  Malyna '); await settle();
  assert.equal(a.storage.sync_nick, undefined);            // nothing is created yet
  assert.equal(server.rows.size, 0);
  assert.equal(a.elements.syncConfirm.hidden, false);
  assert.match(a.elements.syncConfirmText.textContent, /malyna/);
  await click(a, 'syncCreate'); await settle();
  assert.equal(a.storage.sync_nick, 'malyna');
  assert.equal(a.elements.syncOn.hidden, false);
  assert.equal(a.elements.syncConfirm.hidden, true);
  assert.match(a.elements.syncNickText.textContent, /malyna/);
  const row = server.rows.get('u:malyna');
  assert.equal(row.data['chapter-1-a'].p, 40);
  assert.equal(row.data['chapter-1-a'].i, 3);
  const get = server.calls[0];
  assert.equal(get.url, 'https://example.supabase.co/rest/v1/rpc/sync_get');
  assert.equal(get.headers.apikey, CONFIG.anonKey);
  assert.equal(get.headers.Authorization, undefined);   // publishable keys are not JWTs
});

test('cancelling the confirmation creates nothing', async () => {
  const server = fakeServer();
  const a = device(server);
  await type(a, 'typo'); await settle(); await click(a, 'syncCancel');
  assert.equal(a.elements.syncConfirm.hidden, true);
  assert.equal(a.elements.syncOff.hidden, false);
  assert.equal(server.rows.size, 0);
  assert.equal(a.storage.sync_nick, undefined);
});

test('two devices converge: the larger progress wins and finished stays finished', async () => {
  const server = fakeServer();
  const a = device(server, { 'pos:chapter-1-a': '{"p":40,"d":0,"i":3}', 'pos:chapter-2-b': '{"p":100,"d":1,"i":9}' });
  await type(a, 'malyna'); await settle(); await click(a, 'syncCreate'); await settle();
  const b = device(server, { 'pos:chapter-1-a': '{"p":70,"d":0,"i":8}', 'pos:chapter-2-b': '{"p":20,"d":0,"i":1}' });
  await type(b, 'MALYNA'); await settle();                 // known nickname: connects without asking
  assert.equal(b.elements.syncConfirm.hidden, true);
  assert.equal(b.storage.sync_nick, 'malyna');
  assert.deepEqual([pos(b, 'chapter-1-a').p, pos(b, 'chapter-1-a').i], [70, 8]);
  assert.deepEqual([pos(b, 'chapter-2-b').p, pos(b, 'chapter-2-b').d], [100, 1]);
  click(a, 'syncNow'); await settle();
  assert.deepEqual([pos(a, 'chapter-1-a').p, pos(a, 'chapter-1-a').i], [70, 8]);
  const stored = server.rows.get('u:malyna').data['chapter-1-a'];
  assert.deepEqual([stored.p, stored.i], [70, 8]);
});

test('a reset made after the progress beats it on every device, and later reading counts again', async () => {
  const server = fakeServer();
  const a = device(server, { 'pos:chapter-1-a': '{"p":60,"d":0,"i":5,"t":1000}' });
  await type(a, 'malyna'); await settle(); await click(a, 'syncCreate'); await settle();
  const b = device(server, { sync_nick: 'malyna', 'pos:chapter-1-a': '{"p":0,"d":0,"i":0,"t":2000,"z":1}' });
  await settle();                                   // the boot sync pushes B's reset
  click(a, 'syncNow'); await settle();
  assert.equal(pos(a, 'chapter-1-a').p, 0);
  assert.equal(pos(a, 'chapter-1-a').z, 1);
  a.storage['pos:chapter-1-a'] = '{"p":15,"d":0,"i":2,"t":3000}';   // A reads again afterwards
  click(a, 'syncNow'); await settle(); click(b, 'syncNow'); await settle();
  assert.equal(pos(b, 'chapter-1-a').p, 15);
});

test('a write that loses a race is merged again and retried', async () => {
  const server = fakeServer({ failPuts: 1 });
  const a = device(server, { 'pos:chapter-1-a': '{"p":30,"d":0,"i":2}' });
  await type(a, 'malyna'); await settle(); await click(a, 'syncCreate'); await settle();
  assert.equal(server.calls.filter(c => c.name === 'sync_put').length, 2);
  assert.equal(server.rows.get('u:malyna').data['chapter-1-a'].p, 30);
  assert.match(a.elements.syncStatus.textContent, /Synced|Синхронізовано/);
});

test('an invalid nickname is refused without touching the network', async () => {
  const server = fakeServer();
  const a = device(server);
  for (const bad of ['', 'ab', 'has space', 'x'.repeat(33), 'a/b']) { await type(a, bad); await settle(); }
  assert.equal(server.calls.length, 0);
  assert.equal(a.storage.sync_nick, undefined);
  await type(a, 'Андрій_01'); await settle();               // letters of any script are fine
  assert.equal(server.calls.length, 1);
});

test('an unreachable server leaves local progress alone and says so', async () => {
  const a = bootReader({ en, uk, sync: CONFIG, storage: { 'pos:chapter-1-a': '{"p":50,"d":0,"i":4}' },
    fetch: async () => { throw new Error('offline'); } });
  await type(a, 'malyna'); await settle();
  assert.equal(a.storage.sync_nick, undefined);
  assert.equal(pos(a, 'chapter-1-a').p, 50);
  assert.match(a.elements.syncStatus.textContent, /failed|Не вдалося/);
});

test('turning sync off keeps the progress and forgets the code', async () => {
  const server = fakeServer();
  const a = device(server, { 'pos:chapter-1-a': '{"p":50,"d":0,"i":4}' });
  await type(a, 'malyna'); await settle(); await click(a, 'syncCreate'); await settle(); click(a, 'syncStop');
  assert.equal(a.storage.sync_nick, undefined);
  assert.equal(pos(a, 'chapter-1-a').p, 50);
  assert.equal(a.elements.syncOff.hidden, false);
});

test('the sync strings are localized', () => {
  const a = bootReader({ en, uk, sync: CONFIG, fetch: fakeServer().fetch, browserLanguage: 'uk-UA' });
  assert.equal(a.elements.syncJoin.textContent, 'Підключити');
  assert.equal(bootReader({ en, uk, sync: CONFIG, fetch: fakeServer().fetch }).elements.syncJoin.textContent, 'Connect');
});

test('a bookmark syncs per chapter and the most recently moved one wins, even when it moved back', async () => {
  const server = fakeServer();
  const a = device(server, { 'bm:chapter-1-a': '{"b":9,"f":0.5,"t":1000}', 'bm:chapter-2-b': '{"b":2,"f":0.1,"t":5000}' });
  await type(a, 'malyna'); await settle(); await click(a, 'syncCreate'); await settle();
  assert.deepEqual(server.rows.get('u:malyna').data['bm:chapter-1-a'], { b: 9, f: 0.5, t: 1000 });
  const b = device(server, { 'bm:chapter-1-a': '{"b":4,"f":0.25,"t":2000}', 'bm:chapter-2-b': '{"b":8,"f":0.9,"t":4000}' });
  await type(b, 'malyna'); await settle();
  assert.deepEqual(bm(b, 'chapter-1-a'), { b: 4, f: 0.25, t: 2000 });   // B moved it later, and backwards
  assert.deepEqual(bm(b, 'chapter-2-b'), { b: 2, f: 0.1, t: 5000 });    // A's is the newer one here
  click(a, 'syncNow'); await settle();
  assert.deepEqual(bm(a, 'chapter-1-a'), { b: 4, f: 0.25, t: 2000 });
});

test('a bookmark is not part of the progress record, and a reset removes it on every device', async () => {
  const server = fakeServer();
  const a = device(server, { 'pos:chapter-1-a': '{"p":60,"d":0,"i":5,"t":1000}', 'bm:chapter-1-a': '{"b":9,"f":0.5,"t":1000}' });
  await type(a, 'malyna'); await settle(); await click(a, 'syncCreate'); await settle();
  assert.equal(server.rows.get('u:malyna').data['chapter-1-a'].b, undefined);
  const b = device(server, { sync_nick: 'malyna', 'pos:chapter-1-a': '{"p":0,"d":0,"i":0,"t":2000,"z":1}', 'bm:chapter-1-a': '{"z":1,"t":2000}' });
  await settle();
  click(a, 'syncNow'); await settle();
  assert.deepEqual(bm(a, 'chapter-1-a'), { z: 1, t: 2000 });
  a.storage['bm:chapter-1-a'] = '{"b":3,"f":0.4,"t":3000}';              // A moves it again afterwards
  click(a, 'syncNow'); await settle(); click(b, 'syncNow'); await settle();
  assert.deepEqual(bm(b, 'chapter-1-a'), { b: 3, f: 0.4, t: 3000 });
});

test('malformed bookmark records are neither uploaded nor applied', async () => {
  const server = fakeServer();
  const a = device(server, { 'bm:chapter-1-a': '{"b":3,"f":7,"t":1000}', 'bm:chapter-2-b': '{"b":-1,"f":0.5,"t":1000}' });
  await type(a, 'malyna'); await settle(); await click(a, 'syncCreate'); await settle();
  assert.deepEqual(Object.keys(server.rows.get('u:malyna')?.data || {}), []);
});
