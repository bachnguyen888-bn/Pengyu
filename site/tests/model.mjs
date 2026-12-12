// The rules of the game written a second time, from the spec and independently of state.js, and a
// seeded random player who plans, moves, logs, buys, wears, reloads and travels in time against both.
// After every step the app must agree with this model and keep every invariant (see check()).
// Not a test file itself: fuzz.test.mjs runs a few hundred games in the suite, and
// `node site/tests/model.mjs <runs> <firstSeed>` runs as many as asked (the launch report used 10,000+).
import assert from 'node:assert/strict';
import { memoryStorage } from './helpers.mjs';

// ---------- A seeded random source (mulberry32): the same seed is the same game ----------
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = (list) => list[Math.floor(next() * list.length)];
  return { next, int, pick, chance: (p) => next() < p };
}

// ---------- Calendar arithmetic on plain dates (UTC, no clocks or time zones involved) ----------
const ms = (key) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const key = (t) => new Date(t).toISOString().slice(0, 10);
export const plus = (k, n) => key(ms(k) + n * 86400000);
export const weekday = (k) => (new Date(ms(k)).getUTCDay() + 6) % 7;   // Monday 0 ... Sunday 6
export const mondayOf = (k) => plus(k, -weekday(k));
export const daysOf = (monday) => Array.from({ length: 7 }, (_, i) => plus(monday, i));
const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const RULES = {
  station: 10, bonus: 25, comeback: 15,
  gear: [['scarf', 40], ['cap', 90], ['backpack', 150], ['conductor', 240]],
  train: [['headlamp', 50], ['paint', 80], ['car', 130]],
  extras: ['decal-star', 'hat-bobble', 'decal-wave', 'hat-sun', 'decal-bolt', 'hat-party'],
};
const PRICE = Object.fromEntries([...RULES.gear, ...RULES.train]);

// ---------- The model ----------
export function model() {
  const M = { plans: {}, log: {}, balance: 0, lifetime: 0, bonusPaid: new Set(), owned: new Set(), extras: [] };
  const planDays = () => Object.values(M.plans).flatMap((p) => p.days);
  M.planning = (t) => { const mon = mondayOf(t); return 7 - weekday(t) < 2 ? plus(mon, 7) : mon; };
  M.comebackDue = (t) => {
    const missed = planDays().filter((d) => d < t && !M.log[d]).sort().pop() || '';
    const lastPlanned = Object.keys(M.log).filter((d) => d < t && M.log[d].kind === 'planned').sort().pop() || '';
    // Each missed day pays once, whatever order the days were logged in.
    return missed && lastPlanned < missed && !Object.values(M.log).some((l) => l.comeback === missed) ? missed : '';
  };
  M.create = (t, week, target, days) => {
    if (week !== M.planning(t) || M.plans[week]) return false;
    const picked = [...new Set(days)].sort();
    if (![2, 3, 4].includes(target) || picked.length !== target) return false;
    if (!picked.every((d) => mondayOf(d) === week && d >= t)) return false;
    M.plans[week] = { target, days: picked };
    return true;
  };
  M.move = (t, from, to) => {
    const week = mondayOf(from); const p = M.plans[week];
    if (!p || !p.days.includes(from) || M.log[from] || from < t) return false;
    if (mondayOf(to) !== week || to < t || p.days.includes(to) || M.log[to]) return false;
    p.days[p.days.indexOf(from)] = to;
    return true;
  };
  M.logOn = (t) => {
    if (M.log[t]) return null;
    const week = mondayOf(t); const p = M.plans[week];
    if (!p) return null;
    let kind = 'planned'; let movedFrom = null;
    if (!p.days.includes(t)) {
      const next = [...p.days].sort().find((d) => d > t && !M.log[d]);
      if (next) { movedFrom = next; p.days[p.days.indexOf(next)] = t; } else kind = 'extra';
    }
    const comeback = kind === 'planned' ? M.comebackDue(t) : '';
    M.log[t] = { kind, comeback };
    let fish = 0; let bonus = 0; let cb = 0; let extra = null;
    if (kind === 'planned') fish = RULES.station;
    if (comeback) cb = RULES.comeback;
    if (kind === 'extra' && M.extras.length < RULES.extras.length) { extra = RULES.extras[M.extras.length]; M.extras.push(extra); }
    if (p.days.every((d) => M.log[d]) && !M.bonusPaid.has(week)) { M.bonusPaid.add(week); bonus = RULES.bonus; }
    M.balance += fish + cb + bonus; M.lifetime += fish + cb + bonus;
    return { kind, fish, bonus, comeback: cb, extra, movedFrom };
  };
  M.buy = (id) => {
    if (!(id in PRICE) || M.owned.has(id)) return false;
    const gi = RULES.gear.findIndex(([g]) => g === id);
    if (gi > 0 && !M.owned.has(RULES.gear[gi - 1][0])) return false;
    if (M.balance < PRICE[id]) return false;
    M.balance -= PRICE[id]; M.owned.add(id);
    return true;
  };
  // Week streak with one free cover per calendar month, from the spec: a hit week adds one; the first
  // unhit week of a month (by its Monday) keeps a running streak without adding; any other unhit week ends it.
  M.streak = (t) => {
    const current = mondayOf(t);
    const first = Object.keys(M.plans).sort()[0];
    const used = new Set(); const covered = []; let streak = 0;
    const hit = (m) => Boolean(M.plans[m] && M.plans[m].days.every((d) => M.log[d]));
    if (first) for (let m = first; m < current; m = plus(m, 7)) {
      if (hit(m)) streak += 1;
      else if (streak > 0 && !used.has(m.slice(0, 7))) { used.add(m.slice(0, 7)); covered.push(m); }
      else streak = 0;
    }
    if (hit(current)) streak += 1;
    return { streak, covered };
  };
  return M;
}

