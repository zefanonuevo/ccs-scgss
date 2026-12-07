'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { Pool } = require('pg');
const PGURL = process.env.TEST_DATABASE_URL;
if (!PGURL) { console.log('Set TEST_DATABASE_URL to a throwaway PostgreSQL database to run these tests.'); process.exit(0); }
const { open, makeStore } = require('../db');
const { createEngine } = require('../engine');
const { createGas } = require('../gas');
const { createApp } = require('../app');
const R = require('../../shared/rules');

/* the portal is stubbed: the cookie "as=<email>" means the portal says that person is signed in */
const me = async (cookie) => { const m = /as=([^;]+)/.exec(cookie || ''); return m ? { signedIn: true, email: decodeURIComponent(m[1]), name: '' } : { signedIn: false }; };
const ORIGIN = 'https://ccs.dlsu.edu.ph';
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
const SIG = 'data:image/svg+xml;utf8,%3Csvg%3E%3C/svg%3E';
/* a 1x1 PNG: the Dean's signature on the Summary of Expenses must be a PNG */
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

async function boot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scgss-'));
  const schema = 't' + crypto.randomBytes(6).toString('hex');
  const admin = new Pool({ connectionString: PGURL }); await admin.query('CREATE SCHEMA ' + schema); await admin.end();
  const store = makeStore(open({ url: PGURL, schema })); await store.init();
  const gas = createGas({ url: '', token: '', filesDir: path.join(dir, 'files') });
  const engine = await createEngine({ store, gas });
  const app = createApp({ store, engine, gas, me, config: { baseUrl: ORIGIN, filesDir: path.join(dir, 'files'), allowedDomain: 'dlsu.edu.ph' } });
  const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const as = (email) => ({
    get: (p) => fetch(base + p, { headers: email ? { cookie: 'as=' + email } : {} }),
    post: (p, body, extra) => fetch(base + p, { method: 'POST', headers: Object.assign({ cookie: email ? 'as=' + email : '', origin: ORIGIN, 'content-type': 'application/json' }, extra || {}), body: Buffer.isBuffer(body) ? body : JSON.stringify(body) }),
    act: async (name, appId, ...args) => (await (await fetch(base + '/api/action', { method: 'POST', headers: { cookie: 'as=' + email, origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify({ name, appId, args }) })).json()),
    upload: async (name) => (await (await fetch(base + '/api/files', { method: 'POST', headers: { cookie: 'as=' + email, origin: ORIGIN, 'x-file-name': name, 'content-type': 'application/pdf' }, body: PDF })).json()).file
  });
  const people = [
    ['sys@dlsu.edu.ph', 'sysadmin', 'Sys Admin', ''], ['maria_santos@dlsu.edu.ph', 'student', 'Maria Santos', 'BSCS-ST'],
    ['paolo.reyes@dlsu.edu.ph', 'adviser', 'Dr. Reyes', ''], ['luis.mercado@dlsu.edu.ph', 'chair', 'Dr. Mercado', 'DST'],
    ['carla.mendoza@dlsu.edu.ph', 'assoc', 'Dr. Mendoza', ''], ['elena.navarro@dlsu.edu.ph', 'dean', 'Dr. Navarro', ''], ['rosa.delgado@dlsu.edu.ph', 'admin', 'Rosa Delgado', '']
  ];
  for (const [email, role, name, program] of people) await store.upsertUser({ email, role, name, program });
  return { store, engine, server, base, as, close: async () => { server.closeAllConnections(); server.close(); await store.close(); } };
}
const form = (file, adv) => ({ name: 'Santos, Maria L.', ay: '2627', term: 'Term1', sid: '12145678', prog: 'BSCS-ST', year: '4', adv, conf: 'ICSC 2026', start: '2026-10-05', end: '2026-10-09', venue: 'Kyoto', org: 'Society', etype: 'Conference', scope: 'intl', cls: 'Paper presenter', ptype: 'Full paper', index: 'Scopus', title: 'A Paper', cof: '', cos: '', exp: R.EXPENSE_TYPES.map((t, i) => ({ type: t, amount: [5500, 600, 4400, 3000, 1500][i], remarks: '' })), file, attConfirm: true, privacy: true, brand: true });
const MARIA = 'maria_santos@dlsu.edu.ph', REYES = 'paolo.reyes@dlsu.edu.ph';
const words = (n) => Array.from({ length: n }, (_, i) => 'word' + i).join(' ');
const allChecks = () => { const c = {}; R.REQ_CHECK.forEach((x) => { c[x[0]] = true; }); return c; };
/* the three post-activity uploads plus a valid article */
const postKit = async (who) => ({ file: await who.upload('post.pdf'), report: await who.upload('pcr.pdf'), poster: await who.upload('graphic.pdf'), article: { title: 'ICSC 2026', date: '5 Oct 2026 to 9 Oct 2026', summary: words(320) } });

test('sign-in comes from the portal, access from the SCGSS roles table', async (t) => {
  const s = await boot(); t.after(s.close);
  assert.equal((await s.as(null).get('/api/state')).status, 401);
  assert.equal((await s.as('stranger@dlsu.edu.ph').get('/api/state')).status, 403);
  await s.store.upsertUser({ email: 'off@dlsu.edu.ph', role: 'student', active: false });
  assert.equal((await s.as('off@dlsu.edu.ph').get('/api/state')).status, 403, 'a switched-off person is refused');
  const ok = await (await s.as(MARIA).get('/api/state')).json();
  assert.equal(ok.state.me.role, 'student');
  assert.equal((await s.as(null).get('/healthz')).status, 200);
});

