// Every bug that reached a review, pinned as the property that failed, so it cannot come back in another
// form. Each names the commit or round it came from. (The goal-card scarf, the shirt margin and the lamp
// halo are pinned in pengu-art.test.mjs; this file adds the rest.) Run with: node --test "site/tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const SITE = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, SITE), 'utf8');
const css = read('pengu.css');
const rule = (sel) => { const m = new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(css); return m ? m[1] : null; };
const zOf = (sel) => { const r = rule(sel); const m = r && /z-index: (-?\d+)/.exec(r); return m ? Number(m[1]) : null; };
const sw = read('sw.js');
const SHELL = [...sw.slice(sw.indexOf('const SHELL'), sw.indexOf('];', sw.indexOf('const SHELL'))).matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('R-01 (9f8a2ba) finished stops stay in view: the rail is drawn over the train and the stations over both, inside the route\'s own stacking, which ends at its bottom edge', () => {
  const train = zOf('.py-train'); const rail = zOf('.py-rail, .py-rail-done'); const stops = zOf('.py-route');
  assert.ok(train !== null && rail !== null && stops !== null, 'all three layers set a z-index');
  assert.ok(train < rail && rail < stops, `train ${train} < rail ${rail} < stations ${stops}`);
  const wrap = rule('.py-route-wrap');
  assert.match(wrap, /isolation: isolate/, 'the route stacks among itself, never over the buttons below');
  assert.match(wrap, /position: relative/);
  assert.match(rule('.py-route'), /bottom: 0/, 'the stations\' box ends at the route\'s bottom edge');
});

test('R-02 (soft-3D round) a picture never swallows the swipe that closes its sheet: the pictures sheets show ignore the pointer, and the swipe starts anywhere but a control', () => {
  // The modules that fill sheets (the reward, tip, invite, week and window sheets) draw no pictures of their
  // own: every <img> in a sheet is a soft-3D panel from soft3d.js. (The postcard preview is a picture on the
  // History page, not in a sheet, so it keeps the pointer: a long press can still save it.)
  for (const f of ['route.js', 'window.js', 'invite.js', 'story.js']) assert.doesNotMatch(read(`js/pengyu/${f}`), /h\('img'/, `${f} makes no picture of its own`);
  const soft3d = [...read('js/pengyu/soft3d.js').matchAll(/h\('img', \{ class: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(soft3d, ['py-3d-img']);
  assert.match(rule('.py-3d-img') || '', /pointer-events: none/, 'the soft-3D picture lets the drag through to its sheet');
  const route = read('js/pengyu/route.js');
  assert.match(route, /openSheet\('py-reward'[\s\S]*soft3dPanel\('celebrating', 'py-reward-3d'\)/, 'the reward sheet\'s picture is a soft-3D panel');
  assert.match(route, /panel\.addEventListener\('pointerdown', \(e\) => \{ if \(e\.target\.closest\('button, a, input, textarea'\) \|\| panel\.scrollTop > 0\) return;/, 'only a control (or a scrolled sheet) opts out of the swipe');
});

test('R-03 (soft-3D round) nothing unused creeps into the offline set: every kept picture is one the app shows', () => {
  const sources = [...readdirSync(new URL('js/pengyu/', SITE)).map((f) => read(`js/pengyu/${f}`)), read('js/main.js'), css, read('clearhealth-pengu.html'), read('manifest.webmanifest'), read('privacy.html'), read('404.html')].join('\n');
  for (const path of SHELL.filter((p) => /\.(webp|png|jpg|svg)$/.test(p))) {
    assert.ok(sources.includes(path) || sources.includes(path.split('/').pop()), `${path} is kept offline but nothing shows it`);
  }
  assert.ok(!SHELL.some((p) => p.includes('hero-3d')), 'the unused hero render stays out');
});

test('R-04 (soft-3D round) a zip deploy carries every file the offline set needs, so the worker can always install', () => {
  const py = readFileSync(new URL('../tools/package-pengu-site.py', SITE), 'utf8');
  const files = [...py.slice(py.indexOf('for name in ['), py.indexOf(']:', py.indexOf('for name in ['))).matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const dirs = [...py.matchAll(/shutil\.copytree\(SITE \/ '([^']+)'/g)].map((m) => m[1]);
  const singles = [...py.matchAll(/shutil\.copy\(SITE \/ '([^']+)', dest \/ '([^']+)'\)/g)].map((m) => m[2]);
  const shipped = (p) => p === './' ? singles.includes('index.html') : files.includes(p) || singles.includes(p) || dirs.includes(p.split('/')[0]);
  assert.ok(dirs.includes('assets'), 'the pictures folder');
  for (const p of SHELL) assert.ok(shipped(p), `${p} is in the offline set but not in the zip`);
});

test('R-05 (depot ring) the start ring never covers the engine\'s face: at the depot, for both trains, at every hero size and ring size in pengu.css', async () => {
  // At the depot the engine's nose stops on the depot ring's centre (I-09), so the ring always overlaps the
  // engine's front; it must stay clear of the face (eyes, shine, cheeks, smile). Exact geometry in the
  // picture's own units. Every later stop (the depot ring behind the train, each station ring at the nose)
  // is measured in the browser at five sizes, 2 to 4 stations, both trains (Phase A report: 0 of 120
  // states touch the face; nearest 3.3px, at 320px, plain train, station 1). This geometry matches the
  // browser to 0.01px (first visit: 1.60 / 3.75 / 8.44px here, 1.59 / 3.75 / 8.44px measured at 320, 375 and
  // 390px); the nearest case is 1.3px, the extra car with 2 or 3 stations below 360px.
  const A = await import('../js/pengyu/art.js');
  globalThis.document = globalThis.document || { createElementNS: () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; }, querySelector: () => null, classList: { add() {}, contains: () => false } }) };
  // Which ring sizes go with which picture sizes: below 360px wide the rings are at most the narrow
  // block's size (30px today), so a narrow picture never meets the larger rings of wider screens.
  const blocks = [];
  for (let i = css.indexOf('@media'); i >= 0; i = css.indexOf('@media', i + 1)) {
    const open = css.indexOf('{', i); let depth = 1; let j = open + 1;
    for (; depth; j++) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; }
    blocks.push({ query: css.slice(i, open), body: css.slice(open + 1, j - 1) });
  }
  const thsIn = (text) => [...text.matchAll(/\.py-route-wrap[^{]*\{[^}]*--th: (\d+)px/g)].map((m) => Number(m[1]));
  const ringsIn = (text) => [...text.matchAll(/--ring: (\d+)px/g)].map((m) => Number(m[1]));
  const narrow = blocks.filter((b) => /max-width: 3[0-5]\dpx/.test(b.query));
  const narrowRing = Math.max(...narrow.flatMap((b) => ringsIn(b.body)));
  const narrowThs = new Set(narrow.flatMap((b) => thsIn(b.body)));
  const rings = [...new Set(ringsIn(css))];
  const ths = [...new Set(thsIn(css))];
  assert.ok(ths.length >= 6 && rings.length >= 4 && narrowThs.size >= 2 && Number.isFinite(narrowRing), `${ths} / ${rings} / ${narrowRing}`);
  let checked = 0; let nearest = Infinity;
  for (const car of [false, true]) {
    const svg = A.heroFigure({ hat: null, scarf: false, backpack: false, outfit: false, decal: null, paint: 'navy', headlamp: false, car });
    const [vx, vy, vw, vh] = svg.attrs.viewBox.split(' ').map(Number);
    const face = /<g class="py-train-face">(.*?)<\/g>/.exec(svg.html)[1];
    const boxes = [];
    for (const m of face.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)) { const [x, y, r] = m.slice(1).map(Number); boxes.push([x - r, y - r, x + r, y + r]); }
    for (const m of face.matchAll(/<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/g)) { const [x, y, rx, ry] = m.slice(1).map(Number); boxes.push([x - rx, y - ry, x + rx, y + ry]); }
    const smile = /<path d="M([\d.]+) ([\d.]+)Q([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"[^>]*stroke-width="([\d.]+)"/.exec(face);
    assert.ok(boxes.length >= 8 && smile, 'eyes, shine, cheeks and smile found');
    const [x1, y1, qx, qy, x2, y2, sw] = smile.slice(1).map(Number);
    boxes.push([Math.min(x1, x2, qx) - sw / 2, Math.min(y1, y2, qy) - sw / 2, Math.max(x1, x2, qx) + sw / 2, Math.max(y1, y2, qy) + sw / 2]);
    const front = car ? A.TRAIN_SHAPE.car.front : A.TRAIN_SHAPE.plain.front;
    for (const th of ths) for (const ring of rings.filter((r) => !narrowThs.has(th) || r <= narrowRing)) {
      const k = th / vh;                                       // px per unit
      const cx = vx + front * vw, cy = vy + (th * 0.9895) / k;  // the ring's centre: on the nose, on the rail
      const r = (ring * 16.8 / 40) / k;                         // the ring's outer edge (r 15.6 + half its 2.4 line, of 40)
      for (const [l, t, rr, b] of boxes) {
        const dx = Math.max(l - cx, 0, cx - rr), dy = Math.max(t - cy, 0, cy - b);
        const gap = (Math.hypot(dx, dy) - r) * k;               // px between the ring and this part of the face
        nearest = Math.min(nearest, gap);
        assert.ok(gap >= 1, `${car ? 'car' : 'plain'} --th ${th}px, ring ${ring}px: the depot ring reaches the face (${gap.toFixed(1)}px)`);
      }
      checked++;
    }
  }
  assert.ok(checked >= 16, `${checked} combinations`);
  assert.ok(nearest >= 1, `nearest ${nearest.toFixed(1)}px`);
});
