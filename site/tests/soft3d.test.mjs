// Soft-3D Pengu (Dec 8, 2026): two of the approved renders, shown only as large, still pictures in fixed
// framed boxes, each in its own place: Pengu resting on a rest day (portrait) and cheering on the reward
// sheet (square, so both raised flippers show whole). The hero render stays in the folder but has no place
// in the app, so it is not listed or kept offline. They are local WebP files, resized copies at about twice
// the size they are shown at, whose stated width and height match the files, so nothing shifts while they load. Everywhere Pengu is functional (the train cab, gear and paint previews,
// the avatar, toasts, view heads, the window, the glyph and the icons) the SVG drawing stays, and no
// soft-3D Pengu is ever on screen under 120px. Run with: node --test "site/tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { freshApp, at, plan, logOn } from './helpers.mjs';

const SITE = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, SITE), 'utf8');
// Head to feet, Pengu's share of each render's height (measured Dec 8 on the resized files, against the
// render's background).
const PENGU_SHARE = { celebrating: 0.925, resting: 0.945 };

// A WebP file's own size, from its header (VP8X, VP8L or VP8).
function webpSize(buf) {
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  if (chunk === 'VP8L') { const b = buf.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >>> 14) & 0x3fff)]; }
  return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
}

// Enough of a DOM for h(): elements that keep their attributes and children.
globalThis.document = {
  createElement: (tag) => ({
    tag, attrs: {}, kids: [],
    setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener() {},
    append(...k) { this.kids.push(...k); },
  }),
};
const { SOFT3D, restDay, soft3dPanel } = await import('../js/pengyu/soft3d.js');
const { GYM_MIN_PX } = await import('../js/pengyu/art.js');

test('the two shown soft-3D pictures are small local WebP files with clean names, at the sizes the code gives the browser', () => {
  assert.deepEqual(readdirSync(new URL('assets/pengu-3d/', SITE)).sort(), ['pengu-celebrating-3d.webp', 'pengu-hero-3d.webp', 'pengu-resting-3d.webp'], 'the hero render stays in the folder for later');
  assert.deepEqual(Object.keys(SOFT3D).sort(), ['celebrating', 'resting'], 'only the pictures the app shows are listed');
  // About twice the size each is drawn at (pengu.css): 3:2 like the renders, so each crop is unchanged, and
  // tall enough for a 2x screen. Cheer: a 140px square, 135px inside the frame, so the picture is drawn
  // 202.5x135 and its file is 420x280. Rest: 168x210, 205px inside, drawn 307.5x205; its file is 630x420.
  assert.deepEqual([SOFT3D.celebrating.width, SOFT3D.celebrating.height], [420, 280]);
  assert.deepEqual([SOFT3D.resting.width, SOFT3D.resting.height], [630, 420]);
  for (const [kind, p] of Object.entries(SOFT3D)) {
    assert.equal(p.src, `assets/pengu-3d/pengu-${kind}-3d.webp`, 'a local file in the asset folder');
    assert.deepEqual(webpSize(readFileSync(new URL(p.src, SITE))), [p.width, p.height], `${p.src}: the stated width and height are the file's own`);
    assert.match(p.alt, /^Pengu.{20,}\.$/, `${kind}: alt text that says what the picture shows`);
    assert.ok(readFileSync(new URL(p.src, SITE)).length < 40_000, `${p.src}: a small file, so the app loads fast`);
  }
});

test('a rest day is a planned week, today unplanned and nothing logged yet: only then does Pengu rest', async () => {
  // Week of Monday Oct 26, 2026: Tuesday, Thursday and Saturday planned.
  const S = await freshApp('2026-10-26T08:00');
  assert.equal(S.logPreview().kind, 'no-plan');
  assert.equal(restDay(S), false, 'no plan yet: Today asks for one instead');
  plan(S, ['2026-10-27', '2026-10-29', '2026-10-31']);
  at(S, '2026-10-26T18:00');
  assert.equal(S.logPreview().kind, 'moved');
  assert.equal(restDay(S), true, 'Monday is not planned: a rest day');
  at(S, '2026-10-27T09:00');
  assert.equal(S.logPreview().kind, 'planned');
  assert.equal(restDay(S), false, 'Tuesday is planned');
  logOn(S, '2026-10-27');
  assert.equal(S.logPreview().kind, 'logged');
  assert.equal(restDay(S), false, 'Tuesday, done: the reward, not a rest');
  logOn(S, '2026-10-29');
  logOn(S, '2026-10-31');
  at(S, '2026-11-01T10:00');
  assert.equal(S.logPreview().kind, 'extra');
  assert.equal(restDay(S), true, 'every station done, Sunday unplanned: a rest day');
});

