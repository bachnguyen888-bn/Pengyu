// The train, as rules (Dec 8, 2026: Bach's pick, variant C's shape with variant B's face, on both trains).
// The Today hero's engine and the big train (shop, reward goal, postcard, the Pengu tab's scene) are the
// same character: a bathtub cab, a fat round boiler wearing a face (Pengu's dot eyes, blush and a small
// smile, drawn in the paint's own ink so it reads on every paint), a short stack under a dome cap, and big
// wheels with Pengu-pink hubs. What the route and the cab depend on stays exactly where it was: each
// picture's size, the cowcatcher's tip (the progress marker), the wheels on the rail, the hero's cab top
// (Pengu's shirt tucks in under "Lover"), and TRAIN_SHAPE with its copy in pengu.css.
// Run with: node --test "site/tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SITE = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, SITE), 'utf8');

// Enough of a DOM for the figure builders: they only set attributes and markup here.
globalThis.document = {
  createElementNS: () => ({
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    set innerHTML(v) { this.html = v; },
    get innerHTML() { return this.html; },
    querySelector: () => null,
    classList: { add() {}, toggle() {} },
  }),
};
const A = await import('../js/pengyu/art.js');
const PLAIN = { hat: null, scarf: false, backpack: false, outfit: false, decal: null, paint: 'navy', headlamp: false, car: false };
const PAINTS = Object.keys(A.PAINT_COLORS);
const PINK = '#F7BFDF';
const INK = '#2B2628';

// Every wheel in some markup: its rim circle (the first circle of each py-wheel group) and its hub (the last).
function wheels(html) {
  return [...html.matchAll(/<g class="py-wheel">([\s\S]*?)<\/g>\s*<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)" fill="([^"]+)"\/>\s*<\/g>/g)].map((m) => {
    const rim = /<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)"/.exec(m[1]);
    return { cx: +rim[1], cy: +rim[2], r: +rim[3], hub: m[5], hubAt: [+m[2], +m[3]] };
  });
}
const rod = (html) => /class="py-rod" d="M([\d.]+) ([\d.]+)(?:L([\d.]+) ([\d.]+)|H([\d.]+))"/.exec(html);
const hero = (look, opts) => A.heroFigure({ ...PLAIN, ...look }, opts);
const big = (look, opts) => A.trainFigure({ ...PLAIN, ...look }, opts);

test('the pictures keep their sizes: TRAIN_SHAPE, its copy in pengu.css, and the extra car widths', () => {
  assert.deepEqual(A.TRAIN_SHAPE, { plain: { ratio: 220 / 190, front: 216.5 / 220 }, car: { ratio: 252 / 190, front: 248.5 / 252 } });
  const css = read('pengu.css');
  assert.match(css, /--tw: calc\(var\(--th\) \* 1\.1579\); --front: calc\(var\(--tw\) \* 0\.9841\);/);
  assert.match(css, /\.py-route-wrap\.has-car2 \{ --tw: calc\(var\(--th\) \* 1\.3263\); --front: calc\(var\(--tw\) \* 0\.9861\); \}/);
  assert.equal(hero({}).attrs.viewBox, '0 44 220 190');
  assert.equal(hero({ car: true }).attrs.viewBox, '-32 44 252 190', 'the hero with its car: 252 wide');
  assert.equal(big({}).attrs.viewBox, '0 -8 300 168');
  assert.equal(big({ car: true }).attrs.viewBox, '-112 -8 412 168', 'the big train with its car: 412 wide');
});

test('the progress marker and the rail: the cowcatcher tip is where it was, and every wheel is a true circle standing on the rail', () => {
  for (const car of [false, true]) {
    const h = hero({ car }).html;
    assert.match(h, /L216\.5 230\.6H199Z/, 'the hero cowcatcher tip at x 216.5');
    const hw = wheels(h);
    assert.equal(hw.length, car ? 6 : 4);
    for (const w of hw) assert.equal(w.cy + w.r, 232, `hero wheel at ${w.cx} stands on y 232`);
    const b = big({ car }).html;
    assert.match(b, /L288\.4 140H250\.4Z/, 'the big train cowcatcher tip at x 288.4');
    const bw = wheels(b);
    assert.equal(bw.length, car ? 7 : 5);
    for (const w of bw.filter((x) => x.cx > 0)) assert.equal(w.cy + w.r, 143, `big-train wheel at ${w.cx} stands on y 143`);
  }
  // The tip is where it is drawn: no transform on the cowcatcher or on any group around it moves it away
  // from the x the route's numbers expect, and the picture's viewBox puts that x at TRAIN_SHAPE's front.
  const asDrawn = (html, tip, label) => {
    const at = html.search(tip);
    const el = html.slice(html.lastIndexOf('<path', at), html.indexOf('>', at) + 1);
    assert.doesNotMatch(el, /transform=/, `${label}: the cowcatcher itself is not moved`);
    const open = [];
    for (const m of html.slice(0, at).matchAll(/<g\b[^>]*>|<\/g>/g)) { if (m[0] === '</g>') open.pop(); else open.push(m[0]); }
    for (const g of open) assert.doesNotMatch(g, /transform=/, `${label}: no group around the cowcatcher moves it (${g})`);
  };
  for (const car of [false, true]) {
    const fig = hero({ car });
    const h = fig.html;
    asDrawn(h, /L216\.5 230\.6H199Z/, `hero${car ? ' with car' : ''}`);
    const [x, , w] = fig.attrs.viewBox.split(' ').map(Number);
    const shape = car ? A.TRAIN_SHAPE.car : A.TRAIN_SHAPE.plain;
    assert.ok(Math.abs((216.5 - x) / w - shape.front) < 1e-9, `hero${car ? ' with car' : ''}: the tip sits at TRAIN_SHAPE's front`);
    asDrawn(big({ car }).html, /L288\.4 140H250\.4Z/, `big train${car ? ' with car' : ''}`);
  }
  // Wheels spin (motion.js turns .py-spokes), so each is drawn as a circle, never an ellipse or a path.
  assert.doesNotMatch(A.heroFigure(PLAIN).html.match(/<g class="py-wheel">[\s\S]*?<\/g>\s*<circle[^>]*>\s*<\/g>/g).join(''), /<ellipse|<path d="M[^"]*[QC]/);
});

