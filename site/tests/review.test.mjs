// The adversarial launch review of Dec 11 2026 (claims 1-5): each confirmed failure as its smallest case.
// Written red against ac51599 first, then fixed in state.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshApp, reload, plan, logOn, at, memoryStorage } from './helpers.mjs';

let copy = 0;
const KEY = 'pengyu.v1';
// A second tab of the same browser: another copy of state.js reading the same storage.
async function otherTab(when) {
  const S = await import(new URL(`../js/pengyu/state.js?tab=${++copy}`, import.meta.url));
  S.setClock(() => new Date(when));
  return S;
}
// A browser whose storage holds this text, opened at a moment.
async function openWith(storage, when) {
  globalThis.localStorage = storage;
  return otherTab(when);
}
const stored = () => JSON.parse(globalThis.localStorage.getItem(KEY));
const comebackSources = (save) => Object.values(save.log).map((l) => l.comeback).filter(Boolean);

// Mon Dec 7 planned and left open, Thu 10 and Fri 11 planned.
async function gapWeek() {
  const S = await freshApp('2026-12-07T07:00');
  assert.ok(plan(S, ['2026-12-07', '2026-12-10', '2026-12-11']));
  return S;
}

// ---------- Claims 1 and 4: one missed day pays its comeback once, whatever order the days are logged in ----------
test('a missed day pays its +15 comeback once, even when the clock goes back a day after it was paid', async () => {
  const S = await gapWeek();
  const wed = logOn(S, '2026-12-09');   // moves Thursday here; comes back from Monday
  assert.equal(wed.comeback, 15);
  const tue = logOn(S, '2026-12-08');   // the clock now says Tuesday: moves Friday here
  assert.equal(tue.kind, 'planned');
  assert.equal(tue.comeback, 0, 'Monday\'s comeback was already paid on Wednesday');
  assert.deepEqual(S.state.fish, { balance: 35, lifetime: 35 }, '10 + 15, then 10 (it paid 50)');
  assert.deepEqual(comebackSources(stored()), ['2026-12-07']);
  const R = await reload(S, '2026-12-08T18:00');
  assert.equal(R.comebackDue(), '', 'and after a reload');
});

test('flying west over the date line cannot pay the same comeback twice', async () => {
  const zone = process.env.TZ;
  try {
    process.env.TZ = 'Pacific/Kiritimati';   // UTC+14
    const S = await gapWeek();
    S.setClock(() => new Date('2026-12-08T11:30:00Z'));   // Wed Dec 9, 01:30 in Kiritimati
    assert.equal(S.today(), '2026-12-09');
    assert.equal(S.logWorkout().comeback, 15);
    process.env.TZ = 'Pacific/Honolulu';   // UTC-10: the same flight lands on Tuesday
    S.setClock(() => new Date('2026-12-08T20:00:00Z'));
    assert.equal(S.today(), '2026-12-08');
    const r = S.logWorkout();
    assert.equal(r.kind, 'planned');
    assert.equal(r.comeback, 0);
    assert.deepEqual(S.state.fish, { balance: 35, lifetime: 35 });
  } finally { process.env.TZ = zone; }
});

