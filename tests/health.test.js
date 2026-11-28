'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../scripts/health-check.js');

const reg = [{ repo: 'o/a' }, { repo: 'o/b', hidden: true }, { repo: 'o/c' }];
const cache = { products: { 'o/a': { latest_release: { tag: 'v3.2' } }, 'o/c': { latest_release: null } } };

test('findDrift: matching tags (and matching "no release") produce no drift', () => {
  assert.deepEqual(H.findDrift(reg, cache, { 'o/a': 'v3.2', 'o/c': null }), []);
});

test('findDrift: a newer GitHub release than the cache is drift', () => {
  const d = H.findDrift(reg, cache, { 'o/a': 'v3.3', 'o/c': null });
  assert.equal(d.length, 1);
  assert.match(d[0], /o\/a.*v3\.2.*v3\.3/);
});

test('findDrift: release appeared where cache has none, and release removed, both count', () => {
  assert.equal(H.findDrift(reg, cache, { 'o/a': 'v3.2', 'o/c': 'v1' }).length, 1);
  assert.equal(H.findDrift(reg, cache, { 'o/a': null, 'o/c': null }).length, 1);
});

test('findDrift: hidden products are ignored; repos with unknown GitHub state are skipped', () => {
  assert.deepEqual(H.findDrift(reg, cache, { 'o/a': 'v3.2', 'o/b': 'v9', 'o/c': null }), []);
  assert.deepEqual(H.findDrift(reg, cache, {}), []);                 // fetch failed: not drift, reported separately
});

test('findDrift: a visible product missing from the cache entirely is drift', () => {
  assert.equal(H.findDrift([{ repo: 'o/new' }], { products: {} }, { 'o/new': null }).length, 1);
});

// ---- v1.4: disabled workflows ----
test('findInactiveWorkflows: all active is clean', () => {
  assert.deepEqual(H.findInactiveWorkflows([{ name: 'CI', state: 'active' }, { name: 'Sync product cache', state: 'active' }]), []);
});

test('findInactiveWorkflows: names every workflow that is not active, with its state', () => {
  const p = H.findInactiveWorkflows([{ name: 'CI', state: 'active' }, { name: 'Sync product cache', state: 'disabled_inactivity' }, { name: 'Health check', state: 'disabled_manually' }]);
  assert.equal(p.length, 2);
  assert.match(p[0], /Sync product cache.*disabled_inactivity/);
  assert.match(p[1], /Health check.*disabled_manually/);
});

test('findInactiveWorkflows: tolerates missing or odd input', () => {
  assert.deepEqual(H.findInactiveWorkflows(undefined), []);
  assert.deepEqual(H.findInactiveWorkflows([]), []);
  assert.deepEqual(H.findInactiveWorkflows([null, {}, { name: 'X' }]), []);
});

/* SPEC-TR Phase B, TR-06: freshness is the last successful sync run, never the age of cache.json */
const NOW = Date.parse('2026-10-21T12:00:00Z');
const hoursAgo = h => new Date(NOW - h * 3600e3).toISOString();
const runs = (...h) => h.map(x => ({ conclusion: 'success', updated_at: hoursAgo(x) }));

test('TC-TR-H01 last good sync 10 h ago is healthy even though cache.json is 20 days old', () => {
  assert.deepEqual(H.findSyncStale(runs(10), NOW), []);
});
test('TC-TR-H02 last good sync 49 h ago is a problem that names the time and the fix', () => {
  const p = H.findSyncStale(runs(49), NOW);
  assert.equal(p.length, 1);
  assert.match(p[0], /49 hours ago|2026-10-19T11:00/);
  assert.match(p[0], /RUNBOOK/);
});
test('TC-TR-H03 no successful run at all is a problem', () => {
  assert.equal(H.findSyncStale([], NOW).length, 1);
  assert.equal(H.findSyncStale([{ conclusion: 'failure', updated_at: hoursAgo(1) }], NOW).length, 1);
  assert.equal(H.findSyncStale(undefined, NOW).length, 1);
});
test('TC-TR-H05 the limit is one constant: 48 h passes, just over fails, and it is exported', () => {
  assert.equal(H.SYNC_MAX_AGE_HOURS, 48);
  assert.deepEqual(H.findSyncStale(runs(47.9), NOW), []);
  assert.equal(H.findSyncStale(runs(48.1), NOW).length, 1);
  assert.equal(H.findSyncStale(runs(30), NOW, 24).length, 1);
});
test('freshness uses the newest successful run, ignoring order and failures', () => {
  const mixed = [{ conclusion: 'failure', updated_at: hoursAgo(1) }, ...runs(60, 5, 90)];
  assert.deepEqual(H.findSyncStale(mixed, NOW), []);
});

// SPEC-TR TR-14: one transient 5xx or network failure on a site file is retried once; 4xx is never retried.
const answers = list => { const calls = []; const f = async url => { calls.push(url); const a = list[calls.length - 1];
  if (a instanceof Error) throw a; return { ok: a.status < 400, status: a.status, text: async () => a.body || '{}' }; }; f.calls = calls; return f; };
const U = 'https://x.test/studio/fonts/inter-latin.woff2';

test('TC-TR-H11 a 503 then 200 is not a problem, and the recovery is noted', async () => {
  const f = answers([{ status: 503 }, { status: 200 }]);
  const r = await H.checkSiteFile(f, U, { delayMs: 0 });
  assert.equal(r.problem, null);
  assert.match(r.note, /inter-latin\.woff2.*503/);
  assert.equal(f.calls.length, 2);
});

test('TC-TR-H12 a 503 twice, or a network failure twice, is a problem after 2 tries, with a Fix pointer', async () => {
  const r = await H.checkSiteFile(answers([{ status: 503 }, { status: 503 }]), U, { delayMs: 0 });
  assert.match(r.problem, /returned 503 after 2 tries/);
  assert.match(H.withFix(r.problem), /Fix: docs\/RUNBOOK\.md#live-site-files-404/);
  const n = await H.checkSiteFile(answers([new Error('fetch failed'), new Error('fetch failed')]), U, { delayMs: 0 });
  assert.match(n.problem, /fetch failed.*after 2 tries/);
});

test('TC-TR-H13 a 404 is a problem at once, with no retry', async () => {
  const f = answers([{ status: 404 }, { status: 200 }]);
  const r = await H.checkSiteFile(f, U, { delayMs: 0 });
  assert.match(r.problem, /returned 404$/);
  assert.equal(f.calls.length, 1);
});

test('TC-TR-H14 broken JSON is a problem, with no retry', async () => {
  const f = answers([{ status: 200, body: '{bad' }, { status: 200 }]);
  const r = await H.checkSiteFile(f, 'https://x.test/studio/content/reads.json', { json: true, delayMs: 0 });
  assert.ok(r.problem);
  assert.equal(f.calls.length, 1);
});
