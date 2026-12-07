'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { open, makeStore } = require('./db');
const { createEngine } = require('./engine');
const { createGas } = require('./gas');
const { createApp, portalChecker } = require('./app');

/* read server/.env if present (KEY=VALUE per line); real environment variables win */
try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach((l) => {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(l);
    if (m && !l.trim().startsWith('#') && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (e) { /* no .env */ }

const env = process.env;
const dataDir = env.DATA_DIR || path.join(__dirname, 'data');
const filesDir = path.join(dataDir, 'files');
fs.mkdirSync(filesDir, { recursive: true });
if (!env.DATABASE_URL) { console.error('DATABASE_URL is not set (postgres://app_scgss:PASSWORD@127.0.0.1:5432/app_scgss).'); process.exit(1); }

(async () => {
  const store = makeStore(open({ url: env.DATABASE_URL }));
  await store.init();
  const gas = createGas({ url: env.GAS_URL, token: env.GAS_TOKEN, filesDir });
  const engine = await createEngine({ store, gas, filesDir, appUrl: env.APP_URL || ((env.BASE_URL || 'https://ccs.dlsu.edu.ph').replace(/\/$/, '') + '/student-grants/') });
  const app = createApp({
    store, engine, gas, me: portalChecker(env.PORTAL_URL || 'http://127.0.0.1:3000'),
    config: { baseUrl: env.BASE_URL || '', filesDir, allowedDomain: env.ALLOWED_DOMAIN || 'dlsu.edu.ph', autoStudents: env.AUTO_STUDENTS !== 'off', trustProxy: Number(env.TRUST_PROXY) || 1 }
  });

  /* automatic reminders: checked every hour; each reminder carries a key, so it is never sent twice */
  async function remind() { try { const n = await engine.autoRemind(); if (n) console.log('[remind]', n, 'reminder(s) sent'); } catch (e) { console.error('[remind]', e); } }
  remind(); setInterval(remind, 60 * 60 * 1000).unref();

  /* access logs older than AUDIT_KEEP_DAYS (default 365, as the privacy notice says) are deleted daily */
  const keep = Number(env.AUDIT_KEEP_DAYS) > 0 ? Number(env.AUDIT_KEEP_DAYS) : 365;
  async function purge() { try { const n = await store.purgeAudit(keep); if (n) console.log('[privacy]', n, 'old access log row(s) deleted'); } catch (e) { console.error('[privacy]', e.message); } }
  purge(); setInterval(purge, 24 * 60 * 60 * 1000).unref();

  /* uploads nobody attached to an application within 14 days are deleted, so abandoned files cannot fill the disk */
  async function sweepFiles() { try { const n = await engine.purgeUnattached(14); if (n) console.log('[files]', n, 'unattached upload(s) deleted'); } catch (e) { console.error('[files]', e.message); } }
  sweepFiles(); setInterval(sweepFiles, 24 * 60 * 60 * 1000).unref();

  const port = Number(env.PORT || 3001), host = env.HOST || '127.0.0.1';
  app.listen(port, host, () => console.log('SCGSS listening on ' + host + ':' + port + (gas.live() ? ' (Google sync on)' : ' (Google sync off)')));
})().catch((e) => { console.error('SCGSS could not start:', e.message); process.exit(1); });
