// The app cannot lie: every rule the game promises, written as a claim that a counterexample would break,
// and checked exhaustively where the space is small enough (every balance, every purchase order, every
// day for thirteen years in six time zones, every week pattern over a month boundary). Random play and
// damaged saves are in fuzz.test.mjs; past bugs are pinned in regressions.test.mjs.
// Run with: node --test "site/tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freshApp, reload, plan, logOn, at } from './helpers.mjs';
import { model, plus, weekday, mondayOf, RULES } from './model.mjs';

const SITE = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, SITE), 'utf8');
const save = (fish, owned = {}) => JSON.stringify({ v: 1, plans: {}, log: {}, fish: { balance: fish, lifetime: fish + Object.keys(owned).length * 500 }, owned });
const PRICES = Object.fromEntries([...RULES.gear, ...RULES.train]);

test('I-01 Fish never go negative and a purchase needs the full price: every unlock at every balance from 0 to 300', async () => {
  // All seven unlocks (each gear piece with the pieces before it already owned), at every balance: 2,107 cases.
  const S = await freshApp('2026-10-26T08:00');
  const before = (i) => Object.fromEntries(RULES.gear.slice(0, i).map(([g, p]) => [g, { at: '2026-10-01T00:00:00.000Z', price: p }]));
  const items = [...RULES.gear.map(([id, price], i) => [id, price, before(i)]), ...RULES.train.map(([id, price]) => [id, price, {}])];
  let cases = 0;
  for (let b = 0; b <= 300; b++) {
    for (const [id, price, owned] of items) {
      assert.ok(S.importData(save(b, owned)).ok);
      assert.equal(S.state.fish.balance, b);
      const got = Boolean(S.buy(id));
      assert.equal(got, b >= price, `${id} at ${b}`);
      assert.equal(S.state.fish.balance, got ? b - price : b, `${id} at ${b}: balance`);
      assert.equal(Boolean(S.state.owned[id]), got, `${id} at ${b}: owned`);
      assert.ok(S.state.fish.balance >= 0);
      cases += 1;
    }
  }
  assert.equal(cases, 2107);
});