test('each picture has one place: resting closes a rest day, cheering sits beside Nice, and the hero is not shown', () => {
  const route = read('js/pengyu/route.js');
  assert.match(route, /const restPic = r && !ahead && restDay\(S\) \? soft3dPanel\('resting', 'py-rest-3d', \{ lazy: true \}\) : null;/);
  assert.match(route, /\[streakChip, route, daysButton\(\), countDiv, beginBtn, changeP, captionP, onwardDiv, restPic\]/, 'last on the stage: nothing above it moves');
  const reward = route.slice(route.indexOf('function openReward('), route.indexOf('function openTip('));
  assert.match(reward, /h\('div', \{ class: 'py-reward-act' \},\s*h\('button', \{ class: 'btn glass-coral py-reward-ok', type: 'button', onclick: \(\) => close\(\) \}, 'Nice'\),\s*soft3dPanel\('celebrating', 'py-reward-3d'\)\)/);
  for (const file of readdirSync(new URL('js/pengyu/', SITE))) {
    const uses = [...read(`js/pengyu/${file}`).matchAll(/soft3dPanel\('(\w+)'/g)].map((m) => m[1]).sort();
    const want = file === 'route.js' ? ['celebrating', 'resting'] : [];
    assert.deepEqual(uses, want, `${file}: ${want.join(' and ') || 'no soft-3D picture'}`);
  }
  // The panel: a figure with one picture, its alt text and its own size; only the rest picture, usually
  // below the fold, loads lazily.
  const rest = soft3dPanel('resting', 'py-rest-3d', { lazy: true });
  assert.equal(rest.tag, 'figure');
  assert.equal(rest.attrs.class, 'py-3d is-resting py-rest-3d');
  const [img] = rest.kids;
  assert.deepEqual({ ...img.attrs }, { class: 'py-3d-img', src: SOFT3D.resting.src, width: '630', height: '420', alt: SOFT3D.resting.alt, decoding: 'async', loading: 'lazy' });
  assert.equal(soft3dPanel('celebrating', 'py-reward-3d').kids[0].attrs.loading, undefined, 'the reward picture is in view as the sheet rises');
});

test('Pengu stays the SVG drawing wherever it works, and a soft-3D Pengu is never under 120px', () => {
  assert.equal(GYM_MIN_PX, 120);
  const kept = {
    'js/pengyu/route.js': ['heroFigure(look, { night: night() })', "penguFigure(S.lookWith(f.item.id), { pose: 'goal' })", "gear ? penguFigure(S.lookWith(g.item.id), { pose: 'goal' }) : trainFigure(S.lookWith(g.item.id), { rider: false })",
      "h('div', { class: 'py-reward-face' }, faceArt())", "penguFigure(look, { pose: 'bust' })", "penguFigure(S.look(), { cls: 'py-toast-art', pose: 'bust' })"],
    'js/pengyu/window.js': ["penguFigure(look, { cls: 'py-win-pengu', pose: 'bust', mood: 'rest' })"],
    'js/pengyu/shop.js': ["sceneFigure(shown, 'py-scene', { night: night() })", "penguFigure(S.lookWith(item.id, look), { cls: 'py-next-pengu', pose: 'stand' })"],
    'js/pengyu/history.js': ["penguFigure(S.look(), { cls: 'py-postcard-pengu', pose: 'bust' })", "penguFigure(S.look(), { cls: 'py-head-art', pose: 'bust' })"],
    'js/pengyu/app.js': ["penguFigure(S.look(), { cls: 'py-head-art', pose: 'bust' })"],
    'js/pengyu/plan.js': ["penguFigure(S.look(), { cls: 'py-head-art', pose: 'bust' })"],
  };
  for (const [file, calls] of Object.entries(kept)) for (const call of calls) assert.ok(read(file).includes(call), `${file} still draws ${call}`);
  for (const file of readdirSync(new URL('js/pengyu/', SITE))) {
    if (!['route.js', 'soft3d.js'].includes(file)) assert.doesNotMatch(read(`js/pengyu/${file}`), /soft3d/, `${file} uses the SVG Pengu only`);
  }
  // Every frame is a fixed box the picture covers: cropped, never stretched. Each placement is set once,
  // outside any media query, so no screen size makes it smaller.
  const css = read('pengu.css');
  const esc = (sel) => sel.replace(/\./g, '\\.');
  const rule = (sel) => {
    const found = [...css.matchAll(new RegExp(`^${esc(sel)} \\{([^}]*)\\}`, 'gm'))];
    assert.equal(found.length, 1, `${sel} has one rule of its own`);
    return found[0][1];
  };
  const once = (sel) => {
    assert.equal(css.match(new RegExp(`${esc(sel)}(?![\\w-])`, 'g')).length, 1, `${sel} is set once, outside any media query`);
    return rule(sel);
  };
  const frame = rule('.py-3d');
  assert.match(frame, /aspect-ratio: 4 \/ 5;/, 'portrait by default: the rest picture');
  assert.match(rule('.py-3d.is-celebrating'), /aspect-ratio: 1 \/ 1;/, 'the cheer is square, so both raised flippers show whole');
  assert.match(frame, /overflow: hidden;/);
  assert.match(rule('.py-3d-img'), /width: 100%; height: 100%; object-fit: cover;/);
  assert.match(rule('.py-3d-img'), /pointer-events: none;/, 'a drag that starts on the picture still swipes the sheet closed');
  const border = 2 * Number(/border: ([\d.]+)px solid/.exec(frame)[1]);
  const px = (decl, name) => Number(new RegExp(`(?:^|[ ;])${name}: (\\d+)px`).exec(decl)[1]);
  const heights = {
    resting: px(once('.py-rest-3d'), 'width') * 5 / 4,
    celebrating: px(once('.py-reward-3d'), 'height'),
  };
  for (const [kind, height] of Object.entries(heights)) {
    const pengu = (height - border) * PENGU_SHARE[kind];
    assert.ok(pengu >= GYM_MIN_PX, `${kind}: Pengu stands ${pengu.toFixed(1)}px, at least ${GYM_MIN_PX}px`);
  }
});

test('the pictures change no game logic: they read one thing from Today and import only the DOM helper', () => {
  const src = read('js/pengyu/soft3d.js');
  assert.deepEqual([...src.matchAll(/^import .* from '(.+)';$/gm)].map((m) => m[1]), ['./ui.js'], 'no state, Fish, prices or routes imported');
  assert.deepEqual([...src.matchAll(/\bS\.(\w+)/g)].map((m) => m[1]), ['logPreview'], 'it only reads the Begin state Today already shows');
  assert.doesNotMatch(src, /logWorkout|createPlan|unlock|buy|fish|save\(/i, 'it changes nothing');
});
