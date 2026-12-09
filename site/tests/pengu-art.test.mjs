// The founder's Pengu ("Gym Lover"), redrawn on Dec 8 2026 toward the character sheets (Bach's pick, variant
// V2: Sheet 2's round head on Sheet 3's egg body), as rules: one smooth, symmetric egg in its own 200 × 240
// space, outlined along the same path (5.4, round caps and joins; it replaces the founder's hand trace), two
// tones like a real penguin (Pengu pink outside, a white heart-topped face mask and belly oval inside), flat
// fills and ink outlines, a smooth head with no tuft, matching eyes (two identical tall ovals with a white
// highlight and a sparkle each; matching is the founder's Nov 27 decision), a soft rose blush, a big open
// orange beak with a tongue that is the smile, orange feet (the orange is --pengu-orange), a white shirt with
// "Gym Lover" in blue on it, every part motion.js moves in its own group, gear refit for the egg (hats clear
// of the eye highlights, the scarf low on the neck, the bust a head crop, the goal cards the head and
// shoulders so the gear they preview shows), and the legibility rule: the shirt, the belly words and both
// dumbbells only where Pengu is on screen at 120px tall or more, with every Today hero size at least 4px
// clear of that line.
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
const ORANGE = /--pengu-orange: (#[0-9A-F]{6});/.exec(read('pengu.css'))[1];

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
// Points along a path (M, L, H, V, Q, C and Z, absolute or relative, as the art writes them), sampled along
// its curves.
function points(d, n = 24) {
  const t = d.match(/[MmLlHhVvQqCcZz]|-?\d*\.?\d+/g); const pts = []; let at = [0, 0]; let start = at; let i = 0; let op = 'M';
  const num = () => Number(t[i++]);
  while (i < t.length) {
    if (/[A-Za-z]/.test(t[i])) op = t[i++];
    const from = at; const rel = op !== op.toUpperCase(); const o = op.toUpperCase();
    const pt = () => { const x = num(); const y = num(); return rel ? [from[0] + x, from[1] + y] : [x, y]; };
    if (o === 'Z') { at = start; if (i < t.length && !/[A-Za-z]/.test(t[i])) break; continue; }
    if (o === 'M') { at = pt(); start = at; pts.push(at); op = rel ? 'l' : 'L'; continue; }
    if (o === 'L') { at = pt(); pts.push(at); continue; }
    if (o === 'H') { const x = num(); at = [rel ? from[0] + x : x, from[1]]; pts.push(at); continue; }
    if (o === 'V') { const y = num(); at = [from[0], rel ? from[1] + y : y]; pts.push(at); continue; }
    const ctrl = [from, ...(o === 'Q' ? [pt()] : [pt(), pt()]), pt()];
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      const w = ctrl.length === 3 ? [(1 - u) ** 2, 2 * (1 - u) * u, u * u] : [(1 - u) ** 3, 3 * (1 - u) ** 2 * u, 3 * (1 - u) * u * u, u ** 3];
      pts.push([0, 1].map((j) => ctrl.reduce((sum, p, q) => sum + p[j] * w[q], 0)));
    }
    at = ctrl[ctrl.length - 1];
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
// A transform attribute (translate, scale, rotate) as a function on points; the rightmost step applies first.
function transform(str) {
  const ops = [...(str || '').matchAll(/(translate|scale|rotate)\(([^)]*)\)/g)].map((m) => [m[1], m[2].trim().split(/[\s,]+/).map(Number)]);
  return (p) => ops.reduceRight((q, [op, a]) => {
    if (op === 'translate') return [q[0] + a[0], q[1] + (a[1] || 0)];
    if (op === 'scale') return [q[0] * a[0], q[1] * (a.length > 1 ? a[1] : a[0])];
    const r = (a[0] * Math.PI) / 180; const cx = a[1] || 0; const cy = a[2] || 0; const dx = q[0] - cx; const dy = q[1] - cy;
    return [cx + dx * Math.cos(r) - dy * Math.sin(r), cy + dx * Math.sin(r) + dy * Math.cos(r)];
  }, p);
}
// Every shape in some markup, placed in the drawing's space through its groups' transforms: its points, half
// its stroke width (0 when unstroked), its fill, its clip, its path and the classes of the groups it is in.
function shapes(html, n = 48) {
  const out = []; const stack = [];
  for (const m of html.matchAll(/<(\/?)(g|path|ellipse|circle)\b([^>]*?)\/?>/g)) {
    const [, close, tag, attrs] = m;
    const at = (k) => { const r = new RegExp(`(?:^|\\s)${k}="([^"]*)"`).exec(attrs); return r ? r[1] : null; };
    if (tag === 'g') { if (close) stack.pop(); else stack.push({ move: at('transform') || '', cls: at('class') || '' }); continue; }
    const pts = tag === 'path' ? points(at('d'), n) : tag === 'ellipse' ? ring(+at('cx'), +at('cy'), +at('rx'), +at('ry'), n * 2) : ring(+at('cx'), +at('cy'), +at('r'), +at('r'), n * 2);
    const place = transform([...stack.map((g) => g.move), at('transform') || ''].join(' '));
    const stroke = at('stroke');
    out.push({ pts: pts.map(place), half: stroke && stroke !== 'none' ? Number(at('stroke-width') || 1) / 2 : 0, fill: at('fill'), clip: at('clip-path'), d: at('d'), in: stack.map((g) => g.cls).join(' ') });
  }
  return out;
}
// Ink extents column by column (every half unit across): the top ('min') or bottom ('max') of what is painted.
function columns(list, pick) {
  const out = new Map();
  for (const s of list) {
    for (const [x, y] of s.pts) {
      const k = Math.round(x * 2) / 2; const v = pick === 'min' ? y - s.half : y + s.half;
      out.set(k, out.has(k) ? (pick === 'min' ? Math.min(out.get(k), v) : Math.max(out.get(k), v)) : v);
    }
  }
  return out;
}
const bodyPath = (html) => /<g class="py-body"><path d="([^"]*)"/.exec(html)[1];