// ---------- The invariants, checked against the app's live state after every step ----------
export function check(S, M, t, where) {
  const st = S.state;
  const msg = (s) => `${where}: ${s}`;
  // Fish: whole numbers, never negative, and every Fish accounted for by a logged workout.
  assert.ok(Number.isSafeInteger(st.fish.balance) && st.fish.balance >= 0, msg(`balance ${st.fish.balance}`));
  assert.ok(Number.isSafeInteger(st.fish.lifetime) && st.fish.lifetime >= st.fish.balance, msg('lifetime'));
  const logs = Object.entries(st.log);
  const earned = logs.filter(([, l]) => l.kind === 'planned').length * RULES.station + logs.filter(([, l]) => l.comeback).length * RULES.comeback + st.weekBonusPaid.length * RULES.bonus;
  assert.equal(st.fish.lifetime, earned, msg('lifetime = 10 per planned log + 15 per comeback + 25 per bonus week'));
  const spent = Object.keys(st.owned).reduce((s, id) => s + PRICE[id], 0);
  assert.equal(st.fish.balance, st.fish.lifetime - spent, msg('balance = earned - spent'));
  for (const [id, o] of Object.entries(st.owned)) assert.equal(o.price, PRICE[id], msg(`${id} price`));
  // Gear only in order; extras only in order; one bonus per week, each for a week whose plan is all logged.
  const gearOwned = RULES.gear.map(([g]) => Boolean(st.owned[g]));
  assert.ok(gearOwned.every((v, i) => !v || i === 0 || gearOwned[i - 1]), msg('gear bought out of order'));
  assert.deepEqual(st.extras.map((x) => x.id), RULES.extras.slice(0, st.extras.length), msg('extras out of order'));
  assert.equal(new Set(st.weekBonusPaid).size, st.weekBonusPaid.length, msg('a week bonus paid twice'));
  for (const m of st.weekBonusPaid) assert.ok(st.plans[m] && st.plans[m].days.every((d) => st.log[d]), msg(`bonus for unhit ${m}`));
  // Plans: 2, 3 or 4 different days inside their own Monday-to-Sunday week.
  for (const [monday, p] of Object.entries(st.plans)) {
    assert.equal(weekday(monday), 0, msg(`${monday} is a Monday`));
    assert.ok([2, 3, 4].includes(p.target) && p.days.length === p.target && new Set(p.days).size === p.target, msg(`plan ${monday}`));
    assert.ok(p.days.every((d) => mondayOf(d) === monday), msg(`plan ${monday} days in week`));
    // The train stops at the last filled station.
    const r = S.route(monday);
    const sorted = [...p.days].sort();
    const lastDone = sorted.map((d) => Boolean(st.log[d])).lastIndexOf(true);
    assert.equal(r.trainAt, lastDone + 1, msg(`trainAt ${monday}`));
    assert.ok(r.trainAt >= 0 && r.trainAt <= r.stations.length, msg('trainAt in range'));
  }
  // Comebacks, checked without the rule that picks them: each missed day pays at most once, only to a
  // planned workout dated after it. (With the clock set back, the missed day itself can be logged or its
  // station moved afterwards; neither pays anything twice.)
  const sources = logs.filter(([, l]) => l.comeback).map(([d, l]) => [d, l.comeback]);
  assert.equal(new Set(sources.map(([, c]) => c)).size, sources.length, msg(`one comeback paid twice: ${JSON.stringify(sources)}`));
  for (const [d, c] of sources) {
    assert.ok(c < d, msg(`comeback on ${d} from ${c}`));
    assert.equal(st.log[d].kind, 'planned', msg(`comeback on extra ${d}`));
  }
  // Extras never pay and never sit on a planned day.
  for (const [d, l] of logs) if (l.kind === 'extra') assert.ok(!l.comeback && !(st.plans[S.weekStart(d)] || { days: [] }).days.includes(d), msg(`extra ${d}`));
  // The model agrees: the same plans, the same log, the same Fish, the same streak and covers.
  assert.deepEqual(Object.fromEntries(Object.entries(st.plans).map(([m, p]) => [m, [...p.days].sort()])), Object.fromEntries(Object.entries(M.plans).map(([m, p]) => [m, [...p.days].sort()])), msg('plans differ from the model'));
  assert.deepEqual(Object.fromEntries(logs.map(([d, l]) => [d, [l.kind, l.comeback || '']])), Object.fromEntries(Object.entries(M.log).map(([d, l]) => [d, [l.kind, l.comeback || '']])), msg('log differs from the model'));
  assert.equal(st.fish.balance, M.balance, msg('balance differs from the model'));
  const si = S.streakInfo(); const ms2 = M.streak(t);
  assert.equal(si.streak, ms2.streak, msg('streak differs from the model'));
  assert.deepEqual(si.covered, ms2.covered, msg('covers differ from the model'));
  assert.equal(new Set(si.covered.map((m) => m.slice(0, 7))).size, si.covered.length, msg('two covers in one month'));
}