test('two different missed days still pay one comeback each (the rule is per missed day, unchanged)', async () => {
  const S = await freshApp('2026-12-07T07:00');
  assert.ok(plan(S, ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10']));
  assert.equal(logOn(S, '2026-12-08').comeback, 15);   // back from Monday
  assert.equal(logOn(S, '2026-12-10').comeback, 15);   // back from Wednesday
  assert.deepEqual(S.state.fish, { balance: 50, lifetime: 50 });
});

// ---------- Claim 2: a stale tab never erases a workout another tab logged ----------
async function twoTabs() {
  const A = await freshApp('2026-12-07T07:00');
  assert.ok(plan(A, ['2026-12-07', '2026-12-08', '2026-12-09']));
  logOn(A, '2026-12-07'); logOn(A, '2026-12-08');
  assert.equal(A.state.fish.balance, 20);
  const B = await otherTab('2026-12-09T08:00');   // opened while A shows 20
  assert.equal(B.state.fish.balance, 20);
  assert.equal(logOn(A, '2026-12-09').bonus, 25);   // A finishes the week: 55
  return { A, B };
}
test('a stale tab saving a backup note keeps the workout another tab logged (55 Fish stayed 55, not 20)', async () => {
  const { B } = await twoTabs();
  B.markBackupSaved();
  assert.equal(stored().fish.balance, 55);
  assert.ok(stored().log['2026-12-09'], 'Wednesday stays logged');
  assert.ok(stored().events.some((e) => e.type === 'backup_saved'), 'and the note is kept too');
  assert.equal(B.state.fish.balance, 55, 'the stale tab now shows the newer save');
});
test('a stale tab coming back the next day keeps the other tab\'s workout', async () => {
  const { B } = await twoTabs();
  at(B, '2026-12-10T08:00');
  B.noteAppOpened();
  assert.ok(stored().log['2026-12-09']);
  assert.deepEqual(stored().fish, { balance: 55, lifetime: 55 });
});
test('a stale tab logging the same day pays nothing twice; on another day both workouts are kept', async () => {
  const { B } = await twoTabs();
  at(B, '2026-12-09T18:00');
  assert.equal(B.logWorkout(), null, 'Wednesday is already logged');
  assert.deepEqual(stored().fish, { balance: 55, lifetime: 55 });
  const extra = logOn(B, '2026-12-10');
  assert.equal(extra.kind, 'extra');
  assert.ok(stored().log['2026-12-09'] && stored().log['2026-12-10']);
});
test('a stale tab cannot bring back a save another tab erased', async () => {
  const { A, B } = await twoTabs();
  A.reset();
  B.noteAppOpened();
  assert.deepEqual(stored() ? stored().log : {}, {}, 'no workout comes back');
});

// ---------- Claim 3: a damaged plan time repairs; a failed read never writes a fresh game over the save ----------
async function threeLogged() {
  const S = await freshApp('2026-12-07T07:00');
  assert.ok(plan(S, ['2026-12-07', '2026-12-08', '2026-12-09']));
  for (const d of ['2026-12-07', '2026-12-08', '2026-12-09']) logOn(S, d);
  assert.deepEqual(S.state.fish, { balance: 55, lifetime: 55 });
  return stored();
}
test('a plan time that cannot be read as text is repaired, and its three workouts and 55 Fish stay', async () => {
  const save = await threeLogged();
  save.plans['2026-12-07'].time = { toString: null };
  const R = await openWith(memoryStorage(save), '2026-12-10T08:00');
  R.noteAppOpened();
  assert.equal(Object.keys(stored().log).length, 3);
  assert.deepEqual(stored().fish, { balance: 55, lifetime: 55 });
  assert.equal(stored().plans['2026-12-07'].time, '07:00');
});
test('a plan time saved as a list is repaired, so the invite and the app\'s own backup still work', async () => {
  const save = await threeLogged();
  save.plans['2026-12-07'].time = ['07:00'];
  const R = await openWith(memoryStorage(save), '2026-12-09T08:00');
  assert.equal(typeof R.state.plans['2026-12-07'].time, 'string');
  assert.doesNotThrow(() => R.inviteText({ days: true, time: true, place: true }));
  assert.ok(R.checkBackup(R.exportData()).ok, 'its own backup restores');
});
test('when the save cannot be read or repaired, the app writes nothing over it', async () => {
  const save = await threeLogged();
  const text = JSON.stringify(save);
  // A read that fails once at startup.
  const flaky = memoryStorage(save);
  let fail = true;
  const get = flaky.getItem;
  flaky.getItem = (k) => { if (k === KEY && fail) { fail = false; throw new Error('read failed'); } return get(k); };
  const R = await openWith(flaky, '2026-12-10T08:00');
  assert.equal(R.storageOk(), false, 'shown as not saving');
  assert.equal(flaky.getItem(KEY), text, 'the empty start wrote nothing');
  R.noteAppOpened(); R.markBackupSaved();   // the next change reads the save again, which now works
  const after = JSON.parse(flaky.getItem(KEY));
  assert.equal(Object.keys(after.log).length, 3, 'so the workouts are kept, never replaced by a fresh game');
  assert.deepEqual(after.fish, { balance: 55, lifetime: 55 });
  assert.deepEqual(R.state.fish, { balance: 55, lifetime: 55 }, 'and shown');
  // A repair that fails on something no rule expected (a getter that throws).
  const odd = memoryStorage(null);
  odd.setItem(KEY, text);
  const realParse = JSON.parse;
  JSON.parse = (t, ...rest) => { const o = realParse(t, ...rest); if (t === text) Object.defineProperty(o, 'plans', { get() { throw new Error('unreadable'); }, enumerable: true }); return o; };
  let S;
  try { S = await openWith(odd, '2026-12-10T08:00'); } finally { JSON.parse = realParse; }
  assert.equal(S.storageOk(), false);
  S.noteAppOpened();
  assert.equal(odd.getItem(KEY), text, 'still untouched');
});

// ---------- Claim 5: Fish counted again from the log never include a phantom bonus ----------
test('Fish counted again from the log pay no phantom week bonus and no comeback on an extra ride', async () => {
  const S = await freshApp('2026-12-07T07:00');
  assert.ok(plan(S, ['2026-12-07', '2026-12-08']));
  logOn(S, '2026-12-08');   // Monday open: +10 +15 comeback = 25
  const save = stored();
  assert.deepEqual(save.fish, { balance: 25, lifetime: 25 });
  // Paid-bonus records for weeks that were never hit, an extra ride tagged as a comeback, and the Fish gone.
  save.weekBonusPaid = ['2026-11-30', '2026-12-07'];
  save.log['2026-12-05'] = { at: '2026-12-05T17:00:00.000Z', kind: 'extra', comeback: '2026-11-30' };
  delete save.fish;
  const R = await openWith(memoryStorage(save), '2026-12-09T08:00');
  assert.deepEqual(R.state.fish, { balance: 25, lifetime: 25 }, 'only what was earned');
  assert.ok(!R.state.weekBonusPaid.includes('2026-12-07'), 'this week is not on record as paid');
  // So hitting the week later still pays its real bonus.
  const S2 = await freshApp('2026-12-07T07:00');
  assert.ok(plan(S2, ['2026-12-07', '2026-12-08']));
  logOn(S2, '2026-12-07');
  const early = stored(); early.weekBonusPaid = ['2026-12-07'];
  const R2 = await openWith(memoryStorage(early), '2026-12-08T08:00');
  assert.equal(R2.logWorkout().bonus, 25, 'the week was not hit when it was marked paid');
});
test('a save with one comeback tagged on two days counts it once when the Fish are counted again', async () => {
  const S = await gapWeek();
  logOn(S, '2026-12-09');
  const save = stored();
  save.log['2026-12-08'] = { at: '2026-12-08T17:00:00.000Z', kind: 'planned', comeback: '2026-12-07' };
  save.plans['2026-12-07'].days = ['2026-12-07', '2026-12-08', '2026-12-09'];
  delete save.fish;
  const R = await openWith(memoryStorage(save), '2026-12-10T08:00');
  assert.equal(R.state.fish.lifetime, 35, '10 + 10 + one 15');
});

// ---------- Claim 7: the review's surviving mutations, now caught ----------
test('opening the app on a day already logged keeps that day\'s workout, shown and saved', async () => {
  const S = await freshApp('2026-12-07T07:00');
  assert.ok(plan(S, ['2026-12-07', '2026-12-09']));
  logOn(S, '2026-12-07');   // logged before the app noted that it opened today
  const R = await reload(S, '2026-12-07T20:00');
  assert.equal(R.noteAppOpened(), true);
  assert.ok(R.state.log['2026-12-07'], 'shown');
  assert.ok(stored().log['2026-12-07'], 'saved');
  assert.equal(stored().fish.balance, 10);
});

test('a broken logged day stays logged on every day of the month, leap day included', async () => {
  const days = [...Array.from({ length: 31 }, (_, i) => `2026-01-${String(i + 1).padStart(2, '0')}`), '2028-02-29'];
  for (const d of days) {
    const S = await freshApp(`${d}T12:00`);
    const monday = S.weekStart(d);
    const other = S.addDays(d, d === monday ? 1 : -1);
    const pair = [d, other].sort();
    const save = {
      v: 1, plans: { [monday]: { target: 2, days: pair, time: '07:00', window: 'before class', place: 'at the gym', moves: [] } },
      log: { [pair[0]]: { at: `${pair[0]}T12:00:00.000Z`, kind: 'planned' }, [pair[1]]: { at: `${pair[1]}T12:00:00.000Z`, kind: 'planned' } },
      fish: { balance: 45, lifetime: 45 }, weekBonusPaid: [monday],
    };
    save.log[d] = null;
    const R = await openWith(memoryStorage(save), `${S.addDays(d, 1)}T09:00`);
    assert.equal(R.state.log[d] && R.state.log[d].kind, 'planned', `${d} stays a planned workout`);
    assert.deepEqual(R.state.fish, { balance: 45, lifetime: 45 }, d);
  }
});

test('a save with nothing readable in it is left exactly as it is: shown empty, saving nothing', async () => {
  for (const text of ['{', 'garbage', '[1,2]', '"text"', 'null']) {
    const storage = memoryStorage(null);
    storage.setItem(KEY, text);
    const R = await openWith(storage, '2026-12-10T08:00');
    assert.equal(R.storageOk(), false, text);
    R.noteAppOpened(); R.markTipSeen();
    assert.equal(storage.getItem(KEY), text, `${text}: untouched`);
    R.reset();   // starting over is the player's choice, and then saving works again
    assert.equal(R.storageOk(), true);
    R.noteAppOpened();
    assert.ok(stored().events.some((e) => e.type === 'app_opened'));
  }
});

test('with storage full at startup, the save is still shown (read only) and left as it is', async () => {
  const save = await threeLogged();
  const text = JSON.stringify(save);
  const full = memoryStorage(save);
  full.setItem = () => { throw new Error('QuotaExceededError'); };
  const R = await openWith(full, '2026-12-10T08:00');
  assert.equal(R.storageOk(), false);
  assert.deepEqual(R.state.fish, { balance: 55, lifetime: 55 }, 'shown, not an empty game');
  assert.equal(Object.keys(R.state.log).length, 3);
  R.noteAppOpened();
  assert.equal(full.getItem(KEY), text);
});

test('a tab\'s own save is never read as another tab\'s change, and an open already noted by another tab is not noted twice', async () => {
  const A = await freshApp('2026-12-07T07:00');
  assert.ok(plan(A, ['2026-12-07', '2026-12-09']));
  logOn(A, '2026-12-07');
  assert.equal(A.sync(), false, 'nothing new after its own save');
  const B = await otherTab('2026-12-08T09:00');
  at(A, '2026-12-08T09:00');
  assert.equal(A.noteAppOpened(), true);
  assert.equal(B.noteAppOpened(), false, 'A already noted today');
  assert.equal(stored().events.filter((e) => e.type === 'app_opened').length, 1);
});