test('full application, every role, to filing at the FAO', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA);
  const file = await maria.upload('requirements.pdf');
  const sub = await maria.act('submit', '', form(file, REYES));
  assert.equal(sub.ok, true, JSON.stringify(sub.result)); const id = sub.result.appId;
  const get = async (email) => (await (await s.as(email).get('/api/state')).json()).state.apps.find((a) => a.id === id);
  assert.equal((await get(MARIA)).ref, '2627-Term1-001');
  assert.equal(await get('sys@dlsu.edu.ph') !== undefined, true);
  assert.equal(await get('carla.mendoza@dlsu.edu.ph') !== undefined, true, 'route members see it');
  /* sequence is enforced */
  let r = await s.as('luis.mercado@dlsu.edu.ph').act('endorse', id, 'too early');
  assert.equal(r.ok, false);
  assert.equal((await s.as(MARIA).act('endorse', id, 'x')).ok, false, 'applicants cannot act on their own application');
  assert.equal((await s.as('rosa.delgado@dlsu.edu.ph').act('endorse', id, 'x')).ok, false);
  for (const e of [REYES, 'luis.mercado@dlsu.edu.ph', 'carla.mendoza@dlsu.edu.ph']) assert.equal((await s.as(e).act('endorse', id, 'ok')).ok, true, e);
  assert.equal((await s.as('elena.navarro@dlsu.edu.ph').act('approveGrant', id, { signature: SIG, confirm: true, amount: 16000, fund: 'x' })).ok, false, 'above the cap');
  assert.equal((await s.as('elena.navarro@dlsu.edu.ph').act('approveGrant', id, { signature: SIG, confirm: true, amount: 13500, fund: "Dean's Office" })).ok, true);
  assert.equal((await get(MARIA)).status, 'approved');
  const docs = {}; R.REQ_POST.forEach((x) => { docs[x[0]] = true; });
  const items = [{ type: 'Registration fee', or: 'OR-1', merchant: 'Secretariat', amount: 5500 }, { type: 'Roundtrip airfare', or: 'OR-2', merchant: 'Airline', amount: 4400 }];
  assert.equal((await maria.act('submitPost', id, Object.assign(await postKit(maria), { items, docs, missingNote: '' }))).ok, true);
  const adm = s.as('rosa.delgado@dlsu.edu.ph');
  assert.equal((await s.as(REYES).act('postReview', id, { items: [] }, 'verify')).ok, false, 'only the Administrative Assistant verifies');
  const rows = items.map((x) => ({ approved: x.amount, fund: "Dean's Office", why: '' }));
  assert.equal((await adm.act('postReview', id, { checks: allChecks(), remarks: {}, items: rows, overall: 'ok' }, 'verify')).ok, true);
  assert.equal((await s.as('elena.navarro@dlsu.edu.ph').act('approveSummary', id, { signature: PNG, confirm: true })).ok, true);
  assert.equal((await adm.act('complete', id, { rfp: 'RFP-1' })).ok, true);
  const done = await get(MARIA); assert.equal(done.status, 'completed'); assert.equal(done.report.rfp, 'RFP-1');
  /* a failed action leaves nothing behind */
  const n = done.history.length; await maria.act('comment', id, '', []); assert.equal((await get(MARIA)).history.length, n);
});

test('data survives a restart (state is written to PostgreSQL)', async (t) => {
  const s = await boot(); t.after(s.close);
  const file = await s.as(MARIA).upload('r.pdf');
  const sub = await s.as(MARIA).act('submit', '', form(file, REYES)); assert.equal(sub.ok, true);
  const again = await createEngine({ store: s.store, gas: createGas({ url: '', token: '', filesDir: os.tmpdir() }) });
  assert.equal(again.db.apps.length, 1); assert.equal(again.db.apps[0].ref, '2627-Term1-001');
  assert.equal(again.db.counters['2627-Term1'], 1);
});

test('files: only people on the application can open them; bad types refused', async (t) => {
  const s = await boot(); t.after(s.close);
  await s.store.upsertUser({ email: 'other_student@dlsu.edu.ph', role: 'student', program: 'BSIT' });
  const file = await s.as(MARIA).upload('r.pdf');
  const sub = await s.as(MARIA).act('submit', '', form(file, REYES)); assert.equal(sub.ok, true);
  assert.equal((await s.as(MARIA).get('/api/files/' + file.id)).status, 200);
  assert.equal((await s.as(REYES).get('/api/files/' + file.id)).status, 200);
  assert.equal((await s.as('other_student@dlsu.edu.ph').get('/api/files/' + file.id)).status, 404);
  assert.equal((await s.as(null).get('/api/files/' + file.id)).status, 401);
  const bad = await fetch(s.base + '/api/files', { method: 'POST', headers: { cookie: 'as=' + MARIA, origin: ORIGIN, 'x-file-name': 'run.exe' }, body: PDF });
  assert.equal(bad.status, 400);
  const fake = await fetch(s.base + '/api/files', { method: 'POST', headers: { cookie: 'as=' + MARIA, origin: ORIGIN, 'x-file-name': 'a.pdf' }, body: Buffer.from('not a pdf') });
  assert.equal(fake.status, 400);
});