test('the drawing keeps its own 200 × 240 space: one smooth, symmetric egg in flat Pengu pink, outlined in ink at 5.4px along the same path', () => {
  const stand = A.penguFigure(PLAIN, { pose: 'stand' });
  assert.equal(stand.attrs.viewBox, '0 0 200 240');
  const html = stand.html;
  const pink = /--pengu: (#[0-9A-F]{6});/.exec(read('pengu.css'))[1];
  const body = new RegExp(`<g class="py-body"><path d="(M100 47\\.5C[^"]*Z)" fill="${pink}"/></g>`).exec(html);
  assert.ok(body, 'the egg (Dec 8, variant V2), filled with the codebase pink');
  assert.doesNotMatch(html, /M177\.2 77\.5/, 'the founder\'s hand trace is replaced (Bach\'s pick)');
  const line = new RegExp(`<path class="py-outline" d="(M[^"]*Z)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round" stroke-width="5\\.4"/>`).exec(html);
  assert.ok(line, 'an ink outline at 5.4, round caps and joins');
  assert.equal(line[1], body[1], 'drawn along the body\'s own path, so the pink edge sits under the ink');
  const egg = points(body[1]);
  const off = Math.max(...egg.map(([x, y]) => distTo([200 - x, y], egg)));
  assert.ok(off <= 0.2, `symmetric about x 100 (${off.toFixed(2)} off at most)`);
  const b = box(body[1]);
  assert.ok(b.w >= 114 && b.w <= 118 && b.h >= 184 && b.h <= 188, `an egg about 116 × 186.5 (${b.w.toFixed(1)} × ${b.h.toFixed(1)})`);
  const widest = egg.reduce((a, p) => (p[0] > a[0] ? p : a));
  assert.ok(widest[1] > (b.y0 + b.y1) / 2 + 20, `widest low (at y ${widest[1].toFixed(1)})`);
  const across = (y) => { const near = egg.filter((p) => Math.abs(p[1] - y) < 1.5 && p[0] > 100); return 2 * (Math.max(...near.map((p) => p[0])) - 100); };
  const head = across(103.5);
  for (let y = 105; y <= 140; y += 5) assert.ok(across(y) >= head - 2.5, `the round head runs into the egg with no neck pinch (${across(y).toFixed(1)} across at y ${y}, the head ${head.toFixed(1)})`);
  assert.doesNotMatch(html, /Gradient|fill="url\(/, 'no gradients on Pengu: flat fills only');
});

test('the head is smooth: no tuft, no feather spikes or quills, nothing ink-tinted on the pink', () => {
  for (const pose of ['stand', 'bust']) {
    const html = A.penguFigure(PLAIN, { pose }).html;
    assert.doesNotMatch(html, /py-tuft/, `${pose}: no tuft`);
    assert.doesNotMatch(html, /fill="#2B2628" fill-opacity/, `${pose}: no ink-tinted shapes (the old feathers were ink at 30%)`);
  }
});

test('two tones, like a real penguin: a white heart-topped face mask and a white belly oval nested in the pink body, the shirt outlined over the belly', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const inner = group(html, 'py-inner');
  assert.match(inner, /^<g class="py-inner" fill="#FFFFFF" clip-path="url\(#pg\d+-body\)">/, 'white, kept inside the body');
  assert.equal(/--card: (#[0-9A-F]{6});/.exec(read('pengu.css'))[1], '#FFFFFF', 'the white is the shirt\'s card white');
  assert.doesNotMatch(inner, /stroke=/, 'fills only: no ink line between the two tones');
  const at = (s) => html.indexOf(s);
  assert.ok(at('class="py-body"') < at('class="py-inner"') && at('class="py-inner"') < at('class="py-outline"'), 'over the pink, under the outline');
  assert.ok(at('class="py-inner"') < at('class="py-blush"') && at('class="py-inner"') < at('class="py-gym"'), 'under the blush, the shirt, the eyes and the beak');
  // the face mask is heart-topped (its top edge dips between two lobes) and takes in both eyes (with room for
  // eye-follow), the blush and the beak
  const face = points(/class="py-face-front" d="([^"]*)"/.exec(inner)[1]);
  const top = Math.min(...face.map((p) => p[1]));
  const dip = Math.min(...face.filter((p) => Math.abs(p[0] - 100) < 0.5).map((p) => p[1]));
  assert.ok(dip - top >= 8, `heart-topped: the top edge dips ${(dip - top).toFixed(1)} units at the middle, between two lobes`);
  const eyes = ['py-eye py-eye-l', 'py-eye py-eye-r'].map((cls) => /<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#2B2628"\/>/.exec(group(html, cls)).slice(1).map(Number));
  for (const [cx, cy, rx, ry] of eyes) assert.ok(ring(cx, cy, rx + 2, ry + 2).every((p) => inside(p, face)), 'each eye on white, with 2 units to spare');
  const cheeks = [...group(html, 'py-blush').matchAll(/<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  assert.ok(cheeks.every(([cx, cy, rx, ry]) => ring(cx, cy, rx, ry).every((p) => inside(p, face))), 'the blush on white');
  const beak = [...group(html, 'py-beak').matchAll(/<path d="([^"]*)"/g)].flatMap((m) => points(m[1]));
  assert.ok(beak.every((p) => inside(p, face)), 'the beak on white');
  // the belly: an oval nested inside the body with pink all round it, showing below the shirt's hem
  const [cx, cy, rx, ry] = /class="py-belly" cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/.exec(inner).slice(1).map(Number);
  const body = points(bodyPath(html));
  const belly = ring(cx, cy, rx, ry);
  assert.equal(cx, 100, 'centred on the egg');
  assert.ok(belly.every((p) => inside(p, body)), 'inside the body');
  const rim = Math.min(...belly.map((p) => distTo(p, body)));
  assert.ok(rim >= 6, `pink all round it, past the outline (${rim.toFixed(1)} units at the thinnest)`);
  const shirt = shapes(group(html, 'py-gym')).find((s) => s.d && s.d.startsWith('M58 128'));
  const hem = Math.max(...shirt.pts.map((p) => p[1])) + shirt.half;
  assert.ok(cy + ry >= hem + 12, `the belly shows below the shirt's hem (${(cy + ry - hem).toFixed(1)} units)`);
  assert.doesNotMatch(group(html, 'py-gym'), /class="py-belly"|class="py-face-front"/, 'not part of the shirt group: both tones show at every size');
});

test('the eyes match: two identical tall ink ovals, each with a white highlight and a small sparkle in its own group, centred on the face', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const left = group(html, 'py-eye py-eye-l'); const right = group(html, 'py-eye py-eye-r');
  const oval = /<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#2B2628"\/>/;
  const l = oval.exec(left); const r = oval.exec(right);
  assert.ok(l && r, 'a filled ink oval for each eye');
  assert.deepEqual([r[2], r[3], r[4]], [l[2], l[3], l[4]], 'the two eyes are the same size, at the same height');
  const [w, h] = [Number(l[3]) * 2, Number(l[4]) * 2];
  assert.ok(w >= 16 && w <= 19 && h >= 20 && h <= 23 && h > w, `each eye a tall oval, about 17.4 × 22.6: ${w} × ${h}`);
  assert.equal((Number(l[1]) + Number(r[1])) / 2, 100, 'the eyes are centred on the head');
  for (const eye of [left, right]) assert.equal((eye.match(/fill="#FFFFFF"/g) || []).length, 2, 'a white highlight and a sparkle, inside the eye\'s own group, so eye-follow moves them together');
  assert.equal(left.replace(/[\d.]+/g, '#'), right.replace(/[\d.]+/g, '#').replace('py-eye-r', 'py-eye-l'), 'the same marks in each eye');
  assert.doesNotMatch(right, /fill="none"/, 'no ringed eye: the right eye is filled too');
});

test('a soft rose blush under each eye: deeper than Pengu pink, three flat steps, no gradient or blur', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const blush = group(html, 'py-blush');
  const steps = [...blush.matchAll(/<ellipse cx="([\d.]+)" cy="([\d.]+)"[^>]*fill="#F27FA8" fill-opacity="([\d.]+)"\/>/g)];
  assert.equal(steps.length, 6, 'three steps a cheek');
  assert.equal(new Set(steps.map((m) => m[1])).size, 2, 'two cheeks');
  const [eyeY, eyeRy] = /<ellipse cx="[\d.]+" cy="([\d.]+)" rx="[\d.]+" ry="([\d.]+)" fill="#2B2628"\/>/.exec(group(html, 'py-eye py-eye-l')).slice(1).map(Number);
  assert.ok(steps.every((m) => Number(m[2]) > eyeY + eyeRy), 'under the eyes');
  assert.doesNotMatch(blush, /filter|Gradient|url\(/, 'flat fills only');
  assert.ok(html.indexOf('py-blush') < html.indexOf('py-eye'), 'drawn under the eyes and beak');
});

test('the beak is big and open, so it is the smile: a wide orange bill (--pengu-orange) over an open mouth with a tongue, outlined in ink, no smile line; resting closes it', () => {
  assert.equal(ORANGE, '#FF9B4F', 'the orange is a named token in pengu.css, the same as art.js\'s ORANGE');
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const beak = group(html, 'py-beak');
  const bill = new RegExp(`<path d="([^"]*)" fill="${ORANGE}" stroke="${INK}"[^>]*stroke-width="2\\.4"/>`).exec(beak);
  const mouth = /<path d="([^"]*)" fill="#A8434B"\/>/.exec(beak);
  const tongue = /<path d="([^"]*)" fill="#F2646B" clip-path="url\(#(pg\d+)-mouth\)"\/>/.exec(beak);
  assert.ok(bill && mouth && tongue, 'an orange bill outlined in ink, over an open mouth with a tongue');
  assert.ok(html.includes(`<clipPath id="${tongue[2]}-mouth"><path d="${mouth[1]}"/></clipPath>`), 'the tongue is kept inside the mouth by the drawing\'s own clip');
  const lines = [...beak.matchAll(/<path d="([^"]*)" fill="none"/g)].map((m) => m[1]);
  assert.deepEqual(lines, [mouth[1]], 'the only line is the open mouth\'s own ink edge: no separate smile line');
  const order = [mouth[0], tongue[0], `<path d="${mouth[1]}" fill="none"`, bill[0]].map((s) => beak.indexOf(s));
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the mouth, its tongue and its edge, then the bill over the top of them');
  const u = box(bill[1]); const both = box(bill[1] + mouth[1]);
  assert.ok(u.w >= 28 && u.w <= 34, `big: the bill about 31 across (${u.w.toFixed(1)})`);
  assert.ok(both.h >= 23 && both.h <= 29, `open: about 26 tall with the mouth (${both.h.toFixed(1)})`);
  assert.ok(Math.abs((both.x0 + both.x1) / 2 - 100) < 0.5, 'centred between the eyes');
  const eyes = ['py-eye py-eye-l', 'py-eye py-eye-r'].map((cls) => /<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#2B2628"\/>/.exec(group(html, cls)).slice(1).map(Number));
  const ink = shapes(beak, 96).filter((s) => !s.clip);
  for (const [cx, cy, rx, ry] of eyes) assert.ok(ink.every((s) => s.pts.every((p) => !inside(p, ring(cx, cy, rx + s.half + 1, ry + s.half + 1)))), 'clear of both eyes by a unit or more');
  for (const mood of ['open', 'happy']) assert.equal(group(A.penguFigure(PLAIN, { pose: 'stand', mood }).html, 'py-beak').match(/fill="none"/g).length, 1, `${mood}: no separate smile line`);
  const rest = group(A.penguFigure(PLAIN, { pose: 'stand', mood: 'rest' }).html, 'py-beak');
  const closed = new RegExp(`^<g class="py-beak"><path d="([^"]*)" fill="${ORANGE}" stroke="${INK}"[^>]*stroke-width="2\\.4"/></g>$`).exec(rest);
  assert.ok(closed, 'resting: the beak closed (the bill alone, no mouth or tongue)');
  assert.ok(box(closed[1]).y0 > u.y0, 'and a little lower');
});

test('the feet are two flat-bottomed, rounded orange ovals with an ink outline, toes turned out, peeking from under the body', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const feet = [...group(html, 'py-feet').matchAll(new RegExp(`<path d="([^"]*)" fill="${ORANGE}" stroke="${INK}"[^>]*stroke-width="3\\.6" transform="rotate\\((-?[\\d.]+) ([\\d.]+) ([\\d.]+)\\)"/>`, 'g'))];
  assert.equal(feet.length, 2, 'two feet, orange with an ink outline');
  assert.ok(html.indexOf('class="py-feet"') < html.indexOf('class="py-body"'), 'drawn behind the body, so they peek out from under it');
  const body = box(bodyPath(html));
  const [l, r] = feet.map((m) => box(m[1]));
  for (const b of [l, r]) assert.ok(b.w > b.h * 1.8 && b.w >= 26 && b.w <= 32, `flat: wider than tall (${b.w.toFixed(1)} × ${b.h.toFixed(1)})`);
  assert.equal(Number(feet[0][2]), -Number(feet[1][2]), 'a mirror pair');
  assert.ok(Number(feet[0][2]) < 0 && Math.abs(Number(feet[0][3]) + Number(feet[1][3]) - 200) < 0.01, 'toes turned out, either side of the middle');
  for (const s of shapes(group(html, 'py-feet'), 96)) {
    const ys = s.pts.map((p) => p[1]); const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
    assert.ok(top < body.y1 - 6 && bottom > body.y1 + 2 && bottom + s.half <= 240, `tucked under the body, toes peeking out, the ink inside the drawing (y ${top.toFixed(1)} to ${(bottom + s.half).toFixed(1)})`);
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
  assert.doesNotMatch(A.penguFigure(PLAIN, { pose: 'bust' }).html, /py-gym/, 'nor does a bust: its crop ends above the words');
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

test('on Today\'s hero the shirt never shows by a hair: at every hero height in pengu.css, Pengu is at least 4px clear of the 120px rule', () => {
  const heights = [...read('pengu.css').matchAll(/--th: (\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]));
  assert.ok(heights.includes(127) && heights.includes(160), 'the 127px and 160px heroes of the phone sizes QA checks');
  for (const look of [PLAIN, { ...PLAIN, car: true }]) {
    const hero = A.heroFigure(look);
    const [, , , vh] = hero.attrs.viewBox.split(' ').map(Number);
    assert.equal(vh, 190, 'the hero picture is 190 units tall, drawn --th px tall');
    const tall = box(bodyPath(hero.html)).h;   // the rider is drawn in his own units, 1:1
    for (const th of heights) {
      const px = (tall * th) / vh;
      assert.ok(Math.abs(px - A.GYM_MIN_PX) >= 4, `--th ${th}px: Pengu is ${px.toFixed(1)}px tall, ${px >= A.GYM_MIN_PX ? 'shirt on' : 'shirt off'}, ${Math.abs(px - A.GYM_MIN_PX).toFixed(1)}px from the line`);
    }
    assert.ok((tall * 127) / vh >= 124, `at 127px (most phones) the shirt shows with 4px or more to spare (${((tall * 127) / vh).toFixed(1)}px)`);
  }
});

test('hats sit on the round head, each brim (its edge lines too) a unit or more clear of both eyes\' highlights and sparkles', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand' }).html;
  const marks = ['py-eye py-eye-l', 'py-eye py-eye-r'].flatMap((cls) => shapes(group(html, cls), 96).filter((s) => s.fill === '#FFFFFF'));
  assert.equal(marks.length, 4);
  for (const hat of ['cap', 'conductor', 'hat-bobble', 'hat-sun', 'hat-party']) {
    const brim = shapes(group(A.penguFigure({ ...PLAIN, hat }, { pose: 'stand' }).html, 'py-hat'), 400);
    assert.ok(brim.length, `${hat}: drawn`);
    for (const m of marks) {
      const xs = m.pts.map((p) => p[0]); const [x0, x1] = [Math.min(...xs), Math.max(...xs)]; const top = Math.min(...m.pts.map((p) => p[1]));
      let low = -Infinity;
      for (const s of brim) for (const [x, y] of s.pts) if (x >= x0 - s.half && x <= x1 + s.half) low = Math.max(low, y + s.half);
      assert.ok(top - low >= 1, `${hat}: the brim ${(top - low).toFixed(2)} units above a highlight at x ${x0.toFixed(1)}`);
    }
  }
});

test('the bust is the head, cut off at the bottom of its box so the egg never hangs below a heading or a toast, open above for a hat', () => {
  const bust = A.penguFigure({ ...PLAIN, hat: 'hat-bobble' }, { pose: 'bust' });
  assert.equal(bust.attrs.viewBox, '44 19 112 119.4', 'V2\'s head crop, the same 0.938 shape as before');
  const [, y, , h] = bust.attrs.viewBox.split(' ').map(Number);
  const clip = /<clipPath id="(pg\d+)-crop"><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"\/><\/clipPath>/.exec(bust.html);
  assert.ok(clip, 'a crop of its own');
  assert.ok(Math.abs(Number(clip[3]) + Number(clip[5]) - (y + h)) < 0.01, 'cut at the bottom of the box');
  assert.ok(Number(clip[3]) < y - 50 && Number(clip[2]) < 0 && Number(clip[2]) + Number(clip[4]) > 200, 'and open above and to the sides, so a hat may rise past the box');
  assert.match(bust.html, new RegExp(`<g clip-path="url\\(#${clip[1]}-crop\\)"><g class="py-pengu">`), 'the cut is outside the group a hop moves, so Pengu hops inside it');
  assert.doesNotMatch(A.penguFigure(PLAIN, { pose: 'stand' }).html, /-crop/, 'standing Pengu is whole');
  const face = shapes(group(bust.html, 'py-beak'), 48).filter((s) => !s.clip).flatMap((s) => s.pts);
  assert.ok(face.every(([px, py]) => px > 44 && px < 156 && py > y && py < y + h), 'the face is inside the crop');
});

test('the goal cards show the head and shoulders, so the gear they preview shows: the scarf band, its knot and most of each strap above the cut of the card\'s frame', () => {
  const look = { ...PLAIN, scarf: true, backpack: true };
  const goal = A.penguFigure(look, { pose: 'goal' });
  const [, gy, gw, gh] = goal.attrs.viewBox.split(' ').map(Number);
  const [, , bw, bh] = A.penguFigure(look, { pose: 'bust' }).attrs.viewBox.split(' ').map(Number);
  assert.ok(Math.abs(gw / gh - bw / bh) < 0.001, 'the same shape as the bust, so the cards keep their size');
  assert.ok(gw > bw * 1.25, 'wider than the head crop');
  assert.doesNotMatch(goal.html, /py-gym/, 'no shirt, as in the bust');
  const clip = /<clipPath id="pg\d+-crop"><rect x="-100" y="-100" width="400" height="([\d.]+)"\/>/.exec(goal.html);
  assert.ok(clip && Math.abs(Number(clip[1]) - 100 - (gy + gh)) < 0.01, 'cut at the bottom of its own box');
  const route = read('js/pengyu/route.js');
  assert.match(route, /'py-first-goal-pic'[^\n]*penguFigure\(S\.lookWith\(f\.item\.id\), \{ pose: 'goal' \}\)/, 'Today\'s first goal');
  assert.match(route, /penguFigure\(S\.lookWith\(g\.item\.id\), \{ pose: 'goal' \}\)/, 'the reward sheet\'s next goal');
  // What each card's frame shows: the picture sits margin-top down a frame of fixed height that hides the
  // rest (at the default size, where the frame cuts the most).
  const css = read('pengu.css');
  const band = shapes(group(goal.html, 'py-scarf'), 200).filter((s) => !s.in.includes('py-scarf-tail'));
  const straps = shapes(group(goal.html, 'py-straps'), 200);
  const ys = (list, pick) => list.flatMap((s) => s.pts.map((p) => (pick === 'min' ? p[1] - s.half : p[1] + s.half)));
  const low = Math.max(...ys(band, 'max'));
  const strapTop = Math.min(...ys(straps, 'min'));
  const strapLow = Math.max(...ys(straps, 'max'));
  for (const card of ['py-first-goal-pic', 'py-reward-goal-pic']) {
    const frame = new RegExp(`\\.${card} \\{[^}]*height: ([\\d.]+)px`).exec(css);
    const pic = new RegExp(`\\.${card} svg \\{ width: ([\\d.]+)px; margin-top: ([\\d.]+)px; \\}`).exec(css);
    assert.ok(frame && pic, card);
    const seen = gy + ((Number(frame[1]) - Number(pic[2])) * gw) / Number(pic[1]);   // the lowest line the frame shows
    assert.ok(seen - low >= 4, `${card}: the whole band and its knot show (${(seen - low).toFixed(1)} units above the cut)`);
    assert.ok((seen - strapTop) / (strapLow - strapTop) >= 0.6, `${card}: most of each strap shows (${Math.round((100 * (seen - strapTop)) / (strapLow - strapTop))}%)`);
  }
});

test('the scarf sits low on the neck: under the open beak, over the shirt clear of "Gym", its tail hanging behind the right flipper', () => {
  const html = A.penguFigure({ ...PLAIN, scarf: true }, { pose: 'stand' }).html;
  const scarf = shapes(group(html, 'py-scarf'), 200);
  const beak = shapes(group(html, 'py-beak'), 200).filter((s) => !s.clip);
  const word = shapes(group(html, 'py-gym'), 200).filter((s) => s.d && s.d.startsWith('M-15.7'));
  assert.equal(word.length, 1, '"Gym"');
  const gap = (upper, lower) => { let g = Infinity; for (const [x, v] of upper) if (lower.has(x)) g = Math.min(g, lower.get(x) - v); return g; };
  const underBeak = gap(columns(beak, 'max'), columns(scarf, 'min'));
  const overGym = gap(columns(scarf, 'max'), columns(word, 'min'));
  assert.ok(underBeak >= 2, `under the open beak (${underBeak.toFixed(1)} units below its ink)`);
  assert.ok(overGym >= 3, `above "Gym" (${overGym.toFixed(1)} units above the word)`);
  const tail = scarf.filter((s) => s.in.includes('py-scarf-tail')).flatMap((s) => s.pts);
  assert.ok(tail.length, 'the tail, in its own group');
  assert.ok(Math.min(...tail.map((p) => p[0])) > 130, 'the tail hangs on the right');
  assert.ok(html.indexOf('class="py-scarf-tail"') < html.indexOf('class="py-flipper-r"'), 'drawn before the right flipper, so it tucks behind it');
});

test('the lamp base fits the egg: the glow behind Pengu has faded out by Pengu\'s edges, so it never washes over the train beside it, and the dish is a little wider than the body', () => {
  const html = A.penguFigure(PLAIN, { pose: 'stand', base: true }).html;
  const halo = /<ellipse class="py-halo" cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="url\(#(pg\d+)-halo\)"\/>/.exec(html);
  assert.ok(halo, 'the glow, an oval');
  const [cx, cy, rx, ry] = halo.slice(1, 5).map(Number);
  const grad = new RegExp(`<radialGradient id="${halo[5]}-halo"[^>]*>(.*?)</radialGradient>`).exec(html);
  const stops = [...grad[1].matchAll(/offset="([\d.]+)"[^>]*stop-opacity="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const glow = (x, y) => {
    const t = Math.hypot((x - cx) / rx, (y - cy) / ry);
    if (t >= stops[stops.length - 1][0]) return 0;
    const k = stops.findIndex((s) => s[0] >= t);
    if (k <= 0) return stops[0][1];
    const [[t0, a0], [t1, a1]] = [stops[k - 1], stops[k]];
    return a0 + ((a1 - a0) * (t - t0)) / (t1 - t0);
  };
  // What covers the glow: the body with its outline, both flippers, and the dish (its opening and its front).
  const body = points(bodyPath(html), 48);
  const flips = shapes(group(html, 'py-flipper-l') + group(html, 'py-flipper-r'), 48).map((s) => s.pts);
  const dish = /<ellipse cx="100" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#5E3414"\/>/.exec(html).slice(1).map(Number);
  const covered = (x, y) => inside([x, y], body) || distTo([x, y], body) <= 2.7 || flips.some((f) => inside([x, y], f))
    || (((x - 100) / dish[1]) ** 2 + ((y - dish[0]) / dish[2]) ** 2 <= 1) || (y >= dish[0] && Math.abs(x - 100) <= dish[1]);
  let most = 0; let at = null; let area = 0;
  for (let y = cy - ry; y <= cy + ry; y += 0.5) for (let x = cx - rx; x <= cx + rx; x += 0.5) {
    const a = glow(x, y);
    if (a > 0.02 && !covered(x, y)) { area += 0.25; if (a > most) { most = a; at = [x, y]; } }
  }
  assert.ok(most <= 0.2, `outside Pengu the glow is ${most.toFixed(2)} at most (at ${at && at.map((v) => v.toFixed(1))}), a soft edge`);
  assert.ok(area <= 1600, `and it shows over ${Math.round(area)} square units around Pengu, a thin rim, not a haze`);
  // The dish: its drawing is 100 wide, placed by its group's transform; the body is 116.6 wide.
  const fit = /<g transform="translate\(100 0\) scale\(([\d.]+) 1\.65289\) translate\(-60\.5 0\)">/.exec(html);
  assert.ok(fit, 'the dish, centred under Pengu');
  const b = box(bodyPath(html));
  const wide = 100 * Number(fit[1]);
  assert.ok(Math.abs(wide - 2 * dish[1]) < 0.01, 'its opening as wide as its front');
  assert.ok(wide > b.w + 5.4 && wide <= b.w * 1.12, `a little wider than the body (${wide.toFixed(1)} for ${b.w.toFixed(1)})`);
});

test('the reward face is Pengu happy in the same two tones: smooth pink head, white face mask, matching happy eyes, blush and the big open orange beak', () => {
  const face = A.faceFigure('', PLAIN).html;
  assert.match(face, /fill="#F7BFDF"/);
  assert.match(face, /<g class="py-inner" fill="#FFFFFF" clip-path="url\(#pf\d+-dome\)"><path class="py-face-front" d="[^"]+" transform="[^"]+"\/><\/g>/, 'Pengu\'s white face mask, kept inside the dome');
  assert.doesNotMatch(face, /fill="#2B2628" fill-opacity/, 'a smooth head: no feathers');
  assert.match(face, new RegExp(`fill="${ORANGE}" stroke="#2B2628"`), 'the orange bill, outlined');
  assert.match(face, /fill="#A8434B"\/><path d="[^"]+" fill="#F2646B" clip-path="url\(#pf\d+-mouth\)"\/>/, 'open, with the tongue inside the mouth');
  const arcs = [...face.matchAll(/<path d="M([\d.]+) [\d.]+Q[\d.]+ [\d.]+ ([\d.]+) [\d.]+" fill="none" stroke="#2B2628"/g)].map((m) => (Number(m[2]) - Number(m[1])).toFixed(1));
  assert.equal(arcs.length, 2);
  assert.equal(arcs[0], arcs[1], 'the happy eyes match: the same width');
  assert.equal((face.match(/fill="none"/g) || []).length, 4, 'the only lines are the head\'s outline, the two eyes and the open mouth\'s edge: no separate smile');
  assert.equal((group(face, 'py-blush').match(/fill="#F27FA8"/g) || []).length, 6, 'the same blush as Pengu: two cheeks, three flat steps');
  assert.doesNotMatch(face, /Gradient/, 'no gradient');
});

test('the static copies of Pengu (favicon, 404, privacy) are the same drawing, and the tab-bar glyph marks the belly with one line', () => {
  for (const file of ['favicon.svg', '404.html', 'privacy.html']) {
    const page = read(file);
    assert.match(page, /<g class="py-body"><path d="M100 47\.5C/, `${file}: the egg`);
    assert.equal((page.match(/<ellipse cx="[\d.]+" cy="90\.6" rx="8\.7" ry="11\.3" fill="#2B2628"\/>/g) || []).length, 2, `${file}: the matching oval eyes`);
    assert.match(page, /class="py-blush"/, `${file}: the blush`);
    assert.match(page, /class="py-inner" fill="#FFFFFF"/, `${file}: the white face mask and belly`);
    assert.match(page, new RegExp(`fill="${ORANGE}"`), `${file}: the orange beak`);
    assert.doesNotMatch(page, /py-tuft/, `${file}: no tuft`);
    assert.doesNotMatch(page, /<circle cx="[\d.]+" cy="[\d.]+" r="5\.5" fill="#2B2628"\/>|stroke-width="1\.8"\/><circle|M177\.2 77\.5|#E5532F/, `${file}: no old dot or ringed eye, no old trace or jaw`);
  }
  for (const file of ['favicon.svg', 'privacy.html']) assert.match(read(file), /viewBox="44 19 112 119\.4"/, `${file}: the bust's head crop`);
  const tab = /<symbol id="i-pengu"[^]*?<\/symbol>/.exec(read('clearhealth-pengu.html'))[0];
  const eyes = [...tab.matchAll(/<ellipse cx="[\d.]+" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="currentColor"/g)].map((m) => m.slice(1).join());
  assert.equal(eyes.length, 2, 'the tab glyph has two oval eyes');
  assert.equal(eyes[0], eyes[1], 'and they match');
  assert.doesNotMatch(tab, /stroke-opacity/, 'no feather strokes');
  assert.equal((tab.match(/<path d="M8\.5 14\.9C[^"]*" stroke-width="1\.1"\/>/g) || []).length, 1, 'one belly line, the only two-tone mark at 24px (no face-mask line)');
});
