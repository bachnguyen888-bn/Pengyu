// The founder's Pengu ("Gym Lover"), as rules: the hand-traced body in its own 200 × 240 space under a
// smoothed outline (Dec 4, never more than 1 unit off the trace), two tones like a real penguin (Pengu pink
// outside, a white face front and belly oval inside), flat fills and ink outlines (5.4 round the body, round
// caps and joins), a smooth head with no tuft, the compact face (variant D): matching eyes (two identical
// tall ovals with a white highlight each; matching is the founder's Nov 27 decision), a soft rose blush, a
// big open coral beak that is the smile, flat triangle feet, a white shirt with "Gym Lover" in blue on it,
// every part motion.js moves in its own group, gear drawn for the round body, and the legibility rule: the
// shirt, the belly words and both dumbbells only where Pengu is on screen at 120px tall or more.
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
  }),
};
const A = await import('../js/pengyu/art.js');
const PLAIN = { hat: null, scarf: false, backpack: false, outfit: false, decal: null, paint: 'navy', headlamp: false, car: false };
const INK = '#2B2628';

// The markup of one <g class="..."> group, nested groups included.
function group(html, cls) {
  const start = html.indexOf(`<g class="${cls}"`);
  if (start < 0) return '';
  let depth = 0;
  for (const m of html.slice(start).matchAll(/<g\b[^>]*>|<\/g>/g)) {
    depth += m[0] === '</g>' ? -1 : 1;
    if (!depth) return html.slice(start, start + m.index + 4);
  }
  return '';
}
// Points along a path (absolute M, L, Q, C and Z, as the art writes them), sampled along its curves.
function points(d, n = 24) {
  const t = d.match(/[MLQCZ]|-?\d*\.?\d+/g); const pts = []; let at = [0, 0]; let i = 0; let op = 'M';
  const num = () => Number(t[i++]);
  while (i < t.length) {
    if (/[MLQCZ]/.test(t[i])) op = t[i++];
    if (op === 'Z') continue;
    if (op === 'M' || op === 'L') { at = [num(), num()]; pts.push(at); continue; }
    const c = op === 'Q' ? [[num(), num()]] : [[num(), num()], [num(), num()]];
    const end = [num(), num()]; const ctrl = [at, ...c, end];
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      const w = ctrl.length === 3 ? [(1 - u) ** 2, 2 * (1 - u) * u, u * u] : [(1 - u) ** 3, 3 * (1 - u) ** 2 * u, 3 * (1 - u) * u * u, u ** 3];
      pts.push([0, 1].map((j) => ctrl.reduce((sum, p, q) => sum + p[j] * w[q], 0)));
    }
    at = end;
  }
  return pts;
}
// The true size of a path.
function box(d) {
  const pts = points(d); const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
const segDist = (p, a, b) => {
  const dx = b[0] - a[0]; const dy = b[1] - a[1];
  const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy);
};
const distTo = (p, poly) => Math.min(...poly.map((a, i) => segDist(p, a, poly[(i + 1) % poly.length])));
const inside = (p, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const ring = (cx, cy, rx, ry, n = 72) => Array.from({ length: n }, (_, k) => [cx + rx * Math.cos((2 * Math.PI * k) / n), cy + ry * Math.sin((2 * Math.PI * k) / n)]);

test('the drawing keeps its own 200 × 240 space, the traced body in flat Pengu pink, and a smoothed 5.4px ink outline that never leaves the trace', () => {
  const stand = A.penguFigure(PLAIN, { pose: 'stand' });
  assert.equal(stand.attrs.viewBox, '0 0 200 240');
  const html = stand.html;
  const pink = /--pengu: (#[0-9A-F]{6});/.exec(read('pengu.css'))[1];
  const body = new RegExp(`<g class="py-body"><path d="(M177\.2 77\.5C186\.6 85\.8[^"]*Z)" fill="${pink}"/></g>`).exec(html);
  assert.ok(body, 'the founder\'s trace, filled with the codebase pink');
  const line = new RegExp(`<path class="py-outline" d="(M[^"]*Z)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round" stroke-width="5\.4"/>`).exec(html);
  assert.ok(line, 'an ink outline at 5.4, round caps and joins');
  assert.notEqual(line[1], body[1], 'drawn along a smoothed copy of the trace');
  assert.equal((line[1].match(/C/g) || []).length, 48, '48 even curves');
  const trace = points(body[1]); const smooth = points(line[1]);
  const off = Math.max(...trace.map((p) => distTo(p, smooth)), ...smooth.map((p) => distTo(p, trace)));
  assert.ok(off <= 1, `never more than 1 unit off the trace, well inside half the line (2.7), so the pink edge sits under the ink (${off.toFixed(2)})`);
  assert.doesNotMatch(html, /Gradient|fill="url\(/, 'no gradients on Pengu: flat fills only');
});

test('the head is smooth: no tuft, no feather spikes or quills, nothing ink-tinted on the pink', () => {
  for (const pose of ['stand', 'bust']) {
    const html = A.penguFigure(PLAIN, { pose }).html;
    assert.doesNotMatch(html, /py-tuft/, `${pose}: no tuft`);
    assert.doesNotMatch(html, /fill="#2B2628" fill-opacity/, `${pose}: no ink-tinted shapes (the old feathers were ink at 30%)`);
  }
});

test('two tones, like a real penguin: a white face front and a white belly oval nested in the pink body, the shirt outlined over the belly', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const inner = group(html, 'py-inner');
  assert.match(inner, /^<g class="py-inner" fill="#FFFFFF" clip-path="url\(#pg\d+-body\)">/, 'white, kept inside the body');
  assert.equal(/--card: (#[0-9A-F]{6});/.exec(read('pengu.css'))[1], '#FFFFFF', 'the white is the shirt\'s card white');
  assert.doesNotMatch(inner, /stroke=/, 'fills only: no ink line between the two tones');
  const at = (s) => html.indexOf(s);
  assert.ok(at('class="py-body"') < at('class="py-inner"') && at('class="py-inner"') < at('class="py-outline"'), 'over the pink, under the outline');
  assert.ok(at('class="py-inner"') < at('class="py-blush"') && at('class="py-inner"') < at('class="py-gym"'), 'under the blush, the shirt, the eyes and the beak');
  // the face front takes in both eyes (with room for eye-follow), the blush and the beak
  const face = points(/class="py-face-front" d="([^"]*)"/.exec(inner)[1]);
  const eyes = ['py-eye py-eye-l', 'py-eye py-eye-r'].map((cls) => /<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#2B2628"\/>/.exec(group(html, cls)).slice(1).map(Number));
  for (const [cx, cy, rx, ry] of eyes) assert.ok(ring(cx, cy, rx + 2, ry + 2).every((p) => inside(p, face)), 'each eye on white, with 2 units to spare');
  const cheeks = [...group(html, 'py-blush').matchAll(/<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  assert.ok(cheeks.every(([cx, cy, rx, ry]) => ring(cx, cy, rx, ry).every((p) => inside(p, face))), 'the blush on white');
  const beak = [...group(html, 'py-beak').matchAll(/<path d="([^"]*)"/g)].flatMap((m) => points(m[1]));
  assert.ok(beak.every((p) => inside(p, face)), 'the beak on white');
  // the belly: an oval nested inside the body with pink all round it, showing below the shirt's hem and beside it
  const [cx, cy, rx, ry] = /class="py-belly" cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/.exec(inner).slice(1).map(Number);
  const body = points(/<g class="py-body"><path d="([^"]*)"/.exec(html)[1]);
  const belly = ring(cx, cy, rx, ry);
  assert.ok(belly.every((p) => inside(p, body)), 'inside the body');
  const rim = Math.min(...belly.map((p) => distTo(p, body)));
  assert.ok(rim >= 6, `pink all round it, past the outline (${rim.toFixed(1)} units at the thinnest)`);
  const shirt = box(/class="py-shirt" d="([^"]*)"/.exec(html)[1]);
  assert.ok(cy + ry >= shirt.y1 + 12, `the belly shows below the shirt's hem (${(cy + ry - shirt.y1).toFixed(1)} units)`);
  assert.ok(cx - rx < 54 && cx + rx > 146, 'and beside the shirt, below the sleeves');
  assert.doesNotMatch(group(html, 'py-gym'), /class="py-belly"|class="py-face-front"/, 'not part of the shirt group: both tones show at every size');
});

test('the eyes match: two identical tall ink ovals with one white highlight each, centred on the face', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const left = group(html, 'py-eye py-eye-l'); const right = group(html, 'py-eye py-eye-r');
  const oval = /<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#2B2628"\/>/;
  const l = oval.exec(left); const r = oval.exec(right);
  assert.ok(l && r, 'a filled ink oval for each eye');
  assert.deepEqual([r[2], r[3], r[4]], [l[2], l[3], l[4]], 'the two eyes are the same size, at the same height');
  const [w, h] = [Number(l[3]) * 2, Number(l[4]) * 2];
  assert.ok(w >= 16 && w <= 19 && h >= 20 && h <= 23 && h > w, `each eye a tall oval, about 18 × 22: ${w} × ${h}`);
  assert.equal((Number(l[1]) + Number(r[1])) / 2, 103.5, 'the eyes are centred on the head');
  for (const eye of [left, right]) assert.equal((eye.match(/fill="#FFFFFF"/g) || []).length, 1, 'one white highlight, inside the eye\'s own group');
  assert.doesNotMatch(right, /fill="none"/, 'no ringed eye: the right eye is filled too');
});

test('a soft rose blush under each eye: deeper than Pengu pink, three flat steps, no gradient or blur', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const blush = group(html, 'py-blush');
  const steps = [...blush.matchAll(/<ellipse cx="([\d.]+)" cy="([\d.]+)"[^>]*fill="#F27FA8" fill-opacity="([\d.]+)"\/>/g)];
  assert.equal(steps.length, 6, 'three steps a cheek');
  assert.equal(new Set(steps.map((m) => m[1])).size, 2, 'two cheeks');
  assert.ok(steps.every((m) => Number(m[2]) > 84), 'under the eyes');
  assert.doesNotMatch(blush, /filter|Gradient|url\(/, 'flat fills only');
  assert.ok(html.indexOf('py-blush') < html.indexOf('py-eye'), 'drawn under the eyes and beak');
});

test('the beak is big and open, so it is the smile: a wide coral upper beak over a darker jaw, both outlined in ink, no smile line; resting closes it', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const beak = group(html, 'py-beak');
  const upper = /<path d="([^"]*)" fill="#FF6B4A" stroke="#2B2628"[^>]*stroke-width="2\.4"\/>/.exec(beak);
  const jaw = /<path d="([^"]*)" fill="#E5532F" stroke="#2B2628"[^>]*stroke-width="2\.4"\/>/.exec(beak);
  assert.ok(upper && jaw, 'a coral upper beak and a lower jaw, both outlined in ink');
  assert.equal(/--coral-strong: (#[0-9A-F]{6});/.exec(read('pengu.css'))[1], '#E5532F', 'the jaw is the palette\'s strong coral');
  assert.ok(beak.indexOf(jaw[0]) < beak.indexOf(upper[0]), 'the jaw tucks under the upper beak');
  const u = box(upper[1]); const both = box(upper[1] + jaw[1]);
  assert.ok(u.w >= 24 && u.w <= 30, `big: the upper beak about 27 across (${u.w.toFixed(1)})`);
  assert.ok(both.h >= 16 && both.h <= 21, `open: about 19 tall with the jaw (${both.h.toFixed(1)})`);
  const eyes = ['py-eye py-eye-l', 'py-eye py-eye-r'].map((cls) => /<ellipse cx="([\d.]+)" cy="[\d.]+" rx="([\d.]+)"/.exec(group(html, cls)).slice(1).map(Number));
  assert.ok(both.x0 > eyes[0][0] + eyes[0][1] && both.x1 < eyes[1][0] - eyes[1][1], 'between the eyes, clear of both');
  for (const mood of ['open', 'happy']) assert.doesNotMatch(group(A.penguFigure(PLAIN, { pose: 'stand', mood }).html, 'py-beak'), /fill="none"/, `${mood}: no separate smile line`);
  const rest = group(A.penguFigure(PLAIN, { pose: 'stand', mood: 'rest' }).html, 'py-beak');
  assert.ok(rest.includes(upper[0]) && !rest.includes('#E5532F'), 'resting: the beak closed (the upper beak alone)');
});