test('requests that change data must come from the portal address', async (t) => {
  const s = await boot(); t.after(s.close);
  const r = await fetch(s.base + '/api/action', { method: 'POST', headers: { cookie: 'as=' + MARIA, origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 403);
});

test('roles screen: System Administrator only, with safeguards', async (t) => {
  const s = await boot(); t.after(s.close);
  assert.equal((await s.as(MARIA).get('/api/users')).status, 403);
  assert.equal((await s.as(MARIA).post('/api/users', { email: 'x@dlsu.edu.ph', role: 'dean' })).status, 403);
  const sys = s.as('sys@dlsu.edu.ph');
  assert.equal((await sys.post('/api/users', { email: 'new@gmail.com', role: 'student' })).status, 400, 'outside the DLSU domain');
  assert.equal((await sys.post('/api/users', { email: 'two@dlsu.edu.ph', role: 'dean' })).status, 400, 'only one Dean');
  assert.equal((await sys.post('/api/users', { email: 'c@dlsu.edu.ph', role: 'chair' })).status, 400, 'chair needs a department');
  assert.equal((await sys.post('/api/users', { email: 'c2@dlsu.edu.ph', role: 'chair', program: 'DST' })).status, 400, 'one chair per department');
  assert.equal((await sys.post('/api/users', { email: 'c3@dlsu.edu.ph', role: 'chair', program: 'DIT', name: 'Dr. Tan' })).status, 200);
  assert.equal((await sys.post('/api/users', { email: 'sys@dlsu.edu.ph', role: 'student' })).status, 400, 'last System Administrator');
  assert.equal((await sys.post('/api/users', { email: 'sys@dlsu.edu.ph', role: 'sysadmin', active: false })).status, 400);
  assert.equal((await sys.post('/api/users', { email: MARIA, role: 'student', program: 'BSCS-ST', active: false })).status, 200);
  assert.equal((await s.as(MARIA).get('/api/state')).status, 403, 'switching someone off takes effect at once');
});

test('Dean as adviser: the Associate Dean approves in the Dean\'s place', async (t) => {
  const s = await boot(); t.after(s.close);
  const file = await s.as(MARIA).upload('r.pdf');
  const sub = await s.as(MARIA).act('submit', '', form(file, 'elena.navarro@dlsu.edu.ph')); assert.equal(sub.ok, true, JSON.stringify(sub.result)); const id = sub.result.appId;
  assert.equal((await s.as('elena.navarro@dlsu.edu.ph').act('endorse', id, 'ok')).ok, true);
  assert.equal((await s.as('luis.mercado@dlsu.edu.ph').act('endorse', id, 'ok')).ok, true);
  assert.equal((await s.as('elena.navarro@dlsu.edu.ph').act('approveGrant', id, { signature: SIG, confirm: true, amount: 5000, fund: 'x' })).ok, false, 'the Dean cannot approve their own advisee');
  assert.equal((await s.as('carla.mendoza@dlsu.edu.ph').act('approveGrant', id, { signature: SIG, confirm: true, amount: 5000, fund: "Dean's Office" })).ok, true);
});

test('routing refuses when a signer is missing', async (t) => {
  const s = await boot(); t.after(s.close);
  await s.store.setActive('carla.mendoza@dlsu.edu.ph', false);
  const file = await s.as(MARIA).upload('r.pdf');
  const sub = await s.as(MARIA).act('submit', '', form(file, REYES));
  assert.equal(sub.ok, false); assert.match(sub.result.err, /Associate Dean or Dean is not set/);
});

test('only the listed files are served', async (t) => {
  const s = await boot(); t.after(s.close);
  for (const p of ['/server/app.js', '/google/Code.gs', '/.git/config', '/js/../server/db.js', '/CHANGELOG.md']) assert.equal((await s.as(null).get(p)).status, 404, p);
  assert.equal((await s.as(null).get('/shared/rules.js')).status, 200);
  assert.equal((await s.as(null).get('/css/ccs-tokens.css')).status, 200, 'the theme stylesheet is served from this site');
});

test('students in the student email format are let in; other emails must be listed', async (t) => {
  const s = await boot(); t.after(s.close);
  const st = await s.as('juan_dela_cruz@dlsu.edu.ph').get('/api/state');
  assert.equal(st.status, 200, 'an unlisted student-format email is added as a student');
  assert.equal((await st.json()).state.me.role, 'student');
  assert.equal(s.store.getUser('juan_dela_cruz@dlsu.edu.ph').role, 'student');
  assert.equal((await s.as('maria.delacruz@dlsu.edu.ph').get('/api/state')).status, 403, 'a staff-format email that is not listed is refused');
  assert.equal((await s.as('juan_delacruz@gmail.com').get('/api/state')).status, 403, 'wrong domain is refused');
  await s.store.upsertUser({ email: 'pedro_penduko@dlsu.edu.ph', role: 'student', active: false });
  assert.equal((await s.as('pedro_penduko@dlsu.edu.ph').get('/api/state')).status, 403, 'a student who was switched off stays off');
});

test('each degree goes to the chair of its department', async (t) => {
  const s = await boot(); t.after(s.close);
  await s.store.upsertUser({ email: 'dct.chair@dlsu.edu.ph', role: 'chair', name: 'Chair DCT', program: 'DCT' });
  const maria = s.as(MARIA), file = await maria.upload('r.pdf');
  const dst = await maria.act('submit', '', form(file, REYES)); assert.equal(dst.ok, true);
  const view = (await (await maria.get('/api/state')).json()).state.apps[0];
  assert.equal(view.route.chair, 'luis.mercado@dlsu.edu.ph', 'BSCS-ST is DST');
  const f2 = await maria.upload('r2.pdf'), form2 = Object.assign(form(f2, REYES), { prog: 'BSCS-CSE', ay: '2627', term: 'Term2' });
  const dct = await maria.act('submit', '', form2); assert.equal(dct.ok, true, JSON.stringify(dct.result));
  const a2 = (await (await maria.get('/api/state')).json()).state.apps.find((x) => x.program === 'BSCS-CSE');
  assert.equal(a2.route.chair, 'dct.chair@dlsu.edu.ph', 'BSCS-CSE is DCT');
  const f3 = await maria.upload('r3.pdf'), none = await maria.act('submit', '', Object.assign(form(f3, REYES), { prog: 'BSIT' }));
  assert.equal(none.ok, false); assert.match(none.result.err, /No Department Chair is set for BSIT/);
});

test('the access list CSV: highest role wins, chairs carry a department', () => {
  const { parseAccessCsv } = require('../access-csv');
  const r = parseAccessCsv('Dean,a.b@dlsu.edu.ph\nThesis Adviser,c.d@dlsu.edu.ph\nDepartment Chair,c.d@dlsu.edu.ph,DST\nThesis Adviser,e.f@dlsu.edu.ph\nAssociate Dean,e.f@dlsu.edu.ph\n');
  const by = Object.fromEntries(r.rows.map((x) => [x.email, x]));
  assert.equal(r.problems.length, 0);
  assert.deepEqual([by['a.b@dlsu.edu.ph'].role, by['c.d@dlsu.edu.ph'].role, by['c.d@dlsu.edu.ph'].program, by['e.f@dlsu.edu.ph'].role], ['dean', 'chair', 'DST', 'assoc']);
  assert.equal(by['a.b@dlsu.edu.ph'].name, 'A B');
  assert.equal(parseAccessCsv('Janitor,x@dlsu.edu.ph').problems.length, 1);
});

test('the access list reads commas, tabs, spaces and stray quotes', () => {
  const { parseAccessCsv } = require('../access-csv');
  const r = parseAccessCsv('Dean,a.b@dlsu.edu.ph\n"Thesis Adviser    c.d@dlsu.edu.ph    "\nThesis Adviser\te.f@dlsu.edu.ph\nDepartment Chair   g.h@dlsu.edu.ph   DIT\n');
  assert.equal(r.problems.length, 0, r.problems.join());
  assert.deepEqual(r.rows.map((x) => x.role + ':' + x.email + ':' + x.program), ['dean:a.b@dlsu.edu.ph:', 'adviser:c.d@dlsu.edu.ph:', 'adviser:e.f@dlsu.edu.ph:', 'chair:g.h@dlsu.edu.ph:DIT']);
});

test('script addresses carry a version so a cached old file is never used', async (t) => {
  const s = await boot(); t.after(s.close);
  const html = await (await s.as(null).get('/')).text();
  const tags = html.match(/<script src="[^"]+"/g) || [];
  assert.ok(tags.length >= 7);
  tags.forEach((x) => assert.match(x, /\.js\?v=[a-z0-9]+"$/, x));
  const js = await s.as(null).get('/js/core.js?v=abc'); assert.equal(js.status, 200);
});

test('the student types their own name as Last Name, First Name MI', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA), file = await maria.upload('n.pdf');
  for (const bad of ['', 'Maria', 'Maria Santos', 'Santos,', ', Maria', 'Santos, M4ria', 'S, M']) {
    const r = await maria.act('submit', '', Object.assign(form(file, REYES), { name: bad }));
    assert.equal(r.ok, false, JSON.stringify(bad)); assert.match(r.result.err, /Last Name, First Name MI/);
  }
  const ok = await maria.act('submit', '', Object.assign(form(file, REYES), { name: '  dela   Cruz,   Maria  L. ' }));
  assert.equal(ok.ok, true, JSON.stringify(ok.result));
  const a = (await (await maria.get('/api/state')).json()).state.apps[0];
  assert.equal(a.studentName, 'dela Cruz, Maria L.', 'spaces tidied, otherwise as typed');
  assert.equal(a.history[0].by, 'dela Cruz, Maria L.');
});

test('bulk delete, switch off and CSV import with a preview first', async (t) => {
  const s = await boot(); t.after(s.close);
  const sys = s.as('sys@dlsu.edu.ph');
  const bulk = async (b) => { const r = await sys.post('/api/users/bulk', b); return { status: r.status, body: await r.json() }; };
  assert.equal((await s.as(MARIA).post('/api/users/bulk', { kind: 'emails', action: 'delete', emails: [REYES] })).status, 403, 'System Administrator only');
  /* a preview changes nothing */
  let r = await bulk({ kind: 'emails', action: 'delete', emails: [REYES, MARIA] });
  assert.equal(r.body.plan.ok, true); assert.equal(r.body.applied, false); assert.ok(s.store.getUser(REYES));
  /* the safeguards: yourself, the last System Administrator, the only Dean */
  assert.equal((await bulk({ kind: 'emails', action: 'delete', emails: ['sys@dlsu.edu.ph'] })).body.plan.ok, false);
  assert.equal((await bulk({ kind: 'emails', action: 'off', emails: ['elena.navarro@dlsu.edu.ph'], apply: true })).status, 200, 'switching the Dean off is allowed (a new Dean can be added)');
  assert.equal((await bulk({ kind: 'emails', action: 'on', emails: ['elena.navarro@dlsu.edu.ph'], apply: true })).status, 200);
  /* delete for real: access ends at once, and the saved draft goes with the person */
  await s.store.putDraft(REYES, { a: 1 });
  r = await bulk({ kind: 'emails', action: 'delete', emails: [REYES], apply: true });
  assert.equal(r.status, 200); assert.equal(r.body.applied, true); assert.equal(s.store.getUser(REYES), null);
  assert.equal(await s.store.getDraft(REYES), null);
  assert.equal((await s.as(REYES).get('/api/state')).status, 403);
  /* CSV, add and update: a second Dean in the file is refused, a new adviser is added, the Associate Dean's role is changed */
  const csv1 = 'Thesis Adviser,new.adviser@dlsu.edu.ph\nDean,second.dean@dlsu.edu.ph\n';
  r = await bulk({ kind: 'csv', mode: 'merge', csv: csv1, apply: true });
  assert.equal(r.status, 400, 'two Deans');
  const csv2 = 'Thesis Adviser,new.adviser@dlsu.edu.ph\nDepartment Chair,new.chair@dlsu.edu.ph,DIT\nAdministrative Assistant,rosa.delgado@dlsu.edu.ph\n';
  r = await bulk({ kind: 'csv', mode: 'merge', csv: csv2 });
  assert.deepEqual([r.body.plan.counts.add, r.body.plan.counts.same], [2, 1]);
  r = await bulk({ kind: 'csv', mode: 'merge', csv: csv2, apply: true });
  assert.equal(r.status, 200); assert.equal(s.store.getUser('new.chair@dlsu.edu.ph').program, 'DIT');
  /* replace the staff list: staff not in the file are deleted, students and System Administrators never are */
  r = await bulk({ kind: 'csv', mode: 'sync', csv: 'Dean,elena.navarro@dlsu.edu.ph\nAssociate Dean,carla.mendoza@dlsu.edu.ph\nDepartment Chair,luis.mercado@dlsu.edu.ph,DST\nAdministrative Assistant,rosa.delgado@dlsu.edu.ph\n', apply: true });
  assert.equal(r.status, 200); assert.equal(s.store.getUser('new.adviser@dlsu.edu.ph'), null); assert.equal(s.store.getUser('new.chair@dlsu.edu.ph'), null);
  assert.ok(s.store.getUser(MARIA)); assert.ok(s.store.getUser('sys@dlsu.edu.ph'));
  /* delete by a list of emails, in any layout */
  r = await bulk({ kind: 'csv', mode: 'remove', csv: 'email\n"' + MARIA + '"; nobody@dlsu.edu.ph\n', apply: true });
  assert.equal(r.status, 200); assert.equal(s.store.getUser(MARIA), null); assert.deepEqual(r.body.plan.notFound, ['nobody@dlsu.edu.ph']);
  assert.equal((await bulk({ kind: 'csv', mode: 'remove', csv: 'sys@dlsu.edu.ph', apply: true })).status, 400, 'cannot delete yourself');
});

test('a file can be attached only by the person who uploaded it, and only once', async (t) => {
  const s = await boot(); t.after(s.close);
  const JUAN = 'juan_cruz@dlsu.edu.ph';
  const mfile = await s.as(MARIA).upload('maria.pdf');
  assert.match(mfile.id, /^f[0-9a-f]{32}$/, 'file ids are random, not f1, f2, ...');
  const m = await s.as(MARIA).act('submit', '', form(mfile, REYES)); assert.equal(m.ok, true); const mid = m.result.appId;
  assert.equal((await s.as(JUAN).get('/api/state')).status, 200);
  /* Juan names Maria's file in his own application */
  assert.equal((await s.as(JUAN).act('submit', '', form({ id: mfile.id }, REYES))).ok, false, 'another student\'s file is refused on submit');
  assert.equal((await s.as(JUAN).get('/api/files/' + mfile.id)).status, 404, 'Juan still cannot open it');
  assert.equal((await s.as(MARIA).get('/api/files/' + mfile.id)).status, 200, 'Maria still can');
  /* Juan's own application, then Maria's file sent as a message attachment */
  const jfile = await s.as(JUAN).upload('juan.pdf');
  const j = await s.as(JUAN).act('submit', '', form(jfile, REYES)); assert.equal(j.ok, true); const jid = j.result.appId;
  const c = await s.as(JUAN).act('comment', jid, 'see attached', [mfile.id]);
  assert.equal(c.ok, false, 'another student\'s file is refused as a message attachment');
  assert.equal((await s.as(MARIA).get('/api/files/' + mfile.id)).status, 200);
  /* Maria cannot reuse her own file once it is attached */
  assert.equal((await s.as(MARIA).act('comment', mid, 'again', [mfile.id])).ok, false, 'an attached file cannot be attached again');
  /* an unknown or inherited property name is not a file */
  assert.equal((await s.as(JUAN).act('submit', '', form({ id: '__proto__' }, REYES))).ok, false);
  /* a returned application cannot take another person's file as its new requirements PDF */
  assert.equal((await s.as(REYES).act('returnApp', jid, 'fix it')).ok, true);
  assert.equal((await s.as(JUAN).act('resubmit', jid, form({ id: mfile.id }, REYES), 'done', [])).ok, false, 'refused on resubmit');
  /* viewing a file that belongs to another application leaves no trace in this one */
  const before = (await (await s.as(REYES).get('/api/state')).json()).state.apps.find((a) => a.id === jid).history.length;
  await s.as(REYES).act('markViewed', jid, mfile.id);
  const after = (await (await s.as(REYES).get('/api/state')).json()).state.apps.find((a) => a.id === jid).history.length;
  assert.equal(after, before, 'markViewed ignores files of other applications');
});

test('post-activity report: three uploads, article of 300 to 500 words, missing documents explained, no Per diem', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA), adm = s.as('rosa.delgado@dlsu.edu.ph');
  assert.equal(R.EXPENSE_TYPES.includes('Per diem'), false, 'Per diem is not an expense option');
  assert.deepEqual(R.REQ_POST.map((x) => x[1]), ['Proof of acceptance or invitation', 'Official receipts or invoices', 'Billing statements', 'Itinerary receipts', 'Peso conversion rate', 'Student ID'], 'the consolidated PDF checklist, in order');
  const sub = await maria.act('submit', '', form(await maria.upload('r.pdf'), REYES)); assert.equal(sub.ok, true); const id = sub.result.appId;
  for (const e of [REYES, 'luis.mercado@dlsu.edu.ph', 'carla.mendoza@dlsu.edu.ph']) assert.equal((await s.as(e).act('endorse', id, 'ok')).ok, true);
  assert.equal((await s.as('elena.navarro@dlsu.edu.ph').act('approveGrant', id, { signature: SIG, confirm: true, amount: 12000, fund: "Dean's Office" })).ok, true);
  const items = [{ type: 'Registration fee', or: 'OR-1', merchant: 'Secretariat', amount: 5500 }];
  const allDocs = {}; R.REQ_POST.forEach((x) => { allDocs[x[0]] = true; });
  let k = await postKit(maria);
  const tryPost = (extra) => maria.act('submitPost', id, Object.assign({}, k, { items, docs: allDocs, missingNote: '' }, extra));
  assert.equal((await tryPost({ items: [{ type: 'Per diem', or: 'OR-9', merchant: 'Hotel', amount: 100 }] })).ok, false, 'Per diem refused');
  assert.equal((await tryPost({ report: null })).ok, false, 'the Post-Conference Report is required');
  assert.equal((await tryPost({ poster: null })).ok, false, 'the graphic is required');
  assert.equal((await tryPost({ report: k.file })).ok, false, 'one file cannot be two uploads');
  assert.equal((await tryPost({ article: Object.assign({}, k.article, { summary: '   ' }) })).ok, false, 'an empty summary is refused');
  assert.equal((await tryPost({ article: Object.assign({}, k.article, { summary: words(501) }) })).ok, false, 'over 500 words refused');
  assert.equal((await tryPost({ docs: { accept: true } })).ok, false, 'missing documents need an explanation');
  const ok = await tryPost({ docs: { accept: true, receipts: true }, missingNote: 'The billing statement has not arrived yet.' });
  assert.equal(ok.ok, true, 'a missing document is allowed with an explanation: ' + JSON.stringify(ok.result));
  const get = async () => (await (await maria.get('/api/state')).json()).state;
  let st = await get(), a = st.apps.find((x) => x.id === id);
  assert.equal(a.post.article.location, 'Kyoto (International)', 'location filled in from the application');
  assert.equal(a.post.article.words, 320);
  const names = [a.post.fileId, a.post.reportId, a.post.posterId].map((f) => st.files[f].name);
  assert.deepEqual(names, ['2627-Term1-001-PAR.pdf', '2627-Term1-001-PCR.pdf', '2627-Term1-001-GRAPHIC.pdf']);
  /* the Administrative Assistant must account for the report and the article too */
  const rows = [{ approved: 5500, fund: "Dean's Office", why: '' }];
  const sixOnly = {}; R.REQ_POST.forEach((x) => { sixOnly[x[0]] = true; });
  assert.equal((await adm.act('postReview', id, { checks: sixOnly, remarks: {}, items: rows, overall: '' }, 'verify')).ok, false, 'report and article must be checked');
  /* returned for the article only: the student resubmits without new PDFs and the earlier ones are kept */
  assert.equal((await adm.act('postReview', id, { checks: {}, remarks: { article: 'Add an acknowledgment.' }, returns: { article: true }, items: rows, overall: 'Fix the article.' }, 'return')).ok, true);
  const again = await maria.act('submitPost', id, { items, docs: allDocs, missingNote: '', article: Object.assign({}, k.article, { summary: words(120) }) });
  assert.equal(again.ok, true, JSON.stringify(again.result));
  st = await get(); const b = st.apps.find((x) => x.id === id);
  assert.equal(b.post.reportId, a.post.reportId, 'the earlier report is kept'); assert.equal(b.post.cycle, 2); assert.equal(b.post.article.words, 120, 'fewer than 300 words is accepted (rc.7)');
  /* verify, then record the RFP: the student gets the College's email */
  assert.equal((await adm.act('postReview', id, { checks: allChecks(), remarks: {}, items: rows, overall: '' }, 'verify')).ok, true);
  assert.equal((await s.as('elena.navarro@dlsu.edu.ph').act('approveSummary', id, { signature: PNG, confirm: true })).ok, true);
  assert.equal((await adm.act('complete', id, { rfp: 'RFP-2026-0141' })).ok, true);
  const mail = (await get()).outbox.find((m) => /RFP-2026-0141/.test(m.subject));
  assert.ok(mail, 'the student is emailed');
  assert.ok(mail.body.startsWith('Hi Maria L. Santos,\n\nGood day!\n\nWe would like to inform you that your reimbursement request has been processed and submitted to the Finance and Accounting Office (FAO) for review and approval, with Request for Payment (reference number RFP-2026-0141).'), mail.body);
  assert.ok(mail.body.includes('Window A or B, Finance Office at St. La Salle Hall, approximately 5 to 10 business days'));
  assert.ok(mail.body.includes('original receipts or invoices (or printed copies of electronic receipts)'));
});