test('each coupling rod runs exactly from the first driving wheel centre to the last', () => {
  const h = rod(hero({}).html);
  assert.deepEqual([+h[1], +h[2], +h[5], +h[2]], [38, 219.5, 140, 219.5]);
  const hd = wheels(hero({}).html).filter((w) => w.r > 10);
  assert.deepEqual(hd.map((w) => [w.cx, w.cy]), [[38, 219.5], [90, 219.5], [140, 219.5]], 'the hero drivers');
  const b = rod(big({}).html);
  assert.deepEqual([+b[1], +b[2], +b[3], +b[4]], [114, 122, 206, 122]);
  const bd = wheels(big({}).html).filter((w) => w.r > 18);
  assert.deepEqual(bd.map((w) => [w.cx, w.cy]), [[114, 122], [160, 122], [206, 122]], 'the big-train drivers');
});

test('the hero cab top stays at y 186, so Pengu sits in the cab exactly as before', () => {
  const src = read('js/pengyu/art.js');
  const body = src.slice(src.indexOf('function heroTrain('), src.indexOf('// Width ÷ height'));
  assert.match(body, /softRect\(2, 186, 180, 10, 5,/, 'the coral cab rail, its top edge at y 186');
  for (const [, y] of body.matchAll(/softRect\([\d.]+, ([\d.]+),/g)) if (Number(y) < 186) assert.ok(Number(y) <= 174, 'only the stack rises above the cab rail');
  assert.match(src, /svgEl\(look\.car \? '-32 44 252 190' : '0 44 220 190', 'py-art py-hero-art'\);\r?\n\s+svg\.innerHTML = `\$\{penguMarkup\(look, \{ pose: 'ride' \}\)\}\$\{heroTrain\(look, \{ night \}\)\}`;/, 'Pengu is drawn first, the engine over him');
});

test('both trains wear the same face, in the paint’s own ink, with Pengu’s white shine only where the eyes are ink', () => {
  for (const paint of PAINTS) {
    const p = A.PAINT_COLORS[paint];
    for (const html of [hero({ paint }).html, big({ paint }).html]) {
      const face = /<g class="py-train-face">([\s\S]*?)<\/g>/.exec(html);
      assert.ok(face, `${paint}: the engine has a face`);
      const eyes = [...face[1].matchAll(new RegExp(`<circle [^>]*fill="${p.ink}"/>`, 'g'))];
      assert.equal(eyes.length, 2, `${paint}: two eyes in ${p.ink}`);
      assert.match(face[1], new RegExp(`stroke="${p.ink}"`), `${paint}: the smile in ${p.ink}`);
      assert.match(face[1], /fill="#F27FA8" fill-opacity/, `${paint}: Pengu's blush`);
      assert.equal(/fill="#FFFFFF"/.test(face[1]), p.ink === INK, `${paint}: white shine only on ink eyes`);
    }
  }
  assert.equal(A.PAINT_COLORS.navy.ink, '#F7F2EE', 'cream on navy');
  assert.equal(A.PAINT_COLORS.sunny.ink, INK, 'ink on sunny');
});

test('every wheel hub is Pengu pink, on both trains and both cars, and the upgrades still draw', () => {
  for (const html of [hero({ car: true }).html, big({ car: true }).html]) {
    const all = wheels(html);
    assert.ok(all.length >= 6);
    for (const w of all) assert.equal(w.hub, PINK, `hub at ${w.cx}`);
    assert.match(html, /class="py-car"/, 'the extra car');
  }
  for (const make of [hero, big]) {
    for (const night of [false, true]) {
      const lit = make({ headlamp: true }, { night }).html;
      assert.match(lit, /class="py-lamp"/);
      assert.match(lit, new RegExp(`class="py-lamp-cone"[^>]*opacity="${night ? 0.42 : 0.26}"`), night ? 'the night glow' : 'the day glow');
    }
    for (const decal of ['decal-star', 'decal-wave', 'decal-bolt']) assert.ok(make({ decal }).html.length > make({}).html.length, `${decal} draws`);
  }
  // The hero's decal sits between its first two wheels (38 and 90), clear of both.
  assert.match(A.heroFigure({ ...PLAIN, decal: 'decal-star' }).html, /translate\(64 204\) scale\(0\.72\) translate\(-152 -86\)/);
});