test('I-02 gear only in its order and every price exact: all 5,040 orders of tapping the seven unlocks', async () => {
  const S = await freshApp('2026-10-26T08:00');
  const ids = Object.keys(PRICES);
  const perms = (list) => (list.length <= 1 ? [list] : list.flatMap((x, i) => perms([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [x, ...p])));
  const gear = RULES.gear.map(([g]) => g);
  let n = 0;
  for (const order of perms(ids)) {
    S.importData(save(2000));   // 2,000 Fish: enough for all seven (780), so only the order decides
    for (const id of [...order, ...order]) {   // and every one tapped again
      const g = gear.indexOf(id);
      const ready = g <= 0 || Boolean(S.state.owned[gear[g - 1]]);
      const had = Boolean(S.state.owned[id]);
      assert.equal(Boolean(S.buy(id)), !had && ready, `${order.join(' ')}: tapping ${id}`);
    }
    const bought = Object.keys(S.state.owned);
    const boughtGear = bought.filter((id) => gear.includes(id));
    assert.deepEqual(boughtGear, gear.slice(0, boughtGear.length), `gear bought out of order: ${order.join(' ')}`);
    for (const [id, o] of Object.entries(S.state.owned)) assert.equal(o.price, PRICES[id]);
    assert.equal(S.state.fish.balance, 2000 - bought.reduce((s, id) => s + PRICES[id], 0));
    n++;
  }
  assert.equal(n, 5040);
});

test('I-03 no Fish twice for one workout: a second tap, a reload and tap, and moving or re-planning a logged day all pay nothing', async () => {
  const S = await freshApp('2026-10-26T07:00');
  plan(S, ['2026-10-26', '2026-10-27', '2026-10-29']);
  assert.equal(logOn(S, '2026-10-26').fish, 10);
  assert.equal(S.logWorkout(), null, 'a double tap');
  const R = await reload(S, '2026-10-26T21:00');
  assert.equal(R.logWorkout(), null, 'after a reload');
  assert.equal(R.moveStation('2026-10-26', '2026-10-28'), null, 'a logged station never moves');
  assert.equal(R.createPlan({ target: 2, days: ['2026-10-27', '2026-10-28'], time: '07:00', window: 'before class', place: 'at home' }), null, 'the week cannot be planned again');
  at(R, '2026-10-27T08:00');
  assert.ok(R.moveStation('2026-10-27', '2026-10-28'));
  assert.equal(R.state.fish.balance, 10, 'moving pays nothing');
  assert.equal(logOn(R, '2026-10-28').fish, 10, 'the moved station pays once, on its new day');
  assert.equal(R.logWorkout(), null);
  assert.equal(R.state.fish.balance, 20);
});

test('I-04 weeks run Monday to Sunday on every day from Dec 2019 to Dec 2032 (leap days, month and year ends) in six time zones', async () => {
  const zone = process.env.TZ;
  try {
    for (const tz of ['America/Los_Angeles', 'America/St_Johns', 'Europe/London', 'Asia/Kolkata', 'Pacific/Auckland', 'Pacific/Kiritimati']) {
      process.env.TZ = tz;
      const S = await freshApp('2026-10-26T08:00');
      let leap = 0;
      for (let d = '2019-12-01'; d <= '2032-12-31'; d = plus(d, 1)) {
        const ws = S.weekStart(d);
        assert.equal(ws, mondayOf(d), `${tz} ${d}`);
        assert.equal(weekday(ws), 0);
        assert.equal(S.addDays(d, 1), plus(d, 1), `${tz} ${d} + 1`);
        assert.equal(S.addDays(d, -1), plus(d, -1));
        assert.equal(S.dayKey(S.parseKey(d)), d);
        assert.deepEqual(S.weekDays(ws), Array.from({ length: 7 }, (_, i) => plus(ws, i)));
        if (d.endsWith('-02-29')) leap++;
      }
      assert.equal(leap, 4, 'Feb 29 in 2020, 2024, 2028 and 2032');
    }
  } finally { process.env.TZ = zone; }
});

test('I-05 the comeback starts exactly at midnight after an unlogged planned day, pays +15 once, and crosses weeks and years', async () => {
  const S = await freshApp('2026-12-28T07:00');
  plan(S, ['2026-12-31', '2027-01-03']);   // Thursday Dec 31 and Sunday Jan 3, one week across the new year
  at(S, '2026-12-31T23:59');
  assert.equal(S.comebackDue(), '', 'not yet: the day is still open');
  at(S, '2027-01-01T00:00');
  assert.equal(S.comebackDue(), '2026-12-31', 'from midnight');
  const r = S.logWorkout();   // Friday Jan 1: moves Sunday's station here
  assert.deepEqual([r.kind, r.fish, r.comeback, r.movedFrom], ['planned', 10, 15, '2027-01-03']);
  at(S, '2027-01-02T09:00');
  assert.equal(S.comebackDue(), '', 'used up');
  // next week: a planned Monday missed, an extra ride never uses the comeback, the next planned one does
  at(S, '2027-01-04T07:00');
  plan(S, ['2027-01-04', '2027-01-06']);
  at(S, '2027-01-05T08:00');
  assert.equal(S.comebackDue(), '2027-01-04');
  assert.equal(logOn(S, '2027-01-06').comeback, 15);
  assert.equal(logOn(S, '2027-01-07').comeback, 0, 'no station left: an extra, no comeback');
});

test('I-06 one free cover per calendar month and never two: every hit / missed / unplanned pattern of seven weeks across two month ends', async () => {
  const S = await freshApp('2026-09-28T07:00');
  const mondays = Array.from({ length: 7 }, (_, i) => plus('2026-09-28', 7 * i));   // Sep 28 ... Nov 9
  const end = plus(mondays[6], 7);
  let patterns = 0; let covers = 0;
  for (let code = 0; code < 3 ** 7; code++) {
    S.reset();
    const M = model();
    let c = code;
    for (const monday of mondays) {
      const kind = c % 3; c = Math.floor(c / 3);   // 0 hit, 1 planned and missed, 2 no plan
      if (kind === 2) continue;
      const days = [monday, plus(monday, 2)];
      at(S, `${monday}T07:00`); assert.ok(plan(S, days)); M.create(monday, monday, 2, days);
      if (kind === 0) for (const d of days) { logOn(S, d); M.logOn(d); }
    }
    at(S, `${end}T07:00`);
    const got = S.streakInfo(); const want = M.streak(end);
    assert.equal(got.streak, want.streak, `pattern ${code}`);
    assert.deepEqual(got.covered, want.covered, `pattern ${code}`);
    const months = got.covered.map((m) => m.slice(0, 7));
    assert.equal(new Set(months).size, months.length, `two covers in one month, pattern ${code}`);
    for (const m of got.covered) assert.ok(!(S.state.plans[m] && S.state.plans[m].days.every((d) => S.state.log[d])), 'only an unhit week is covered');
    covers += got.covered.length; patterns++;
  }
  assert.equal(patterns, 2187);
  assert.ok(covers > 300, 'covers were exercised');
});

test('I-07 workouts beyond the plan earn 0 Fish, even with a comeback due and on every remaining day of the week', async () => {
  const S = await freshApp('2026-10-26T07:00');
  plan(S, ['2026-10-26', '2026-10-27']);
  logOn(S, '2026-10-26'); logOn(S, '2026-10-27');
  const after = S.state.fish.balance;
  for (const d of ['2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01']) {
    const r = logOn(S, d);
    assert.deepEqual([r.kind, r.fish, r.bonus, r.comeback], ['extra', 0, 0, 0], d);
  }
  assert.equal(S.state.fish.balance, after);
});

test('I-08 TRAIN_SHAPE and the stylesheet agree on the picture\'s shape and the nose position, with and without the extra car', async () => {
  const { TRAIN_SHAPE } = await import('../js/pengyu/art.js');
  const css = read('pengu.css');
  const plain = /\.py-route-wrap \{[^}]*--tw: calc\(var\(--th\) \* ([\d.]+)\); --front: calc\(var\(--tw\) \* ([\d.]+)\)/.exec(css);
  const car = /\.py-route-wrap\.has-car2 \{ --tw: calc\(var\(--th\) \* ([\d.]+)\); --front: calc\(var\(--tw\) \* ([\d.]+)\)/.exec(css);
  assert.ok(plain && car);
  for (const [shape, m] of [[TRAIN_SHAPE.plain, plain], [TRAIN_SHAPE.car, car]]) {
    assert.ok(Math.abs(Number(m[1]) - shape.ratio) < 0.0001, `ratio ${m[1]} vs ${shape.ratio}`);
    assert.ok(Math.abs(Number(m[2]) - shape.front) < 0.0001, `front ${m[2]} vs ${shape.front}`);
  }
});

test('I-09 the nose stops exactly on the last filled station: the train sits at --at along the span and the station at the nose plus the same --at', async () => {
  const css = read('pengu.css');
  const train = /\.py-train \{[^}]*left: calc\(var\(--x0\) \+ var\(--at, 0\) \* var\(--span\)\);[^}]*width: var\(--tw\)/.test(css);
  const stop = /\.py-station, \.py-depot \{[^}]*left: calc\(var\(--x0\) \+ var\(--front\) \+ var\(--at, 0\) \* var\(--span\)\); transform: translateX\(-50%\)/.test(css);
  assert.ok(train, 'the train\'s left edge: x0 + at x span');
  assert.ok(stop, 'a station\'s centre: x0 + front + at x span, so nose = left edge + front lands on it');
  const route = read('js/pengyu/route.js');
  // Both places that place the train (where it is drawn, and where a roll after a log ends) use the same share.
  const ats = [...route.matchAll(/const at = ([^;]+);/g)].map((m) => m[1]);
  assert.equal(ats.length, 2, 'the drawn train and the roll-in');
  for (const a of ats) assert.equal(a, 'r ? r.trainAt / r.stations.length : 0', 'the train\'s --at is the last filled station\'s share of the week');
  const S = await freshApp('2026-10-26T07:00');
  plan(S, ['2026-10-26', '2026-10-28', '2026-10-30', '2026-11-01']);
  const seen = [S.route().trainAt];
  for (const d of ['2026-10-26', '2026-10-28', '2026-10-30', '2026-11-01']) { logOn(S, d); seen.push(S.route().trainAt); }
  assert.deepEqual(seen, [0, 1, 2, 3, 4], 'depot, then each station in turn, ending on the last');
});

test('I-10 save and load are lossless: a week of every kind of change survives a reload byte for byte', async () => {
  const S = await freshApp('2026-10-26T07:00', { v: 1, plans: {}, log: {}, fish: { balance: 500, lifetime: 500 } });
  plan(S, ['2026-10-26', '2026-10-28', '2026-10-30']);
  logOn(S, '2026-10-26'); S.buy('scarf'); S.buy('paint'); S.setPaint('coral'); S.toggleWear('scarf');
  at(S, '2026-10-27T09:00'); S.moveStation('2026-10-28', '2026-10-29'); S.markBackupSaved();
  logOn(S, '2026-10-29'); logOn(S, '2026-10-30'); logOn(S, '2026-10-31');
  const text = globalThis.localStorage.getItem('pengyu.v1');
  const R = await reload(S, '2026-11-01T09:00');
  assert.equal(JSON.stringify(R.state), text);
});

// User copy: every string literal in the app's scripts and every text node of its pages. "missed" may
// name a station's internal state (route() returns status 'missed'), but it is never shown.
function literals(src) {
  const out = []; let i = 0;
  while (i < src.length) {
    const c = src[i]; const n = src[i + 1];
    if (c === '/' && n === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && n === '*') { i = src.indexOf('*/', i) + 2; continue; }
    if (c === '\'' || c === '"' || c === '`') {
      let j = i + 1; let s = '';
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') { s += src[j + 1]; j += 2; } else s += src[j++]; }
      out.push(s); i = j + 1; continue;
    }
    i++;
  }
  return out;
}
test('I-11 "missed" never appears in anything a player reads: no string in the scripts but the internal status name, and no page text', async () => {
  const { readdirSync } = await import('node:fs');
  const files = readdirSync(new URL('js/pengyu/', SITE)).map((f) => `js/pengyu/${f}`).concat(readdirSync(new URL('js/', SITE)).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`));
  assert.ok(['js/main.js', 'js/boot.js', 'js/fx.js', 'js/pengyu/route.js'].every((f) => files.includes(f)), files.join(' '));
  const found = [];
  for (const f of files) for (const s of literals(read(f))) if (/miss/i.test(s) && s !== 'missed') found.push(`${f}: ${JSON.stringify(s)}`);
  assert.deepEqual(found, [], 'only the bare status name');
  const pages = readdirSync(SITE).filter((f) => /\.(html|webmanifest)$/.test(f));
  assert.ok(['clearhealth-pengu.html', 'privacy.html', '404.html', 'manifest.webmanifest'].every((p) => pages.includes(p)), pages.join(' '));
  for (const page of pages) {
    const text = read(page).replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
    assert.doesNotMatch(text, /missed/i, page);
  }
  // and where the status is shown, it reads "not logged"
  const route = read('js/pengyu/route.js');
  assert.match(route, /missed: 'not logged'/);
  assert.match(route, /missed: 'Not logged'/);
});

test('I-12 the comeback and full-week amounts the screens promise are the ones paid (10, +25, +15; 45, 55 and 65 for 2, 3 and 4)', async () => {
  for (const [n, total] of [[2, 45], [3, 55], [4, 65]]) {
    const S = await freshApp('2026-10-26T07:00');
    const days = ['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29'].slice(0, n);
    plan(S, days);
    let paid = 0; for (const d of days) { const r = logOn(S, d); paid += r.fish + r.bonus + r.comeback; }
    assert.equal(paid, total);
    assert.equal(S.state.fish.balance, total);
    assert.equal(S.firstGoal().earns, 45);
  }
});

// ---------- Contrast ----------
// Every text colour the stylesheet sets, on every surface it sits on, computed from the tokens in
// pengu.css (WCAG relative luminance). Glass is composited over what shows through it: the stage and the
// tab bar over every stop of Today's sky. The pixel-level check of every rendered text run at five sizes
// is the visual harness's (Phase A report); this pins the arithmetic so a token change cannot slip by.
const css = read('pengu.css');
const token = (name) => {
  const m = new RegExp(`--${name}: ([^;]+);`).exec(css);
  assert.ok(m, `--${name}`);
  const v = m[1].trim();
  if (v.startsWith('var(')) return token(/var\(--([\w-]+)\)/.exec(v)[1]);
  return v;
};
const rgb = (v) => {
  if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)).concat(1);
  const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(v);
  return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
};
const over = (top, under) => { const [r, g, b, a] = rgb(top); const u = Array.isArray(under) ? under : rgb(under); return [0, 1, 2].map((i) => a * [r, g, b][i] + (1 - a) * u[i]).concat(1); };
const lum = (c) => { const [r, g, b] = (Array.isArray(c) ? c : rgb(c)).slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (fg, bg) => { const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };
const SKY = [token('sky'), token('sky-2'), '#C4E4EF'];   // .py-sky: the gradient's three stops

test('I-13 every text colour on every surface it sits on is 4.5:1 or better, including glass over each stop of the sky', () => {
  const pairs = [];
  const add = (where, fg, bg) => pairs.push({ where, ratio: contrast(Array.isArray(fg) ? fg : rgb(fg), Array.isArray(bg) ? bg : rgb(bg)) });
  for (const [surface, bg] of [['paper', token('paper')], ['card', token('card')], ['soft panel', token('paper-2')], ['solid glass', token('glass-solid')]]) {
    add(`ink on ${surface}`, token('ink'), bg);
    add(`secondary ink on ${surface}`, token('ink-2'), bg);
    add(`coral text on ${surface}`, token('coral-ink'), bg);
  }
  add('ink label on coral (every coral button)', token('ink'), token('coral'));
  add('ink on the sun sticker', token('ink'), token('sun'));
  add('ink on a picked chip', token('ink'), token('coral-tint'));
  add('secondary ink on a picked chip', token('ink-2'), token('coral-tint'));
  add('white on the last Reset step', '#FFFFFF', token('danger'));
  add('white on ink (skip link, Today badge, Preview badge)', '#FFFFFF', token('ink'));
  add('ink on a toast over the sky', token('ink'), over('rgba(255, 255, 255, 0.92)', token('sky')));
  add('secondary ink on a toast over the sky', token('ink-2'), over('rgba(255, 255, 255, 0.92)', token('sky')));
  for (const sky of SKY) {
    add(`the greeting on the sky (${sky})`, token('ink'), sky);
    for (const [glass, name] of [[token('glass'), 'stage glass'], [token('glass-chrome'), 'tab bar and pill glass']]) {
      const bg = over(glass, sky);
      add(`ink on ${name} over ${sky}`, token('ink'), bg);
      add(`secondary ink on ${name} over ${sky}`, token('ink-2'), bg);
      add(`coral text on ${name} over ${sky}`, token('coral-ink'), bg);
    }
  }
  add('tab bar glass over paper: inactive tab', token('ink-2'), over(token('glass-chrome'), token('paper')));
  const low = pairs.filter((p) => p.ratio < 4.5);
  assert.deepEqual(low.map((p) => `${p.where}: ${p.ratio.toFixed(2)}`), []);
  assert.ok(pairs.length >= 40, `${pairs.length} pairs checked`);
  const stage = Math.min(...SKY.map((s) => contrast(rgb(token('coral-ink')), over(token('glass'), s))));
  assert.ok(stage >= 4.5, `coral text on the stage over the bluest sky: ${stage.toFixed(2)}`);
});

// ---------- Accepted exemptions (Bach, Dec 11 2026, for launch) ----------
// The three places where text is under 4.5:1 on purpose. Each is pinned to the condition that makes it
// acceptable, so changing that condition fails here instead of slipping through.

test('I-13a exemption: the splash wordmark is a large logotype shown for under a second (3.47:1, WCAG-exempt as a logo)', async () => {
  // Accepted: white PENGYU on the splash orange is 3.47:1. It is a logotype (WCAG 1.4.3 exempts logos), at
  // least 54px (3.4rem), the splash's only text, shown on the first visit of a session for 300 ms with
  // reduced motion and 900 ms without, and a tap or key dismisses it at once.
  const ratio = contrast(rgb('#FFFFFF'), rgb(token('splash')));
  assert.ok(ratio >= 3.4 && ratio < 4.5, `white on --splash: ${ratio.toFixed(2)} (the accepted 3.47:1)`);
  assert.match(css, /\.py-wordmark \{ font-size: clamp\(3\.4rem, 17vw, 5\.4rem\); font-weight: 900;[^}]*color: #FFFFFF;/, 'the wordmark stays a large, black-weight logotype');
  const page = read('clearhealth-pengu.html');
  assert.match(page, /<div class="py-splash js-only" id="py-splash" aria-hidden="true"><p class="py-wordmark">PENGYU<\/p><\/div>/, 'the wordmark is the splash\'s only text');
  const app = read('js/pengyu/app.js');
  assert.match(app, /setTimeout\(leave, reducedMotion\(\) \? 300 : 900\);/, 'and it leaves within a second');
  assert.match(app, /el\.addEventListener\('pointerdown', leave\);/, 'or at once on a tap');
});
test('I-13b exemption: disabled controls fade to 40-45% (about 2:1), WCAG-exempt as inactive components', () => {
  // Accepted: a disabled button or chip cannot be used, and WCAG 1.4.3 exempts inactive components. Today:
  // the day chips until a number is picked, Next before a choice, Share while the image is made, and the
  // postcard's link chip before the live address (with a note under it saying why). Measured 1.9-2.4:1.
  // Pinned: only real disabled states fade, and they fade no further than today.
  assert.match(css, /\.btn:disabled, \.btn\[aria-disabled="true"\] \{ opacity: 0\.45;/);
  assert.match(css, /\.chip:disabled \{ opacity: 0\.4;/);
  const faded = (fg, bg, op) => contrast(over(`rgba(${rgb(fg).slice(0, 3).join(', ')}, ${op})`, rgb(bg)), rgb(bg));
  const next = faded(token('ink'), token('coral'), 0.45);
  assert.ok(next >= 2 && next < 4.5, `a disabled coral button's label: ${next.toFixed(2)} (the accepted 2.08:1)`);
  const opacities = [...css.matchAll(/([^{}]+)\{[^}]*opacity: 0\.4\d?;/g)].map((m) => m[1].trim()).filter((s) => !/^@|keyframes|\d+%|from|to$/.test(s));
  for (const selector of opacities) assert.match(selector, /disabled/, `only disabled controls fade like this: ${selector}`);
});
test('I-13c the inactive tab labels stay 4.5:1 over the darkest colours the bar can float over', { todo: 'watch item, not seen in the app: over solid navy or ink right under a label it would be 4.14:1, but every tab scrolled top to bottom at five sizes (228 positions, Phase A sweep) never goes below 5.46:1, because nothing that dark scrolls under the bar today; recheck when Phase C puts the sky on every tab' }, () => {
  const worst = Math.min(...[token('navy-3'), token('ink'), token('navy-2')].map((dark) => contrast(rgb(token('ink-2')), over(token('glass-chrome'), dark))));
  assert.ok(worst >= 4.5, `inactive tab over the darkest app colour: ${worst.toFixed(2)}`);
});
test('I-13d a link keeps 4.5:1 when hovered or pressed, on every surface links sit on, the yellow sheets included', () => {
  // Fixed Dec 11 2026: hover and press used to turn links coral, 3.63:1 on the reward sheet and today's week
  // row and 4.15:1 on the other week rows. Now they keep the link's colour and thicken the underline.
  // The colour a hovered or pressed link has inside a surface: the surface's own rule for that state if the
  // stylesheet has one, else .link's rule for it, else (no colour for the state) the link's own.
  const colour = (selector) => new RegExp(`${selector}[^{}]*\\{(?:[^}]*;)?\\s*color: var\\(--([\\w-]+)\\)`).exec(css);
  const stateIn = (scope, state) => (colour(`\\.${scope}[^{}]*:${state}`) || colour(`(?:^|\\n)\\.link:${state}`) || colour('(?:^|\\n)\\.link '))[1];
  const surfaces = [
    ['the reward sheet', 'py-reward', rgb(token('sun'))],
    ['the reward\'s goal card', 'py-reward', over('rgba(255, 255, 255, 0.6)', token('sun'))],
    ['today\'s row in the week sheet', 'py-session', rgb(token('sun'))],
    ['the other rows in the week sheet', 'py-session', rgb(token('sun-2'))],
    ['the week sheet itself', 'py-weeksheet', rgb(token('paper'))],
    ['a card', 'card', rgb(token('card'))],
    ['a soft panel', 'py-panel', rgb(token('paper-2'))],
    ['solid glass', 'glass', rgb(token('glass-solid'))],
  ];
  const cases = surfaces.flatMap(([where, scope, bg]) => ['hover', 'active'].map((state) => [`${state} on ${where}`, contrast(rgb(token(stateIn(scope, state))), bg)]));
  const low = cases.filter(([, r]) => r < 4.5);
  assert.deepEqual(low.map(([where, r]) => `${where}: ${r.toFixed(2)}`), []);
  assert.doesNotMatch(css, /\.link:(?:hover|active)[^{}]*\{[^}]*coral/, 'no coral for a hovered or pressed link');
  assert.match(css, /\.link:hover \{ text-decoration-thickness: 3px; \}/, 'hover still shows: the underline thickens');
});
test('I-13e exemption: the footer line in the tab bar\'s shadow is a passing scroll position; in view it is 6.3:1', () => {
  // Accepted: before scrolling at 320x640, the footer's top edge peeks out under the floating tab bar,
  // inside its shadow, measured at 4.32:1. That only happens while the line is half hidden; scrolled into
  // view (where it can be read) it measured 6.31:1. Pinned: the footer stays secondary ink, 4.5:1 or better
  // on the paper it sits on.
  assert.match(css, /\.py-foot \{[^}]*color: var\(--ink-2\);/);
  const inView = contrast(rgb(token('ink-2')), rgb(token('paper')));
  assert.ok(inView >= 4.5, `the footer in view: ${inView.toFixed(2)}`);
});