test('the Dean approves the grant without a signature, then approves and signs the Summary of Expenses', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA), adm = s.as('rosa.delgado@dlsu.edu.ph'), dean = s.as('elena.navarro@dlsu.edu.ph');
  const sub = await maria.act('submit', '', form(await maria.upload('r.pdf'), REYES)); const id = sub.result.appId;
  for (const e of [REYES, 'luis.mercado@dlsu.edu.ph', 'carla.mendoza@dlsu.edu.ph']) assert.equal((await s.as(e).act('endorse', id, 'ok')).ok, true);
  const g = await dean.act('approveGrant', id, { confirm: true, amount: 12000, fund: "Dean's Office" });
  assert.equal(g.ok, true, 'no signature needed to approve the grant: ' + JSON.stringify(g.result));
  const get = async (who) => (await (await who.get('/api/state')).json()).state;
  assert.equal((await get(maria)).apps[0].grant.signature, undefined, 'no signature stored on the grant');
  const items = [{ type: 'Registration fee', or: 'OR-1', merchant: 'Secretariat', amount: 5500 }];
  const docs = {}; R.REQ_POST.forEach((x) => { docs[x[0]] = true; });
  assert.equal((await maria.act('submitPost', id, Object.assign(await postKit(maria), { items, docs, missingNote: '' }))).ok, true);
  const rows = [{ approved: 5500, fund: "Dean's Office", why: '' }];
  const send = () => adm.act('postReview', id, { checks: allChecks(), remarks: {}, items: rows, overall: '' }, 'verify');
  assert.equal((await send()).ok, true, 'verified and sent to the Dean');
  let a = (await get(adm)).apps[0];
  assert.equal(a.status, 'approved'); assert.equal(a.post.status, 'dean');
  assert.equal((await adm.act('complete', id, { rfp: 'RFP-9' })).ok, false, 'no filing before the Dean approves');
  assert.equal((await maria.act('submitPost', id, Object.assign(await postKit(maria), { items, docs, missingNote: '' }))).ok, false, 'the student cannot resubmit while it is with the Dean');
  assert.equal((await adm.act('approveSummary', id, { signature: PNG, confirm: true })).ok, false, 'only the Dean approves');
  assert.equal((await dean.act('approveSummary', id, { confirm: true })).ok, false, 'a signature is required');
  assert.equal((await dean.act('approveSummary', id, { signature: SIG, confirm: true })).ok, false, 'the signature must be a PNG');
  /* the Dean returns it; the Administrative Assistant corrects and sends it again */
  assert.equal((await dean.act('returnSummary', id, '')).ok, false, 'remarks are required');
  assert.equal((await dean.act('returnSummary', id, 'Charge the fee to the College Fund.')).ok, true);
  a = (await get(adm)).apps[0];
  assert.equal(a.post.status, 'submitted'); assert.equal(a.post.deanReturn.note, 'Charge the fee to the College Fund.');
  assert.equal((await adm.act('postReview', id, { checks: allChecks(), remarks: {}, items: [{ approved: 5500, fund: 'College Fund', why: '' }], overall: '' }, 'verify')).ok, true);
  /* approve and sign */
  const ok = await dean.act('approveSummary', id, { signature: PNG, confirm: true, note: 'Approved.' });
  assert.equal(ok.ok, true, JSON.stringify(ok.result));
  a = (await get(adm)).apps[0];
  assert.equal(a.status, 'verified'); assert.equal(a.post.summary.signature, PNG); assert.equal(a.post.summary.byEmail, 'elena.navarro@dlsu.edu.ph');
  assert.equal((await get(maria)).apps[0].post.summary.signature, null, 'the student does not receive the Dean\'s signature image');
  assert.equal((await get(s.as(REYES))).apps[0].post.summary.signature, null, 'nor does the adviser');
  assert.equal((await get(dean)).apps[0].post.summary.signature, PNG, 'the Dean does');
  assert.equal((await adm.act('complete', id, { rfp: 'RFP-9' })).ok, true, 'filed after the Dean approves');
  a = (await get(adm)).apps[0];
  assert.equal(a.report.no, 'SOE-' + a.ref);
  assert.ok(a.history.some((h) => h.action === 'Summary of Expenses approved'));
});

