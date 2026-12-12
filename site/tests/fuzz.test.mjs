// Random games against a second, independent copy of the rules (model.mjs), and damaged saves, plus one
// pinned test for every counterexample the fuzzing found (Dec 10 2026). The suite plays 40 seeded games
// and 40 damaged saves (FUZZ_RUNS=n for more); `node site/tests/model.mjs 10000 1` and
// `node site/tests/model.mjs 10000 1 damaged` play as many as asked, in one process each.
// Run with: node --test "site/tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { game, damaged } from './model.mjs';
import { freshApp, memoryStorage, plan, logOn, at, reload } from './helpers.mjs';

let copy = 0;
const importer = () => import(new URL(`../js/pengyu/state.js?fz=${++copy}`, import.meta.url));
const zone = process.env.TZ;
const RUNS = Number(process.env.FUZZ_RUNS || 40);

test(`${RUNS} random games (plans, moves, double taps, purchases, reloads, backups, clock jumps, ten time zones) agree with the model at every step`, async () => {
  try { for (let s = 1; s <= RUNS; s++) await game(s * 7919, { importer, steps: 30 + (s % 61) }); } finally { process.env.TZ = zone; }
});

test(`${RUNS} damaged saves (cut short, a wrong type, a key gone, a broken day) start, keep whole Fish and keep every readable logged workout`, async () => {
  try { for (let s = 1; s <= RUNS; s++) await damaged(s * 104729, { importer }); } finally { process.env.TZ = zone; }
});

// ---------- The counterexamples, each as its smallest case ----------
async function twoLogged() {
  const S = await freshApp('2026-10-26T07:00');
  plan(S, ['2026-10-26', '2026-10-28']);
  logOn(S, '2026-10-26');
  return S;
}
async function loadText(text, when = '2026-10-27T09:00') {
  globalThis.localStorage = memoryStorage(null);
  globalThis.localStorage.setItem('pengyu.v1', text);
  const S = await importer();
  S.setClock(() => new Date(when));
  return S;
}

test('CX1: a save cut short keeps everything written before the cut (it used to start over and lose every workout)', async () => {
  const S = await twoLogged();
  const text = globalThis.localStorage.getItem('pengyu.v1');
  const cut = text.indexOf('"weekBonusPaid"') - 1;   // the write stopped after the log and the Fish
  const R = await loadText(text.slice(0, cut));
  assert.ok(R.state.log['2026-10-26'], 'the logged workout is kept');
  assert.deepEqual(R.state.plans['2026-10-26'].days, ['2026-10-26', '2026-10-28'], 'and the plan');
  assert.deepEqual(R.state.fish, { balance: 10, lifetime: 10 });
  const mid = await loadText(text.slice(0, text.indexOf('"fish"') + 9));   // cut inside the Fish: counted again from the log
  assert.ok(mid.state.log['2026-10-26']);
  assert.deepEqual(mid.state.fish, { balance: 10, lifetime: 10 });
});

test('CX2: a save whose version number is garbled keeps its progress (it used to start over)', async () => {
  const S = await twoLogged();
  const saved = JSON.parse(globalThis.localStorage.getItem('pengyu.v1'));
  for (const v of [true, '1', null]) {
    const R = await loadText(JSON.stringify({ ...saved, v }));
    assert.ok(R.state.log['2026-10-26'], `v = ${JSON.stringify(v)}`);
    assert.equal(R.state.fish.balance, 10);
  }
  const gone = { ...saved }; delete gone.v;
  assert.ok((await loadText(JSON.stringify(gone))).state.log['2026-10-26'], 'no version at all');
});

test('CX3: a broken logged day (null) no longer stops the app from starting, and the day stays logged', async () => {
  const S = await twoLogged();
  const saved = JSON.parse(globalThis.localStorage.getItem('pengyu.v1'));
  saved.log['2026-10-26'] = null;
  const R = await loadText(JSON.stringify(saved));
  assert.doesNotThrow(() => { R.route(R.thisWeek()); R.logPreview(); R.nextStop(); R.streakInfo(); });
  assert.equal(R.state.log['2026-10-26'].kind, 'planned', 'a planned day, so a planned workout');
  assert.equal(R.state.fish.balance, 10, 'and its Fish stay');
});