// ---------- One random game ----------
const ZONES = ['America/Los_Angeles', 'America/New_York', 'America/St_Johns', 'Europe/London', 'UTC', 'Asia/Kolkata', 'Australia/Lord_Howe', 'Pacific/Auckland', 'Pacific/Kiritimati', 'Pacific/Pago_Pago'];
// Starting days chosen near the edges that break date code: year ends, leap days, month ends, clock changes.
const EDGES = ['2023-12-25', '2024-02-26', '2024-12-28', '2025-12-29', '2026-03-05', '2026-10-29', '2026-12-28', '2027-02-25', '2028-02-24', '2028-12-28', '2031-12-29', '2036-02-28'];

export async function game(seed, { steps = 45, importer, zone } = {}) {
  const R = rng(seed);
  const tz = zone || R.pick(ZONES);
  process.env.TZ = tz;
  const start = R.chance(0.6) ? plus(R.pick(EDGES), R.int(-3, 3)) : plus('2020-01-01', R.int(0, 365 * 15));
  let t = start; let hm = '08:00';
  const stamp = () => `${t}T${hm}`;
  globalThis.localStorage = memoryStorage(null);
  let S = await importer();
  const clock = () => { const d = new Date(stamp()); S.setClock(() => d); assert.equal(localDay(d), t, `clock ${stamp()} in ${tz}`); };
  clock();
  const M = model();
  const trace = [];
  const where = () => `seed ${seed} (${tz}) step ${trace.length}: ${trace.slice(-6).join(' | ')}`;
  for (let i = 0; i < steps; i++) {
    const roll = R.next();
    if (roll < 0.22) {   // time passes: an hour to a few weeks, sometimes backwards (a clock set wrong)
      const back = R.chance(0.06);
      const days = back ? -R.int(1, 3) : R.chance(0.15) ? R.int(5, 20) : R.int(0, 2);
      t = plus(t, days); hm = R.pick(['00:00', '00:30', '01:30', '02:30', '06:15', '12:00', '17:00', '23:30', '23:59']);
      // A local time that does not exist on a clock-change night moves; keep the day it lands on honest.
      const d = new Date(stamp()); if (localDay(d) !== t) hm = '12:00';
      clock(); trace.push(`at ${stamp()}`);
    } else if (roll < 0.36) {   // plan a week: usually a fair try, sometimes a wrong one
      const week = R.chance(0.85) ? M.planning(t) : plus(mondayOf(t), R.pick([-7, 0, 7, 14]));
      const target = R.chance(0.9) ? R.int(2, 4) : R.pick([0, 1, 5]);
      const pool = daysOf(week).filter((d) => R.chance(0.15) || d >= t);
      const days = []; while (days.length < target && pool.length) days.push(pool.splice(R.int(0, pool.length - 1), 1)[0]);
      if (R.chance(0.05) && days.length) days.push(days[0]);   // a repeated day
      const got = Boolean(S.createPlan({ week, target, days, time: '06:30', window: 'before work', place: 'the park' }));
      const want = M.create(t, week, target, days);
      trace.push(`plan ${week} ${days.join(',')}=${got}`);
      assert.equal(got, want, `${where()}: createPlan`);
    } else if (roll < 0.45) {   // move a station
      const week = mondayOf(t); const p = M.plans[week] || M.plans[plus(week, 7)];
      const from = p && R.chance(0.85) ? R.pick(p.days) : plus(t, R.int(-2, 6));
      const to = plus(mondayOf(from), R.int(0, 6));
      const got = Boolean(S.moveStation(from, to));
      const want = M.move(t, from, to);
      trace.push(`move ${from}>${to}=${got}`);
      assert.equal(got, want, `${where()}: moveStation`);
    } else if (roll < 0.72) {   // log, often twice in a row (a double tap)
      const taps = R.chance(0.3) ? 2 : 1;
      for (let k = 0; k < taps; k++) {
        const got = S.logWorkout(); const want = M.logOn(t);
        trace.push(`log ${t}${k ? ' again' : ''}=${got ? got.kind : null}`);
        assert.equal(Boolean(got), Boolean(want), `${where()}: logWorkout`);
        if (got) {
          for (const f of ['kind', 'fish', 'bonus', 'comeback', 'movedFrom']) assert.equal(got[f], want[f], `${where()}: log ${f}`);
          assert.equal(got.extra ? got.extra.id : null, want.extra, `${where()}: log extra`);
        }
      }
    } else if (roll < 0.82) {   // try to buy something
      const id = R.pick([...RULES.gear, ...RULES.train].map(([x]) => x).concat(['nothing']));
      const got = Boolean(S.buy(id)); const want = M.buy(id);
      trace.push(`buy ${id}=${got}`);
      assert.equal(got, want, `${where()}: buy`);
    } else if (roll < 0.87) {   // wear or repaint: looks only
      const before = JSON.stringify([S.state.fish, S.state.log, S.state.owned]);
      if (R.chance(0.5)) S.toggleWear(R.pick(['scarf', 'cap', 'backpack', 'conductor', ...RULES.extras]));
      else S.setPaint(R.pick(['navy', 'coral', 'sunny', 'pink', 'charcoal', 'mint']));
      assert.equal(JSON.stringify([S.state.fish, S.state.log, S.state.owned]), before, `${where()}: wearing changed progress`);
      trace.push('wear');
    } else if (roll < 0.95) {   // reload the page mid-flow: a new copy of the app reads the save
      const before = JSON.stringify(S.state);
      const saved = globalThis.localStorage.getItem('pengyu.v1');
      globalThis.localStorage = memoryStorage(saved ? JSON.parse(saved) : null);
      S = await importer(); clock();
      // Nothing saved yet (nothing has happened): the new copy starts fresh, and only its creation time differs.
      const same = (x) => (saved ? x : x.replace(/"createdAt":"[^"]*"/, ''));
      assert.equal(same(JSON.stringify(S.state)), same(before), `${where()}: reload changed the save`);
      trace.push('reload');
    } else {   // a backup out and straight back in: nothing changes but the restore note
      const before = JSON.parse(JSON.stringify(S.state));
      const r = S.importData(S.exportData());
      assert.ok(r.ok, `${where()}: own backup refused`);
      const after = JSON.parse(JSON.stringify(S.state)); after.events.pop(); before.events = before.events.slice(0, after.events.length);
      assert.deepEqual(after, before, `${where()}: backup round trip`);
      trace.push('backup');
    }
    check(S, M, t, where());
  }
  return { seed, tz, start, last: t, steps: trace.length, logs: Object.keys(M.log).length, plans: Object.keys(M.plans).length, owned: M.owned.size };
}

// ---------- A damaged save: the app must start, keep its Fish whole and keep every logged workout ----------
// A save is damaged one way at a time: cut short at a random point (a write that stopped), one value given
// the wrong type, one key deleted, or one logged day's entry broken. Then a new copy of the app loads it.
// What must hold: nothing throws, now or on the next screen's reads and taps; Fish are whole and never
// negative; and every logged workout whose entry is still readable in the damaged text is still logged.
const BAD = [null, true, 0, -40, 1.5, 'x', '12', [], {}, [1, 2], { kind: 'planned' }, NaN];
export async function damaged(seed, { importer } = {}) {
  const R = rng(seed);
  const played = await game(seed, { importer, steps: R.int(30, 90) });
  const text = globalThis.localStorage.getItem('pengyu.v1');
  if (!text) return { seed, skipped: 'nothing saved' };
  const good = JSON.parse(text);
  let bad; let how; let kept; let fishSafe = false;   // kept: the logged days that must survive
  const way = R.int(0, 3);
  if (way === 0) {
    const cut = R.int(1, text.length - 1);
    bad = text.slice(0, cut); how = `cut at ${cut}/${text.length}`;
    // A day's entry is readable when the whole of it ("2026-10-27":{...}) lies before the cut.
    fishSafe = cut > text.indexOf('"weekBonusPaid"') && text.indexOf('"weekBonusPaid"') > 0;
    // Searched from the log itself: a plan keyed by the same Monday comes earlier in the text.
    const logAt = text.indexOf('"log":');
    kept = Object.keys(good.log).filter((d) => { const at = text.indexOf(`"${d}":{`, logAt); const end = text.indexOf('}', at); return logAt >= 0 && at >= 0 && end >= 0 && end < cut; });
  } else {
    const copy = JSON.parse(text);
    const paths = [];
    const walk = (o, p) => { for (const k of Object.keys(o)) { paths.push([...p, k]); if (o[k] && typeof o[k] === 'object' && p.length < 3) walk(o[k], [...p, k]); } };
    walk(copy, []);
    const path = R.pick(way === 3 && Object.keys(copy.log).length ? Object.keys(copy.log).map((d) => ['log', d]) : paths);
    const parent = path.slice(0, -1).reduce((o, k) => o[k], copy);
    const last = path[path.length - 1];
    if (way === 2 && !Array.isArray(parent)) { delete parent[last]; how = `deleted ${path.join('.')}`; }
    else { parent[last] = R.pick(BAD); how = `${path.join('.')} = ${JSON.stringify(parent[last])}`; }
    bad = JSON.stringify(copy);
    // Every logged day whose entry was not the thing broken (and whose log was not replaced whole) stays.
    const brokeLog = path[0] === 'log' && path.length === 1;
    const brokeDay = path[0] === 'log' && path.length >= 2 ? path[1] : null;
    fishSafe = !['fish', 'log', 'plans', 'weekBonusPaid', 'owned'].includes(path[0]);
    kept = brokeLog || path.length === 0 ? [] : Object.keys(good.log).filter((d) => d !== brokeDay);
  }
  globalThis.localStorage = memoryStorage(null);
  globalThis.localStorage.setItem('pengyu.v1', bad);
  const where = `damaged seed ${seed}: ${how}`;
  let S;
  try {
    S = await importer();
    S.setClock(() => new Date(`${played.last}T12:00`));
    // The reads Today, the shop and History make, then a tap of each kind.
    const monday = S.thisWeek();
    S.route(monday); S.look(); S.logPreview(); S.streakInfo(); S.nextGoal(); S.reach(); S.weekGoal(); S.nextStop();
    S.planReview(); S.firstFullWeek(); S.shownWeek(); S.comebackStamps(); S.nextExtra(); S.lastBackupAt();
    for (const m of Object.keys(S.state.plans)) S.route(m);
    S.exportData();
  } catch (e) { throw new Error(`${where}: threw ${e.message}`); }
  const st = S.state;
  assert.ok(Number.isSafeInteger(st.fish.balance) && st.fish.balance >= 0, `${where}: balance ${JSON.stringify(st.fish.balance)}`);
  assert.ok(Number.isSafeInteger(st.fish.lifetime) && st.fish.lifetime >= st.fish.balance, `${where}: lifetime ${JSON.stringify(st.fish.lifetime)}`);
  for (const d of kept) assert.ok(st.log[d], `${where}: lost the workout logged on ${d}`);
  // Damage never makes Fish; and Fish nobody damaged are kept exactly.
  assert.ok(st.fish.lifetime <= good.fish.lifetime, `${where}: damage made Fish (${st.fish.lifetime} > ${good.fish.lifetime})`);
  if (fishSafe) assert.deepEqual(st.fish, good.fish, `${where}: Fish changed`);
  try { S.logWorkout(); S.buy('scarf'); S.toggleWear('scarf'); } catch (e) { throw new Error(`${where}: a tap threw ${e.message}`); }
  assert.ok(Number.isSafeInteger(S.state.fish.balance) && S.state.fish.balance >= 0, `${where}: balance after a tap ${JSON.stringify(S.state.fish.balance)}`);
  // And what was written after those taps still holds every kept workout: open the app again.
  const again = await importer();
  for (const d of kept) assert.ok(again.state.log[d], `${where}: the workout logged on ${d} was lost once the app saved`);
  return { seed, how, kept: kept.length, logged: Object.keys(good.log).length };
}


// ---------- From the command line: many games, in batches of fresh processes ----------
if (process.argv[1] && process.argv[1].endsWith('model.mjs')) {
  const runs = Number(process.argv[2] || 1000); const first = Number(process.argv[3] || 1);
  let copy = 0;
  const importer = () => import(new URL(`../js/pengyu/state.js?fuzz=${++copy}`, import.meta.url));
  let ok = 0; const fails = []; const totals = { logs: 0, plans: 0, owned: 0, steps: 0 };
  // Damaged saves: a game that saved nothing has nothing to damage, so it is counted apart, never as a pass.
  const damage = { skipped: 0, withLog: 0, keptChecked: 0 };
  const t0 = Date.now();
  for (let s = first; s < first + runs; s++) {
    try {
      if (process.argv[4] === 'damaged') {
        const r = await damaged(s, { importer });
        if (r.skipped) { damage.skipped++; continue; }
        ok++; if (r.logged) damage.withLog++; damage.keptChecked += r.kept; continue;
      }
      const r = await game(s, { importer, steps: 30 + (s % 91) }); ok++; totals.logs += r.logs; totals.plans += r.plans; totals.owned += r.owned; totals.steps += r.steps;
    }
    catch (e) { fails.push({ seed: s, error: String(e.message).slice(0, 600) }); if (fails.length >= (Number(process.env.MAXFAIL) || 5)) break; }
  }
  console.log(JSON.stringify({ first, runs, ok, failed: fails.length, ...(process.argv[4] === 'damaged' ? damage : totals), ms: Date.now() - t0, fails }, null, 1));
  process.exitCode = fails.length ? 1 : 0;
}