test('a student does not receive other students\' names and emails', async (t) => {
  const s = await boot(); t.after(s.close);
  await s.store.upsertUser({ email: 'other_student@dlsu.edu.ph', role: 'student', program: 'BSIT' });
  const emails = async (who) => (await (await who.get('/api/state')).json()).state.directory.map((x) => x.email);
  const mine = await emails(s.as(MARIA));
  assert.ok(!mine.includes('other_student@dlsu.edu.ph'), 'no other student');
  assert.ok(mine.includes(REYES) && mine.includes('rosa.delgado@dlsu.edu.ph'), 'advisers and the office stay');
  assert.ok((await emails(s.as('rosa.delgado@dlsu.edu.ph'))).includes('other_student@dlsu.edu.ph'), 'staff still see everyone');
});

test('uploads: a person may hold only 15 unattached files, and unattached files are purged after 14 days', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA); let last;
  for (let i = 0; i < 15; i++) last = await maria.upload('f' + i + '.pdf');
  assert.ok(last && last.id);
  const up = await fetch(s.base + '/api/files', { method: 'POST', headers: { cookie: 'as=' + MARIA, origin: ORIGIN, 'x-file-name': 'one-too-many.pdf', 'content-type': 'application/pdf' }, body: PDF });
  assert.equal(up.status, 429);
  s.engine.db.files[last.id].at = Date.now() - 15 * 864e5;
  assert.equal(await s.engine.purgeUnattached(14), 1);
  assert.equal(s.engine.db.files[last.id], undefined);
  assert.equal((await maria.get('/api/files/' + last.id)).status, 404);
});