test('the feet are two flat, rounded ink triangles, toes turned out, peeking from under the body', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const feet = [...group(html, 'py-feet').matchAll(/<path d="([^"]*)" fill="#2B2628"\/>/g)].map((m) => m[1]);
  assert.equal(feet.length, 2, 'two feet, flat ink');
  assert.ok(html.indexOf('class="py-feet"') < html.indexOf('class="py-body"'), 'drawn behind the body, so they peek out from under it');
  const body = box(/<g class="py-body"><path d="([^"]*)"/.exec(html)[1]);
  const [l, r] = feet.map(box);
  for (const [d, b] of [[feet[0], l], [feet[1], r]]) {
    assert.equal((d.match(/Q/g) || []).length, 3, 'a triangle with three rounded corners');
    assert.ok(b.w > b.h && b.w >= 20 && b.w <= 26, `flat: wider than tall (${b.w.toFixed(1)} × ${b.h.toFixed(1)})`);
    assert.ok(b.y0 < body.y1 - 6 && b.y1 > body.y1 + 2 && b.y1 <= 240, `tucked under the body, toes peeking out, inside the drawing (y ${b.y0.toFixed(1)} to ${b.y1.toFixed(1)})`);
  }
  assert.ok(l.x1 < r.x0 + 2, 'side by side');
});