test('CX4: a plan whose days are not a list no longer stops the app; the days already logged stay its stations', async () => {
  const S = await twoLogged();
  logOn(S, '2026-10-28');   // both planned days logged: the week is hit, 45 Fish
  const saved = JSON.parse(globalThis.localStorage.getItem('pengyu.v1'));
  saved.plans['2026-10-26'].days = '12';
  const R = await loadText(JSON.stringify(saved), '2026-10-29T09:00');
  assert.doesNotThrow(() => { R.route(R.thisWeek()); R.logPreview(); R.weekGoal(); R.streakInfo(); });
  assert.deepEqual(R.state.plans['2026-10-26'].days, ['2026-10-26', '2026-10-28'], 'the logged days are the stations again');
  assert.deepEqual(R.state.fish, { balance: 45, lifetime: 45 });
  assert.equal(R.logWorkout().bonus, 0, 'and the week bonus is not paid again');
});

test('CX5: a broken entry in the action list (null) no longer stops the app from starting', async () => {
  const S = await twoLogged();
  const saved = JSON.parse(globalThis.localStorage.getItem('pengyu.v1'));
  saved.events.push(null, 7, { type: 3 });
  const R = await loadText(JSON.stringify(saved));
  assert.doesNotThrow(() => { R.lastBackupAt(); R.noteAppOpened(); });
  assert.ok(R.state.log['2026-10-26']);
});

test('CX6: Fish saved as the wrong type are counted again from the log, so a payout adds and never joins text', async () => {
  const S = await twoLogged();
  const saved = JSON.parse(globalThis.localStorage.getItem('pengyu.v1'));
  for (const fish of [{ balance: '10', lifetime: '10' }, { balance: [], lifetime: {} }, { balance: -5, lifetime: 10 }, { balance: 50, lifetime: 10 }, null]) {
    const R = await loadText(JSON.stringify({ ...saved, fish }), '2026-10-28T09:00');
    assert.deepEqual(R.state.fish, { balance: 10, lifetime: 10 }, JSON.stringify(fish));
    R.logWorkout();   // the second planned day: +10 and the +25 week bonus
    assert.deepEqual(R.state.fish, { balance: 45, lifetime: 45 }, `after a log, from ${JSON.stringify(fish)}`);
  }
});

test('CX7: a backup without its list of paid week bonuses cannot pay a full week twice (it paid +25 again on the next workout)', async () => {
  const S = await freshApp('2026-10-26T07:00');
  plan(S, ['2026-10-26', '2026-10-27']);
  logOn(S, '2026-10-26'); logOn(S, '2026-10-27');
  assert.equal(S.state.fish.balance, 45);
  const backup = JSON.parse(S.exportData()); delete backup.weekBonusPaid;
  assert.ok(S.importData(JSON.stringify(backup)).ok);
  const r = logOn(S, '2026-10-28');   // beyond the plan
  assert.equal(r.kind, 'extra');
  assert.equal(r.bonus, 0, 'no second bonus');
  assert.equal(S.state.fish.balance, 45);
  const R = await reload(S, '2026-10-29T09:00');   // and the same after a reload
  assert.equal(R.logWorkout().bonus, 0);
});

test('CX8: a save from a newer Pengyu is shown but never written over by this copy', async () => {
  const S = await twoLogged();
  const saved = JSON.parse(globalThis.localStorage.getItem('pengyu.v1'));
  const newer = JSON.stringify({ ...saved, v: 2, future: 'kept' });
  const R = await loadText(newer, '2026-10-28T09:00');
  assert.ok(R.state.log['2026-10-26']);
  assert.equal(R.storageOk(), false, 'this copy saves nothing over it');
  R.logWorkout();
  assert.equal(globalThis.localStorage.getItem('pengyu.v1'), newer, 'the newer save is untouched');
});

test('a healthy save comes back byte for byte: the repair changes nothing that is not broken', async () => {
  // A new player, so the save is first written by the app itself and only then read back through the repair
  // (a save handed to the app is repaired on the way in, which would hide a repair that rewrites healthy saves).
  const S = await freshApp('2026-10-26T07:00');
  plan(S, ['2026-10-26', '2026-10-27', '2026-10-30']);
  logOn(S, '2026-10-26'); logOn(S, '2026-10-27');
  at(S, '2026-10-27T18:00'); S.moveStation('2026-10-30', '2026-10-31');
  logOn(S, '2026-10-31');                                    // 10 + 10 + 10 + 25 = 55 Fish
  assert.deepEqual(S.state.fish, { balance: 55, lifetime: 55 });
  assert.ok(S.buy('scarf')); S.toggleWear('scarf');
  const text = globalThis.localStorage.getItem('pengyu.v1');
  const R = await loadText(text);
  assert.equal(JSON.stringify(R.state), text);
});