test('typed text longer than 6000 characters is refused', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA);
  const sub = await maria.act('submit', '', form(await maria.upload('r.pdf'), REYES)); const id = sub.result.appId;
  assert.equal((await maria.act('comment', id, 'x'.repeat(6001), [], null, null)).ok, false);
  assert.equal((await maria.act('comment', id, 'a short question', [], [REYES], null)).ok, true);
  const long = form(await maria.upload('r2.pdf'), REYES); long.conf = 'C'.repeat(201);
  assert.equal((await maria.act('submit', '', long)).ok, false, 'form fields are limited to 200 characters');
});

test('an action that throws half-way leaves nothing behind', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA);
  const sub = await maria.act('submit', '', form(await maria.upload('r.pdf'), REYES)); const id = sub.result.appId;
  const real = s.engine.E.endorse;
  s.engine.E.endorse = (actor, a) => { a.status = 'rejected'; throw new Error('boom'); };
  assert.equal((await s.as(REYES).act('endorse', id, 'ok')).ok, false);
  s.engine.E.endorse = real;
  assert.equal(s.engine.byId(id).status, 'pending', 'memory was reloaded from the database');
  assert.equal((await s.as(REYES).act('endorse', id, 'ok')).ok, true, 'and the next action saves only its own change');
});

test('emails link to the application and carry the new privacy note; viewing a document is not in the history', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA);
  const f = await maria.upload('r.pdf');
  const sub = await maria.act('submit', '', form(f, REYES)); const id = sub.result.appId;
  const st = (await (await s.as(REYES).get('/api/state')).json()).state;
  const mail = st.outbox.find((m) => m.to === REYES);
  assert.ok(mail, 'the adviser is emailed');
  assert.ok(mail.body.includes('Open the application in CCS Commons > CCS Student Grant Support:'), mail.body);
  assert.match(mail.body, /https:\/\/\S+\/student-grants\/#app-/, 'a direct link to the application');
  assert.match(mail.body, /CCS Student Grant Support: https:\/\/\S+\/student-grants\/\n/, 'a link to the site');
  assert.ok(mail.body.includes('This email contains personal information intended solely for the named recipient under the Data Privacy Act of 2012 (RA 10173).'));
  assert.ok(mail.body.includes('notify us at computerstudies@dlsu.edu.ph'));
  await s.as(REYES).act('markViewed', id, f.id);
  const a = (await (await s.as(REYES).get('/api/state')).json()).state.apps.find((x) => x.id === id);
  assert.equal(a.history.some((h) => h.action === 'Viewed document'), false, 'not in the Approval History');
  assert.equal(R.PRIVACY_VERSION, '2026-12-04');
});