test('every part motion.js moves is its own group, with no fixed transform on the moving group itself', () => {
  const motion = read('js/pengyu/motion.js');
  for (const sel of ['.py-pengu', '.py-eye', '.py-scarf-tail', '.py-flipper-l', '.py-flipper-r']) assert.ok(motion.includes(`'${sel}'`), `motion.js still moves ${sel}`);
  const looks = { ...PLAIN, scarf: true, hat: 'cap', backpack: true };
  for (const pose of ['stand', 'bust']) {
    const html = A.penguFigure(looks, { pose }).html;
    for (const cls of ['py-pengu', 'py-body', 'py-inner', 'py-eye py-eye-l', 'py-eye py-eye-r', 'py-beak', 'py-flipper-l', 'py-flipper-r', 'py-scarf', 'py-scarf-tail', 'py-hat', 'py-backpack', 'py-straps']) {
      assert.match(html, new RegExp(`<g class="${cls}"(?![^>]*transform=)[^>]*>`), `${pose}: ${cls}, with no transform of its own`);
    }
  }
  assert.match(A.penguFigure({ ...PLAIN, outfit: true, hat: 'conductor' }, { pose: 'stand' }).html, /<g class="py-outfit">/);
  assert.match(A.penguFigure(PLAIN, { pose: 'stand' }).html, /<g class="py-feet">/, 'feet when standing');
  assert.doesNotMatch(A.penguFigure(PLAIN, { pose: 'bust' }).html, /py-feet/, 'no feet in a bust');
});

