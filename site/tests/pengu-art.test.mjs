// The founder's Pengu ("Gym Lover"), as rules: the hand-traced body in its own 200 × 240 space, flat Pengu
// pink with 3.6px ink outlines (round caps and joins), soft feathers as separate spikes (never one solid
// cap), the Dec 4 compact face (variant D): matching eyes (two identical tall ovals with a white highlight
// each; matching is the founder's Nov 27 decision), a soft rose blush, a rounder coral beak with a smile
// line, a white shirt with "Gym Lover" in blue on it, every part motion.js moves
// in its own group, gear drawn for the round body, and the legibility rule: the shirt, the belly words and
// both dumbbells only where Pengu is on screen at 120px tall or more.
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
// The true size of a path (absolute M, L, Q, C and Z, as the art writes them), sampled along its curves.
function box(d) {
  const t = d.match(/[MLQCZ]|-?\d*\.?\d+/g); const pts = []; let at = [0, 0]; let i = 0; let op = 'M';
  const num = () => Number(t[i++]);
  while (i < t.length) {
    if (/[MLQCZ]/.test(t[i])) op = t[i++];
    if (op === 'Z') continue;
    if (op === 'M' || op === 'L') { at = [num(), num()]; pts.push(at); continue; }
    const c = op === 'Q' ? [[num(), num()]] : [[num(), num()], [num(), num()]];
    const end = [num(), num()]; const ctrl = [at, ...c, end];
    for (let k = 1; k <= 24; k++) {
      const u = k / 24;
      const w = ctrl.length === 3 ? [(1 - u) ** 2, 2 * (1 - u) * u, u * u] : [(1 - u) ** 3, 3 * (1 - u) ** 2 * u, 3 * (1 - u) * u * u, u ** 3];
      pts.push([0, 1].map((j) => ctrl.reduce((sum, p, q) => sum + p[j] * w[q], 0)));
    }
    at = end;
  }
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

test('the drawing keeps its own 200 × 240 space, the traced body, flat Pengu pink and 3.6px ink outlines', () => {
  const stand = A.penguFigure(PLAIN, { pose: 'stand' });
  assert.equal(stand.attrs.viewBox, '0 0 200 240');
  const html = stand.html;
  const pink = /--pengu: (#[0-9A-F]{6});/.exec(read('pengu.css'))[1];
  assert.match(group(html, 'py-body'), new RegExp(`<path d="M177\\.2 77\\.5C186\\.6 85\\.8[^"]*Z" fill="${pink}"/>`), 'the founder\'s trace, filled with the codebase pink');
  assert.match(html, new RegExp(`class="py-outline" d="M177\\.2 77\\.5[^"]*Z" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.6"`));
  assert.doesNotMatch(html, /Gradient|fill="url\(/, 'no gradients on Pengu: flat fills only');
});

test('the tuft is soft feather spikes at ink 30%, with no quill lines, never one solid cap', () => {
  const tuft = group(A.penguFigure(PLAIN, { pose: 'stand' }).html, 'py-tuft');
  assert.match(tuft, new RegExp(`<g fill="${INK}" fill-opacity="\\.3">`));
  const leaves = [...tuft.matchAll(/<path d="(M[^"]*Z)"\/>/g)].map((m) => m[1]);
  assert.ok(leaves.length >= 4, `${leaves.length} separate feathers`);
  for (const d of leaves) {
    const b = box(d);
    assert.ok(b.w < 30 && b.h < 32, `each feather is a small spike, not a cap (${b.w.toFixed(1)} × ${b.h.toFixed(1)})`);
  }
  assert.doesNotMatch(tuft, /fill="none"/, 'no quill lines: soft feathers, not scratches');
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

test('the beak is rounder and coral with an ink outline, and a short smile line sits under it', () => {
  const beak = group(A.penguFigure(PLAIN, { pose: 'stand' }).html, 'py-beak');
  const shape = /<path d="([^"]*)" fill="#FF6B4A" stroke="#2B2628"/.exec(beak);
  assert.ok(shape, 'coral, outlined in ink');
  const b = box(shape[1]);
  assert.ok(b.w <= 20 && b.h <= 14, `still small, about 19 × 12: ${b.w.toFixed(1)} × ${b.h.toFixed(1)}`);
  assert.match(beak, /fill="none" stroke="#2B2628"[^>]*stroke-width="2"/, 'the smile line, 2 wide');
});

test('every part motion.js moves is its own group, with no fixed transform on the moving group itself', () => {
  const motion = read('js/pengyu/motion.js');
  for (const sel of ['.py-pengu', '.py-eye', '.py-scarf-tail', '.py-flipper-l', '.py-flipper-r']) assert.ok(motion.includes(`'${sel}'`), `motion.js still moves ${sel}`);
  const looks = { ...PLAIN, scarf: true, hat: 'cap', backpack: true };
  for (const pose of ['stand', 'bust']) {
    const html = A.penguFigure(looks, { pose }).html;
    for (const cls of ['py-pengu', 'py-body', 'py-tuft', 'py-eye py-eye-l', 'py-eye py-eye-r', 'py-beak', 'py-flipper-l', 'py-flipper-r', 'py-scarf', 'py-scarf-tail', 'py-hat', 'py-backpack', 'py-straps']) {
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

test('the reward face is Pengu happy: soft feathers, matching happy eyes, blush, the coral beak and a smile', () => {
  const face = A.faceFigure('', PLAIN).html;
  assert.match(face, /fill="#F7BFDF"/);
  assert.match(face, /fill="#FF6B4A" stroke="#2B2628"/, 'the coral beak, outlined');
  const arcs = [...face.matchAll(/<path d="M([\d.]+) [\d.]+Q[\d.]+ [\d.]+ ([\d.]+) [\d.]+" fill="none" stroke="#2B2628"/g)].slice(0, 2).map((m) => Number(m[2]) - Number(m[1]));
  assert.equal(arcs.length, 2);
  assert.equal(arcs[0], arcs[1], 'the happy eyes match: the same width');
  assert.equal((group(face, 'py-blush').match(/fill="#F27FA8"/g) || []).length, 6, 'the same blush as Pengu: two cheeks, three flat steps');
  assert.match(face, /fill="#2B2628" fill-opacity="\.3"/, 'the same soft feathers');
  assert.doesNotMatch(face, /Gradient/, 'no gradient');
});

test('the static copies of Pengu (favicon, 404, privacy) and the tab-bar glyph carry the same face', () => {
  for (const file of ['favicon.svg', '404.html', 'privacy.html']) {
    const page = read(file);
    assert.equal((page.match(/<ellipse cx="[\d.]+" cy="84" rx="8\.8" ry="10\.8" fill="#2B2628"\/>/g) || []).length, 2, `${file}: the matching oval eyes`);
    assert.match(page, /class="py-blush"/, `${file}: the blush`);
    assert.doesNotMatch(page, /<circle cx="[\d.]+" cy="[\d.]+" r="5\.5" fill="#2B2628"\/>|stroke-width="1\.8"\/><circle/, `${file}: no old dot or ringed eye`);
  }
  const tab = /<symbol id="i-pengu"[^]*?<\/symbol>/.exec(read('clearhealth-pengu.html'))[0];
  const eyes = [...tab.matchAll(/<ellipse cx="[\d.]+" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="currentColor"/g)].map((m) => m.slice(1).join());
  assert.equal(eyes.length, 2, 'the tab glyph has two oval eyes');
  assert.equal(eyes[0], eyes[1], 'and they match');
});