test('security review (4 Dec 2026): closed lists, re-routing, limits, signature format', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA), DEAN = 'elena.navarro@dlsu.edu.ph', ASSOC = 'carla.mendoza@dlsu.edu.ph', CHAIR = 'luis.mercado@dlsu.edu.ph';
  /* HTML or unknown values in the academic year, term, location, dates or expense type are refused */
  for (const bad of [{ term: '<img src=x onerror=alert(1)>' }, { ay: '26<meta http-equiv=refresh>' }, { scope: 'moon' }, { start: '1<form>-01-01' }, { end: '2026-13-45x' }]) {
    const f = Object.assign(form(await maria.upload('x.pdf'), REYES), bad);
    assert.equal((await maria.act('submit', '', f)).ok, false, JSON.stringify(bad));
  }
  const fx = form(await maria.upload('x.pdf'), REYES); fx.exp[0].type = '<b>x</b>';
  assert.equal((await maria.act('submit', '', fx)).ok, false, 'unknown expense type');
  assert.equal(R.u.fmtD('1<form>-01-01'), '', 'a malformed date prints as nothing');
  /* a student cannot cut the Dean out by naming the Dean as adviser after the Dean returns it */
  const sub = await maria.act('submit', '', form(await maria.upload('r.pdf'), REYES)); const id = sub.result.appId;
  assert.equal((await s.as(REYES).act('endorse', id, 'ok')).ok, true);
  assert.equal((await s.as(CHAIR).act('endorse', id, 'ok')).ok, true);
  assert.equal((await s.as(ASSOC).act('endorse', id, 'ok')).ok, true);
  assert.equal((await s.as(DEAN).act('returnApp', id, 'check the budget')).ok, true);
  assert.equal((await maria.act('resubmit', id, form(sub.result && { id: (await maria.upload('r3.pdf')).id }, DEAN), 'changed adviser', [])).ok, true);
  const st = (await (await maria.get('/api/state')).json()).state.apps.find((a) => a.id === id);
  assert.equal(st.stage, 0, 'a new route starts again from the Thesis Adviser');
  assert.deepEqual(Object.keys(st.decisions), [], 'earlier decisions are cleared');
  assert.equal((await s.as(ASSOC).act('approveGrant', id, { confirm: true, amount: 5000, fund: 'x' })).ok, false, 'the Associate Dean cannot jump in');
  /* messages: at most 5 files each and 10 an hour */
  const six = []; for (let i = 0; i < 6; i++) six.push((await maria.upload('c' + i + '.pdf')).id);
  assert.equal((await maria.act('comment', id, 'files', six, null, null)).ok, false, 'six files on one message');
  let sent = 0; for (let i = 0; i < 12; i++) if ((await maria.act('comment', id, 'q' + i, [], null, null)).ok) sent++;
  assert.equal(sent, 9, 'ten messages an hour (the reply sent with the resubmission counts as one)');
  /* only the Dean's signature may be longer than 6000 characters; a long data:image text elsewhere is refused */
  assert.equal((await s.as(REYES).act('comment', id, 'data:image/' + 'A'.repeat(7000), [], null, null)).ok, false);
  /* the remembered signature must be a PNG */
  assert.equal((await maria.post('/api/sig', { data: 'data:image/svg+xml,<svg onload=alert(1)>' })).status, 400);
  assert.equal((await maria.post('/api/sig', { data: PNG })).status, 200);
  /* the app sends its own Content-Security-Policy; too-large requests get 413 */
  const page = await maria.get('/api/state');
  assert.match(page.headers.get('content-security-policy') || '', /form-action 'self'.*base-uri 'none'/);
  assert.equal((await maria.post('/api/action', { name: 'comment', appId: id, args: ['x'.repeat(600000)] })).status, 413);
});