test('the 120px rule: the shirt, the belly words and both dumbbells only where Pengu is 120px tall or more', () => {
  assert.equal(A.GYM_MIN_PX, 120);
  const css = read('pengu.css');
  assert.match(css, /\.py-gym \{ display: none; \}/);
  assert.match(css, /\.is-gym \.py-gym \{ display: inline; \}/);
  const gym = group(A.penguFigure(PLAIN, { pose: 'stand' }).html, 'py-gym');
  assert.equal((gym.match(/class="py-dumbbell /g) || []).length, 2, 'both dumbbells live in the gym group');
  assert.match(gym, /class="py-belly-words"/, 'and the words');
  const shirt = /<path class="py-shirt" d="([^"]*)" fill="#FFFFFF" stroke="#2B2628"[^>]*stroke-width="3.6"/.exec(gym);
  assert.ok(shirt, 'the shirt is white with a 3.6px ink outline');
  const sb = box(shirt[1]);
  assert.ok(sb.w >= 100 && sb.w <= 130 && sb.h >= 60 && sb.h <= 85, `the shirt is a tee front on the belly (${sb.w.toFixed(1)} × ${sb.h.toFixed(1)})`);
  assert.match(gym, /class="py-belly-words" fill="#27648C"/, 'the words are blue on the shirt');
  assert.ok(gym.indexOf('py-shirt') < gym.indexOf('py-dumbbell'), 'the shirt is drawn first, under the dumbbells and words');
  assert.doesNotMatch(gym, /M81\.6 197\.2/, 'the belly mark is gone: it would straddle the shirt hem');
  assert.doesNotMatch(A.trainFigure(PLAIN).html, /py-gym/, 'the rider in the cab never carries them');
  const src = read('js/pengyu/art.js');
  const between = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  assert.match(between('export function penguFigure', '\n}'), /return fitGym\(svg\);/, 'every Pengu figure is measured');
  assert.match(between('export function sceneFigure', '\n}'), /return fitGym\(svg\);/, 'and the showcase');

  // The measured height decides, and keeps deciding as the drawing resizes.
  let resized = null;
  globalThis.ResizeObserver = class { constructor(f) { resized = f; } observe() {} disconnect() {} };
  const classes = new Set(); let tall = 0;
  const svg = {
    isConnected: true,
    classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) },
    querySelector: (sel) => (sel === '.py-gym' ? {} : sel === '.py-body' ? { getBoundingClientRect: () => ({ height: tall }) } : null),
  };
  try {
    assert.equal(A.fitGym(svg), svg);
    for (const [px, on] of [[119.9, false], [120, true], [240, true], [64, false]]) {
      tall = px; resized();
      assert.equal(classes.has('is-gym'), on, `${px}px tall: ${on ? 'shown' : 'hidden'}`);
    }
  } finally { delete globalThis.ResizeObserver; }
});

test('the reward face is Pengu happy in the same two tones: smooth pink head, white face front, matching happy eyes, blush and the big open beak', () => {
  const face = A.faceFigure('', PLAIN).html;
  assert.match(face, /fill="#F7BFDF"/);
  assert.match(face, /<g class="py-inner" fill="#FFFFFF" clip-path="url\(#pf\d+-dome\)"><path class="py-face-front" d="[^"]+" transform="[^"]+"\/><\/g>/, 'Pengu\'s white face front, kept inside the dome');
  assert.doesNotMatch(face, /fill="#2B2628" fill-opacity/, 'a smooth head: no feathers');
  assert.match(face, /fill="#FF6B4A" stroke="#2B2628"/, 'the coral beak, outlined');
  assert.match(face, /fill="#E5532F" stroke="#2B2628"/, 'open, over the darker jaw');
  const arcs = [...face.matchAll(/<path d="M([\d.]+) [\d.]+Q[\d.]+ [\d.]+ ([\d.]+) [\d.]+" fill="none" stroke="#2B2628"/g)].map((m) => Number(m[2]) - Number(m[1]));
  assert.equal(arcs.length, 2);
  assert.equal(arcs[0], arcs[1], 'the happy eyes match: the same width');
  assert.equal((face.match(/fill="none"/g) || []).length, 3, 'the only lines are the head\'s outline and the two eyes: no separate smile');
  assert.equal((group(face, 'py-blush').match(/fill="#F27FA8"/g) || []).length, 6, 'the same blush as Pengu: two cheeks, three flat steps');
  assert.doesNotMatch(face, /Gradient/, 'no gradient');
});

test('the static copies of Pengu (favicon, 404, privacy) carry the same face and tones, and the tab-bar glyph marks the belly with one line', () => {
  for (const file of ['favicon.svg', '404.html', 'privacy.html']) {
    const page = read(file);
    assert.equal((page.match(/<ellipse cx="[\d.]+" cy="84" rx="8\.8" ry="10\.8" fill="#2B2628"\/>/g) || []).length, 2, `${file}: the matching oval eyes`);
    assert.match(page, /class="py-blush"/, `${file}: the blush`);
    assert.match(page, /class="py-inner" fill="#FFFFFF"/, `${file}: the white face front and belly`);
    assert.doesNotMatch(page, /py-tuft/, `${file}: no tuft`);
    assert.doesNotMatch(page, /<circle cx="[\d.]+" cy="[\d.]+" r="5\.5" fill="#2B2628"\/>|stroke-width="1\.8"\/><circle/, `${file}: no old dot or ringed eye`);
  }
  const tab = /<symbol id="i-pengu"[^]*?<\/symbol>/.exec(read('clearhealth-pengu.html'))[0];
  const eyes = [...tab.matchAll(/<ellipse cx="[\d.]+" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="currentColor"/g)].map((m) => m.slice(1).join());
  assert.equal(eyes.length, 2, 'the tab glyph has two oval eyes');
  assert.equal(eyes[0], eyes[1], 'and they match');
  assert.doesNotMatch(tab, /stroke-opacity/, 'no feather strokes');
  assert.equal((tab.match(/<path d="M8\.6 15\.9C[^"]*" stroke-width="1\.1"\/>/g) || []).length, 1, 'one belly line, the only two-tone mark at 24px (no face-front line)');
});