test('reports: monthly counts what happened in the month; academic year counts the applications filed under it', () => {
  const day = 864e5, oct10 = Date.UTC(2026, 9, 10, 2), nov3 = Date.UTC(2026, 10, 3, 2);
  const mk = (ref, ay, term, created, grantAt, extra) => Object.assign({ id: ref, ref, ay, term, status: 'approved', stage: 4, program: 'BSCS-ST', studentName: 'S', route: {}, conf: { title: 'C', scope: 'intl', start: '2026-10-05', end: '2026-10-09' },
    expenses: [{ amount: 1000 }], created, grant: grantAt ? { total: 500, fund: "Dean's Office", at: grantAt } : null, post: { status: 'none' }, report: null, history: [{ action: 'Endorsed', at: created + 1000 }] }, extra || {});
  const apps = [
    mk('A', '2627', 'Term1', oct10, oct10 + 5 * day, { status: 'completed', post: { status: 'verified', submittedAt: nov3, summary: { at: nov3 + day }, verify: { total: 400 } }, report: { at: nov3 + 2 * day, rfp: 'R1' } }),
    mk('B', '2627', 'Term2', nov3, null, { status: 'pending', stage: 0 }),
    mk('C', '2526', 'Term3', oct10, oct10 + day, { conf: { title: 'C', scope: 'ncr', start: '2026-10-01', end: '2026-10-02' } })
  ];
  const oct = R.reportData(apps, { kind: 'month', ym: '2026-10' }, '2026-12-04');
  assert.equal(oct.counts.received, 2); assert.equal(oct.counts.granted, 2); assert.equal(oct.money.granted, 1000);
  assert.equal(oct.counts.reimbursed, 0); assert.equal(oct.counts.filed, 0);
  assert.equal(oct.days.toGrant, 3, 'average of 5 and 1 days');
  const nov = R.reportData(apps, { kind: 'month', ym: '2026-11' }, '2026-12-04');
  assert.deepEqual([nov.counts.received, nov.counts.granted, nov.counts.reimbursed, nov.money.reimbursed, nov.counts.filed], [1, 0, 1, 400, 1]);
  const ay = R.reportData(apps, { kind: 'ay', ay: '2627' }, '2026-12-04');
  assert.equal(ay.counts.received, 2, 'only AY 2026-2027 applications');
  assert.deepEqual(ay.byTerm.map((t) => t.n), [1, 1, 0]);
  assert.equal(ay.byMonth.length, 12); assert.equal(ay.byMonth[0].key, 'Aug 2026');
  assert.equal(ay.byMonth.find((m) => m.key === 'Nov 2026').filed, 1);
  const old = R.reportData(apps, { kind: 'ay', ay: '2526' }, '2026-12-04');
  assert.equal(old.overdue.length, 1, 'C is past its 15-day deadline'); assert.equal(old.byLocation[0].key, 'NCR (Metro Manila)');
});

test('rc.9: other activities skip the publication details; messages count as seen without a reply', async (t) => {
  const s = await boot(); t.after(s.close);
  const maria = s.as(MARIA);
  /* a competition needs no paper title or indexing, and none is stored */
  const f = Object.assign(form(await maria.upload('c.pdf'), REYES), { etype: 'Competition', title: '', index: '' });
  const r = await maria.act('submit', '', f); assert.equal(r.ok, true, JSON.stringify(r));
  let st = (await (await maria.get('/api/state')).json()).state;
  const a = st.apps.find((x) => x.id === r.result.appId);
  assert.equal(a.paper.title, ''); assert.equal(a.conf.etype, 'Competition');
  assert.deepEqual(R.reqApp('Competition'), ['Letter of acceptance or notification']);
  assert.equal(R.reqApp('Conference').length, 3);
  /* a conference still needs them */
  const g = Object.assign(form(await maria.upload('d.pdf'), REYES), { title: '' });
  assert.equal((await maria.act('submit', '', g)).ok, false);
  assert.equal((await maria.act('submit', '', Object.assign(form(await maria.upload('e.pdf'), REYES), { etype: 'Party' }))).ok, false, 'unknown activity type');
  /* a message: unread for the adviser until the application is opened, then read without any reply */
  assert.equal((await maria.act('comment', a.id, 'Hello po', [], [REYES], null)).ok, true);
  const reyes = s.as(REYES);
  let rs = (await (await reyes.get('/api/state')).json()).state;
  assert.equal(rs.notifs.filter((n) => n.appId === a.id && n.kind === 'msg' && !n.read).length, 1);
  assert.equal((await reyes.act('seenMessages', a.id)).ok, true);
  rs = (await (await reyes.get('/api/state')).json()).state;
  assert.equal(rs.notifs.filter((n) => n.appId === a.id && n.kind === 'msg' && !n.read).length, 0, 'message notice read');
  assert.deepEqual(rs.apps.find((x) => x.id === a.id).comments.slice(-1)[0].seen, [REYES]);
  /* the other notices (the endorsement request) stay as they were */
  assert.ok(rs.notifs.some((n) => n.appId === a.id && n.kind !== 'msg' && !n.read));
});
