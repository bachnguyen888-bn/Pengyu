// Pengu and the train. Pengu is drawn from the founder's pencil drawing (Pengu art spec, Nov 14 2026):
// one plump pink egg in a wobbly ink outline, a sketchy swept tuft, two eyes that do not match, a small
// coral beak, uneven flippers, dumbbells and "Gym Lover" on the belly. Flat fills only: the hand-drawn
// feel comes from the shapes, never from shading. The hero is from the drawing; the celebrating and
// resting moods and the gear are derived from it until the founder draws them.
// Every part is its own <g>, so motion.js can hop, wave and flutter it. The art is decorative: screen
// readers skip it, and the text around it says what is shown.

import { softRect, rng, ring } from './ink.js';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;
const INK_P = '#2B2628';
const PINK = '#F7BFDF';    // --pengu
const CORAL = '#FF6B4A';
const f1 = (n) => Math.round(n * 10) / 10;

// ---------- Pengu, in the spec's 200 × 240 space: the egg runs from x 25 to 175 and y 25 to 215 ----------
// A closed pencil loop through points (Catmull-Rom, as cubic Béziers).
function loop(pts) {
  const n = pts.length;
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]; const p1 = pts[i]; const p2 = pts[(i + 1) % n]; const p3 = pts[(i + 2) % n];
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return `${d}Z`;
}
// The body: one egg, a little wider at the shoulders than at the feet, with a barely visible wobble
// (seeded, so every visit draws the same pencil line).
const EGG = (() => {
  const r = rng(14);
  return loop(Array.from({ length: 16 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 16) * Math.PI * 2;
    const s = Math.sin(a); const c = Math.cos(a);
    const j = () => (r() * 2 - 1) * 1.2;
    return [100 + 75 * c * (s > 0 ? 1 - 0.2 * s * s : 1) + j(), 119 + (s < 0 ? 94 : 96) * s + j()];
  }));
})();
const o = (w = 3) => `stroke="${INK_P}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

// Flippers are not mirror images: the left one is long and reaches out, the right one is short and tucked.
const FLIPPERS = {
  hero: ['M34 106C22 112 8 132 5 150C4 158 12 160 18 154C28 144 36 134 38 128Z', 'M166 108C176 112 186 124 187 136C187 143 180 144 175 139C170 134 166 130 164 126Z'],
  cheer: ['M36 118C24 112 8 88 4 68C3 60 11 57 16 64C24 78 32 90 38 100Z', 'M164 118C176 110 190 92 194 74C195 66 187 64 183 70C176 84 170 94 163 102Z'],
  rest: ['M32 112C24 118 20 132 22 142C23 148 30 148 33 142C36 134 37 124 36 116Z', 'M168 112C176 118 180 131 178 141C177 147 170 147 167 141C164 134 163 124 164 116Z'],
};
const flipper = (side, d) => `<g class="py-flipper-${side}"><path d="${d}" fill="${PINK}" ${o()}/></g>`;

// The tuft: dark feathers swept across the forehead from the upper left, ending just above the right
// eye. A ragged fringe with loose diagonal pencil strokes, clipped to the head: never a smooth cap.
const tuft = (id) => `
  <g class="py-tuft" clip-path="url(#${id}-egg)">
    <path d="M14 72L30 65L40 72L52 61L62 70L76 60L88 69L102 61L112 71L124 65L134 77L146 62L172 50V8H14Z" fill="${INK_P}" fill-opacity=".55"/>
    <path d="M47 39l13 15M68 31l15 17M91 28l15 19M114 33l13 18M134 43l8 12" fill="none" stroke="${INK_P}" stroke-width="1.5" stroke-linecap="round"/>
  </g>`;

// The eyes do not match, and must not: a bigger filled dot on the left, a smaller ringed one on the right.
const EYES = {
  hero: [`<circle cx="72" cy="87" r="5.5" fill="${INK_P}"/>`, `<circle cx="129" cy="85" r="3.4" fill="${PINK}" stroke="${INK_P}" stroke-width="1.8"/><circle cx="129.3" cy="85.3" r="1.2" fill="${INK_P}"/>`],
  cheer: [`<path d="M64 90Q72 79 80 89" fill="none" ${o(3)}/>`, `<path d="M123 87Q129 80 135 86" fill="none" ${o(2.4)}/>`],
  rest: [`<path d="M64 86Q72 93 80 87" fill="none" ${o(3)}/>`, `<path d="M123 85Q129 90 135 85" fill="none" ${o(2.4)}/>`],
};
const BEAK = {
  hero: `<path d="M92 97Q100 93.5 108 97Q105 105 100 107.5Q95 105 92 97Z" fill="${CORAL}" ${o(2)}/><path d="M91 111Q100 117 110 110.5" fill="none" ${o(2)}/>`,
  cheer: `<path d="M93 102Q100 104 107 102Q105 113 100 114.5Q95 113 93 102Z" fill="#E5532F" ${o(2)}/><path d="M91 96Q100 92 109 96Q106 101.5 100 103Q94 101.5 91 96Z" fill="${CORAL}" ${o(2)}/>`,
  rest: `<path d="M92 97Q100 93.5 108 97Q105 105 100 107.5Q95 105 92 97Z" fill="${CORAL}" ${o(2)}/><path d="M94 111.5Q100 115 107 111" fill="none" ${o(2)}/>`,
};
const FEET = `<ellipse cx="80" cy="214" rx="10" ry="4.2" fill="${INK_P}"/><ellipse cx="121" cy="215" rx="10" ry="4" fill="${INK_P}"/>`;
const dumbbell = (x1, y1, x2, y2, r, w) => `<path d="M${x1} ${y1}L${x2} ${y2}" ${o(w)}/><circle cx="${x1}" cy="${y1}" r="${r}" fill="${INK_P}"/><circle cx="${x2}" cy="${y2}" r="${r}" fill="${INK_P}"/>`;
// The gym signature. Drawn only where Pengu stands 120px tall or more: tiny unreadable words look
// broken, and a clean small Pengu looks intentional. Rubik is the app font; no script font is added.
const FONT = 'Rubik, ui-rounded, system-ui, sans-serif';
const GYM = `
  <g class="py-gym">
    <text x="100" y="154" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="20" fill="${INK_P}" transform="rotate(-2 100 148)">Gym</text>
    <text x="101" y="177" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="20" fill="${INK_P}" transform="rotate(1.5 101 171)">Lover</text>
    ${dumbbell(135.5, 152.6, 150.5, 147, 3.2, 2.4)}
    <path d="M99.5 191q2.2 3 .4 6.2" fill="none" ${o(1.5)}/>
  </g>`;
const GYM_BELL = `<g class="py-gym-bell">${dumbbell(6, 175, 31, 167, 4.5, 3)}</g>`;
const SLEEP = `<path d="M150 34h9l-9 10h9M166 18h6.5l-6.5 7.4h6.5" fill="none" ${o(2)}/>`;

// ---------- Gear, derived from the hero (no reference drawing yet): flat fills in the same ink line ----------
const backpack = () => `
  <g class="py-backpack">
    <path d="${softRect(13, 98, 174, 104, 18, { seed: 51, amp: 1.2 })}" fill="#8A4E22" ${o(2.5)}/>
    <path d="${softRect(13, 98, 174, 22, 10, { seed: 52, amp: 0.8 })}" fill="#B8763A" ${o(2)}/>
  </g>`;
const STRAPS = `
  <g class="py-straps">
    <path d="M40 97C36 116 37 140 44 160L54 157C48 138 47 118 50 98Z" fill="#B8763A" ${o(2)}/>
    <path d="M160 97C164 116 163 140 156 160L146 157C152 138 153 118 150 98Z" fill="#B8763A" ${o(2)}/>
  </g>`;
const jacket = (id) => `
  <g class="py-outfit">
    <g clip-path="url(#${id}-egg)">
      <path d="M18 131L60 137L67 160L61 181L59 222L18 222Z" fill="#2F3A52" ${o(2)}/>
      <path d="M182 131L140 137L133 160L139 181L141 222L182 222Z" fill="#2F3A52" ${o(2)}/>
      <path d="M57 139L63.5 160L57.5 181L55.5 220M143 139L136.5 160L142.5 181L144.5 220" fill="none" stroke="#E9A825" stroke-width="3" stroke-linejoin="round"/>
    </g>
    <circle cx="48" cy="162" r="4.2" fill="#E9A825" ${o(1.4)}/><circle cx="46" cy="186" r="4.2" fill="#E9A825" ${o(1.4)}/>
    <circle cx="152" cy="162" r="4.2" fill="#E9A825" ${o(1.4)}/><circle cx="154" cy="186" r="4.2" fill="#E9A825" ${o(1.4)}/>
  </g>`;
// The scarf: coral, wrapped around the neck, with one tail that lags behind (its own group).
const SCARF_BAND = `
  <path d="M23 111Q100 132 177 109L176.5 125Q100 148 24 127Z" fill="${CORAL}" ${o(2.5)}/>
  <path d="M30 120Q100 141 171 118" fill="none" stroke="#FFB199" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="7 4.5"/>`;
const SCARF_TAIL = `
  <g class="py-scarf-tail">
    <path d="M52 131C50 146 53 158 49 172L63 174.5C66 160 63 148 66 135Z" fill="${CORAL}" ${o(2.5)}/>
    <path d="M52.5 178l-.6 6M57 179l.2 6.4M61.6 179.5l1 5.8" fill="none" stroke="#E5532F" stroke-width="2.2" stroke-linecap="round"/>
  </g>`;
// Riding, the tail streams back out of the cab window.
const SCARF_WIND = `
  <g class="py-scarf-tail is-wind">
    <path d="M32 120C12 112 -6 124 -28 108L-24 131C-4 140 14 133 32 137Z" fill="${CORAL}" ${o(2.5)}/>
  </g>`;
const SCARF_KNOT = `<ellipse cx="59" cy="132" rx="8.5" ry="7" fill="#F25A3A" ${o(2)}/>`;

// Hats. The cap and the conductor's cap are gear, drawn in Pengu's space; the looks-only extras keep
// their earlier drawings (in the older 120-unit space, placed by OLD below).
const GEAR_HATS = {
  cap: `
    <g transform="rotate(-7 100 40)">
      <path d="M50 52C50 26 72 9 100 9C128 9 150 24 151 48Q100 60 50 52Z" fill="#FFCE3A" ${o(2.5)}/>
      <path d="M100 9Q84 24 80 55M100 9Q118 24 122 54" fill="none" stroke="#E3A21A" stroke-width="2" stroke-linecap="round"/>
      <path d="M46 50Q100 66 156 44Q172 46 166 56Q104 80 46 60Z" fill="#F2B92E" ${o(2.5)}/>
      <circle cx="100" cy="9" r="5" fill="${CORAL}" ${o(2)}/>
    </g>`,
  conductor: `
    <path d="M56 54L52 20Q100 6 148 20L144 54Q100 64 56 54Z" fill="#2F3A52" ${o(2.5)}/>
    <path d="M52 20Q100 6 148 20Q100 32 52 20Z" fill="#4A5876" ${o(2)}/>
    <path d="M55 43Q100 53 145 43L144 54Q100 64 56 54Z" fill="#E9A825" ${o(1.6)}/>
    <circle cx="100" cy="33" r="7" fill="#E9A825" ${o(1.6)}/><circle cx="100" cy="33" r="2.8" fill="#2F3A52"/>
    <path d="M60 55Q100 77 140 55Q100 64 60 55Z" fill="${INK_P}" ${o(2)}/>`,
};
const HATS = {
  'hat-bobble': `
    <path d="M31 39C31 22 44 11 60.5 11C77 11 90 22 90 39Q60.5 46.5 31 39Z" fill="#F7BFDF" stroke="#2B2628" stroke-width="1.5"/>
    <path d="M33.6 30.5Q60.5 37.5 87.4 30.5M38.8 20.8Q60.5 26.8 82.2 20.8" fill="none" stroke="#F7EBD8" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M30 34Q60.5 42 91 34L90 43Q60.5 51 31 43Z" fill="#F7EBD8" stroke="#2B2628" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M38 37.5v6.6M46 39.4v7M53.5 40.5v7M60.5 41v7M67.5 40.5v7M75 39.4v7M83 37.5v6.6" stroke="#E2D2B8" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="60.5" cy="8.5" r="7" fill="#E99BCB" stroke="#2B2628" stroke-width="1.5"/>`,
  'hat-sun': `
    <path d="M10 38Q60.5 25 111 38Q60.5 53 10 38Z" fill="#F7EBD8" stroke="#2B2628" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M37 36.5C37 19 45.5 11 60.5 11C75.5 11 84 19 84 36.5Q60.5 42 37 36.5Z" fill="#F2E3C6" stroke="#2B2628" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M37.3 30Q60.5 35.5 83.7 30L84 36.5Q60.5 42 37 36.5Z" fill="#FF6B4A"/>`,
  'hat-party': `
    <path d="M47 34L60.5-6L74 34Q60.5 39.5 47 34Z" fill="#FFCE3A" stroke="#2B2628" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="56.2" cy="20" r="2.2" fill="#FF6B4A"/><circle cx="64.6" cy="11.5" r="2" fill="#FF6B4A"/><circle cx="62.4" cy="27.4" r="2.3" fill="#FF6B4A"/><circle cx="54.6" cy="31" r="1.8" fill="#FF6B4A"/><circle cx="60.2" cy="3" r="1.5" fill="#FF6B4A"/>
    <circle cx="60.5" cy="-6" r="4.6" fill="#FF6B4A" stroke="#2B2628" stroke-width="1.5"/>`,
};
// The older 120-unit space, laid into Pengu's 200 × 240 space (the egg sits in the same place in both).
const OLD = 'translate(0 -20) scale(1.6667)';
const HEAD = 16;
const hasHat = (id) => Boolean(id && (GEAR_HATS[id] || HATS[id]));
const hatMarkup = (id) => (GEAR_HATS[id] ? GEAR_HATS[id] : `<g transform="${OLD}"><g transform="translate(0 ${HEAD})">${HATS[id]}</g></g>`);

// Pengu wearing `look` (from state.look()), as markup in its own 200 × 240 space.
// pose: "stand", "cab" (waving from the train window) or "bust". base: sit in the lamp base (stand only).
// mood: "hero" (from the drawing), "cheer" (celebrating) or "rest" (derived). gym: the belly words and
// dumbbells, for a Pengu shown 120px tall or more.
function penguMarkup(look, { pose = 'stand', base = false, mood = 'hero', gym = false } = {}) {
  const id = `pg${++uid}`;
  const lamp = pose === 'stand' && base;
  const m = FLIPPERS[mood] ? mood : 'hero';
  const flips = FLIPPERS[m];
  const right = pose === 'cab' ? FLIPPERS.cheer[1] : flips[1];
  const markup = `
    <defs><clipPath id="${id}-egg"><path d="${EGG}"/></clipPath>${lamp ? `
      <radialGradient id="${id}-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".45" stop-color="#FDE6F3" stop-opacity=".6"/><stop offset="1" stop-color="#FDE6F3" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8763A"/><stop offset=".55" stop-color="#8A4E22"/><stop offset="1" stop-color="#5E3414"/></linearGradient>` : ''}</defs>
    ${lamp ? `<g transform="${OLD}"><circle class="py-halo" cx="60.5" cy="84" r="74" fill="url(#${id}-halo)"/><ellipse cx="60.5" cy="126" rx="50" ry="11" fill="#5E3414"/></g>` : ''}
    <g class="py-pengu">
      ${look.backpack ? backpack() : ''}
      ${pose === 'stand' && !base ? FEET : ''}
      ${flipper('l', flips[0])}${flipper('r', right)}
      <g class="py-body"><path d="${EGG}" fill="${PINK}"/></g>
      ${tuft(id)}
      ${look.outfit ? jacket(id) : ''}
      ${gym ? GYM : ''}
      <path d="${EGG}" fill="none" ${o()}/>
      ${look.backpack ? STRAPS : ''}
      <g class="py-eye py-eye-l">${EYES[m][0]}</g>
      <g class="py-eye py-eye-r">${EYES[m][1]}</g>
      <g class="py-beak">${BEAK[m]}</g>
      ${m === 'rest' ? SLEEP : ''}
      ${look.scarf ? `<g class="py-scarf">${pose === 'cab' ? SCARF_WIND : SCARF_TAIL}${SCARF_BAND}${pose === 'cab' ? '' : SCARF_KNOT}</g>` : ''}
      ${hasHat(look.hat) ? `<g class="py-hat">${hatMarkup(look.hat)}</g>` : ''}
      ${gym && m === 'hero' ? GYM_BELL : ''}
    </g>
    ${lamp ? `<g transform="${OLD}">
      <path d="M10.5 126Q10.5 137.5 60.5 137.5Q110.5 137.5 110.5 126V140Q110.5 152 60.5 152Q10.5 152 10.5 140Z" fill="url(#${id}-base)" stroke="${INK_P}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M10.5 126Q10.5 137.5 60.5 137.5Q110.5 137.5 110.5 126" fill="none" stroke="#D49A5E" stroke-width="2" stroke-linecap="round"/></g>` : ''}`;
  return markup;
}

function svgEl(viewBox, cls) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg;
}

// stand: the spec's canvas. bust: head and shoulders. lamp: room for the base and its glow.
const VIEW = { stand: '0 0 200 240', lamp: '-27 -53 255 300', bust: '12 -10 176 188' };

// pose: 'stand' (full body), 'bust' (head and shoulders, for the avatar and toasts). base: the lamp base.
// mood: 'hero' | 'cheer' | 'rest'. gym: belly words and dumbbells (only where Pengu is 120px tall or more).
// (The old option name `view` still works.)
export function penguFigure(look, { cls = '', pose, view, base = false, mood = 'hero', gym = false } = {}) {
  const p = pose || view || 'stand';
  const svg = svgEl(p === 'bust' ? VIEW.bust : base ? VIEW.lamp : VIEW.stand, `py-art py-pengu-art ${cls}`.trim());
  svg.innerHTML = penguMarkup(look, { pose: p === 'bust' ? 'bust' : 'stand', base, mood, gym: gym && p !== 'bust' });
  return svg;
}

// Celebrating: the big face that rises like a sun on the reward sheet, with happy eyes and an open beak.
// It wears the same hat as Pengu (the face is only the top of the head, so the scarf and pack stay out
// of view). The space above the dome is kept for hats, with or without one, so the face never shifts.
const FACE_HAT = { old: 'translate(63 2) scale(2)', gear: 'translate(63 -6) scale(1.2)' };
const DOME = 'M6 170C6 92 86 42 181 42C276 42 354 94 354 170';
export function faceFigure(cls = '', look = {}) {
  const id = `pf${++uid}`;
  const svg = svgEl('0 -26 360 196', `py-art py-face ${cls}`.trim());
  const hat = !hasHat(look.hat) ? '' : `<g class="py-hat"><g transform="${GEAR_HATS[look.hat] ? FACE_HAT.gear : FACE_HAT.old}">${GEAR_HATS[look.hat] || HATS[look.hat]}</g></g>`;
  svg.innerHTML = `
    <defs><clipPath id="${id}-dome"><path d="${DOME}Z"/></clipPath></defs>
    <g class="py-face-body">
      <path d="${DOME}Z" fill="${PINK}"/>
      <g clip-path="url(#${id}-dome)">
        <path d="M0 110L44 94L62 106L88 86L108 100L136 82L158 96L186 84L204 98L228 88L246 104L266 86L312 70V30H0Z" fill="${INK_P}" fill-opacity=".55"/>
        <path d="M78 66l22 24M116 54l24 26M158 50l26 30M202 56l22 28M240 70l14 20" fill="none" stroke="${INK_P}" stroke-width="2.6" stroke-linecap="round"/>
      </g>
      <path d="${DOME}" fill="none" ${o(5)}/>
      <path d="M110 128Q129 104 148 126" fill="none" ${o(7)}/>
      <path d="M216 124Q229 108 243 123" fill="none" ${o(5.6)}/>
      <path d="M168 143Q181 147 194 143Q190 162 181 164Q172 162 168 143Z" fill="#E5532F" ${o(4)}/>
      <path d="M164 131Q181 124 198 131Q192 142 181 144.5Q170 142 164 131Z" fill="${CORAL}" ${o(4)}/>
    </g>${hat}`;
  return svg;
}

// ---------- The sky behind Today: a still picture. Soft clouds and the sun; nothing drifts ----------
const CLOUDS = [
  ['0 0 102 48', 'M14 44C4 44 2 32 12 29C10 17 26 11 34 19C40 6 62 5 67 19C78 12 93 20 89 31C100 32 100 44 88 44Z'],
  ['0 0 86 44', 'M12 40C3 40 3 29 13 28C13 18 27 14 33 21C39 11 56 12 59 23C69 19 78 27 74 33C83 34 82 41 73 40Z'],
];
export function skyFigure() {
  const sky = document.createElement('div');
  sky.className = 'py-sky';
  sky.setAttribute('aria-hidden', 'true');
  const sun = svgEl('0 0 120 120', 'py-sky-sun');
  sun.innerHTML = `<path d="${ring(60, 60, 54, { seed: 61, amp: 1.6, points: 11 })}" fill="#FFE07A"/><path d="${ring(60, 60, 38, { seed: 62, amp: 1.2, points: 10 })}" fill="#FFCE3A"/>`;
  sky.append(sun);
  ['a', 'b', 'c', 'd', 'e'].forEach((k, i) => {
    const [vb, d] = CLOUDS[i % 2];
    const c = svgEl(vb, `py-cloud is-${k}`);
    c.innerHTML = `<path d="${d}" fill="#FFFFFF"/>`;
    sky.append(c);
  });
  return sky;
}

// ---------- The train: a steam engine facing right, in its own space (300 × 168) ----------
// Paint covers the boiler and the cab; wheels stay red and trim stays brass.
export const PAINT_COLORS = {
  navy: { hi: '#4A5876', body: '#2F3A52', lo: '#1D2537', cab: '#3C4862', rim: '#5C6B8A', ink: '#F7F2EE' },
  coral: { hi: '#FF8E70', body: '#FF6B4A', lo: '#C2391F', cab: '#E5532F', rim: '#FFB199', ink: '#2B2628' },
  sunny: { hi: '#FFE07A', body: '#FFCE3A', lo: '#C48A10', cab: '#F2B92E', rim: '#FFE6A0', ink: '#2B2628' },
  pink: { hi: '#FBD3EA', body: '#E99BCB', lo: '#B85F8E', cab: '#D9779F', rim: '#FDE6F3', ink: '#2B2628' },
  charcoal: { hi: '#5A5254', body: '#3A3436', lo: '#1F1B1D', cab: '#2B2628', rim: '#7A7072', ink: '#F7F2EE' },
};
const NAVY = PAINT_COLORS.navy;
const INK = '#141213';

const DECALS = {
  'decal-star': '<path d="M152 74l3.4 7 7.6 1.1-5.5 5.3 1.3 7.6-6.8-3.6-6.8 3.6 1.3-7.6-5.5-5.3 7.6-1.1Z" fill="#FFCE3A" stroke="#C48A10" stroke-width=".8" stroke-linejoin="round"/>',
  'decal-wave': '<path d="M137.5 86q3.6-5.4 7.3 0t7.3 0 7.3 0 7.3 0" fill="none" stroke="#F7EBD8" stroke-width="3.6" stroke-linecap="round"/>',
  'decal-bolt': '<path d="M156.5 73L145 88.5H152.4L148.6 99L160.6 83.2H153.2L156.8 73Z" fill="#FF6B4A" stroke="#C2391F" stroke-width=".8" stroke-linejoin="round"/>',
};

// A wheel: a true circle (so it can spin) with red spokes in their own group.
const wheel = (cx, cy, r, rim) => `
  <g class="py-wheel">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#232C40" stroke="${rim}" stroke-width="2.5"/>
    <g class="py-spokes"><path d="M${cx} ${cy - r + 3}V${cy + r - 3}M${cx - r + 3} ${cy}H${cx + r - 3}${r > 12 ? `M${cx - r * 0.6} ${cy - r * 0.6}L${cx + r * 0.6} ${cy + r * 0.6}M${cx + r * 0.6} ${cy - r * 0.6}L${cx - r * 0.6} ${cy + r * 0.6}` : ''}" stroke="#D9472C" stroke-width="2.6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy - r + 4.5}" r="1.4" fill="#D9472C"/></g>
    <circle cx="${cx}" cy="${cy}" r="${Math.max(3, r * 0.21)}" fill="${rim}"/>
  </g>`;

// The extra car: small and navy, carrying a wooden crate stamped with a fish.
const extraCar = (id) => `
  <g class="py-car">
    <rect x="-14" y="99" width="30" height="5" rx="2.5" fill="#161C2A"/>
    <path d="${softRect(-94, 26, 44, 30, 3, { seed: 31, amp: 0.5 })}" fill="#B8763A" stroke="#5E3414" stroke-width="1.2"/>
    <path d="M-93 36.2H-51M-93 46H-51" stroke="#8A4E22" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M-81 41c3.6-4.4 9-4.4 13 0-4 4.4-9.4 4.4-13 0Zm13 0 4.6-3.2v6.4Z" fill="none" stroke="#5E3414" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="${softRect(-106, 54, 96, 52, 8, { seed: 32, amp: 0.6 })}" fill="url(#${id}-car)" stroke="${INK}" stroke-opacity=".4" stroke-width="1.2"/>
    <path d="${softRect(-110, 50, 104, 9, 4.5, { seed: 33, amp: 0.4 })}" fill="#FF6B4A" stroke="${INK}" stroke-opacity=".42" stroke-width="1.2"/>
    <path d="${softRect(-98, 66, 80, 30, 4, { seed: 34, amp: 0.5 })}" fill="${NAVY.lo}"/>
    <rect x="-102" y="104" width="88" height="10" rx="3" fill="#161C2A"/>
    ${wheel(-82, 124, 15, NAVY.rim)}${wheel(-34, 124, 15, NAVY.rim)}
  </g>`;

// rider: Pengu in the cab window. night: the headlamp glows a little brighter (after 7pm).
function trainMarkup(look, { rider = true, night = false } = {}) {
  const id = `tr${++uid}`;
  const p = PAINT_COLORS[look.paint] || NAVY;
  const acc = look.paint === 'coral' ? '#D9472C' : '#FF6B4A';   // coral trim; warm red on the coral engine
  const o = `stroke="${INK}" stroke-opacity=".42" stroke-width="1.2"`;
  const lamp = look.headlamp
    ? `<path d="${softRect(236, 34, 20, 16, 4, { seed: 21 })}" fill="${p.hi}" ${o}/>
       <g class="py-lamp"><path class="py-lamp-cone" d="M262 42L300 26V58Z" fill="#FFE08A" opacity="${night ? 0.42 : 0.26}"/>
       <circle cx="256" cy="42" r="17" fill="#FFE08A" opacity="${night ? 0.32 : 0.2}"/><circle cx="256" cy="42" r="10" fill="#FFE08A" opacity=".45"/>
       <circle cx="256" cy="42" r="6" fill="#FFE08A"/></g>`
    : `<path d="${softRect(236, 34, 20, 16, 4, { seed: 21 })}" fill="${p.hi}" ${o}/><circle cx="256" cy="42" r="6" fill="#8A97B0" stroke="#5C6B8A" stroke-width="1.6"/>`;
  return `
    <defs>
      <linearGradient id="${id}-boiler" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.hi}"/><stop offset=".45" stop-color="${p.body}"/><stop offset="1" stop-color="${p.lo}"/></linearGradient>
      <linearGradient id="${id}-cab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.cab}"/><stop offset="1" stop-color="${p.lo}"/></linearGradient>
      <linearGradient id="${id}-car" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NAVY.hi}"/><stop offset=".5" stop-color="${NAVY.body}"/><stop offset="1" stop-color="${NAVY.lo}"/></linearGradient>
    </defs>
    <g class="py-steam" fill="#EDE8EE"><circle class="py-puff" cx="214" cy="2" r="6"/><circle class="py-puff" cx="200" cy="-2" r="4.6"/><circle class="py-puff" cx="188" cy="-5" r="3.4"/></g>
    ${look.car ? extraCar(id) : ''}
    <rect x="38" y="104" width="222" height="12" rx="3" fill="#161C2A"/>
    <path d="${softRect(94, 97, 158, 9, 3, { seed: 2 })}" fill="${p.rim}"/>
    <path d="${softRect(96, 52, 150, 48, 22, { seed: 3, amp: 0.7 })}" fill="url(#${id}-boiler)" ${o}/>
    <path d="M110 59.5Q170 56 230 59" fill="none" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/>
    <path d="M128.4 52.6L128 99.6M170.6 52.4L170.2 99.8M212.4 52.8L212.8 99.4" stroke="${p.lo}" stroke-width="5.4"/>
    <path d="M104 70.6Q171 69.2 238 70.4" fill="none" stroke="#E9A825" stroke-width="2.4" stroke-linecap="round"/>
    ${look.decal && DECALS[look.decal] ? DECALS[look.decal] : ''}
    <path d="${softRect(236, 50, 20, 52, 9, { seed: 4 })}" fill="${p.lo}" ${o}/>
    <path d="${softRect(206, 28, 18, 28, 2, { seed: 5, amp: 0.4 })}" fill="${p.body}" ${o}/>
    <path d="M196.4 16.2H233.6L225 32.2H205.2Z" fill="${p.hi}" stroke="${INK}" stroke-opacity=".42" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="${softRect(193, 10, 44, 8, 4, { seed: 6, amp: 0.4 })}" fill="${acc}" ${o}/>
    <path d="${softRect(160, 36, 26, 20, 11, { seed: 7, amp: 0.4 })}" fill="${p.hi}" ${o}/><circle cx="173" cy="36" r="3.4" fill="${p.rim}"/>
    <path d="M133 46h18M134 46v12M150 46v12" stroke="${p.rim}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <path d="M136 59C136 51 139 48 142 48C145 48 148 51 148 59Z" fill="#E9A825"/><circle cx="142" cy="46" r="1.8" fill="#E9A825"/>
    ${lamp}
    <path d="M250 106L288.4 140H250.4Z" fill="${acc}" stroke="${INK}" stroke-opacity=".42" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M256 112.4V139.6M264 119.2V139.6M272 126.4V139.6M280 133V139.6" stroke="${p.rim}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="${softRect(12, 4, 92, 102, 7, { seed: 8, amp: 0.7 })}" fill="url(#${id}-cab)" ${o}/>
    <path d="${softRect(22, 12, 72, 70, 10, { seed: 9, amp: 0.6 })}" fill="${night ? '#0F131C' : '#A8D8EA'}" ${o}/>
    ${rider ? `<g class="py-rider"><g transform="translate(18 6) scale(0.4)">${penguMarkup(look, { pose: 'cab' })}</g></g>` : ''}
    <path d="${softRect(12, 80, 92, 26, 5, { seed: 10, amp: 0.5 })}" fill="${p.lo}" ${o}/>
    <path d="${softRect(21, 86, 74, 14, 3, { seed: 11, amp: 0.5 })}" fill="${acc}"/>
    <path d="${softRect(4, -4, 108, 12, 6, { seed: 12, amp: 0.5 })}" fill="${acc}" ${o}/>
    <path d="M60 128H202" stroke="${p.rim}" stroke-width="4" stroke-linecap="round"/>
    ${wheel(60, 128, 14, p.rim)}${wheel(118, 124, 19, p.rim)}${wheel(160, 124, 19, p.rim)}${wheel(202, 124, 19, p.rim)}${wheel(242, 131, 11, p.rim)}
    <path class="py-rod" d="M118 124L202 124" stroke="#AEB8CC" stroke-width="3" stroke-linecap="round" opacity=".9"/>`;
}

// Width ÷ height, and where the front (the cowcatcher's tip) sits across the width: the route stops the
// train with its front at the last filled station.
export const TRAIN_SHAPE = { plain: { ratio: 300 / 168, front: 288 / 300 }, car: { ratio: 412 / 168, front: 400 / 412 } };

export function trainFigure(look, { cls = '', rider = true, night = false } = {}) {
  const svg = svgEl(look.car ? '-112 -8 412 168' : '0 -8 300 168', `py-art py-train-art ${cls}`.trim());
  svg.innerHTML = trainMarkup(look, { rider, night });
  return svg;
}

// The Pengu tab's showcase: Pengu glowing in the lamp base, stepped out of the cab, with the train and
// its upgrades behind on a short rail. Only Pengu moves (motion.js); the train stays put.
export function sceneFigure(look, cls = '', { night = false, gym = true } = {}) {
  const x0 = look.car ? -118 : -8;
  const svg = svgEl(`${x0} -14 ${304 - x0} 168`, `py-art ${cls}`.trim());
  svg.innerHTML = `
    <path d="M${x0} 148Q${(x0 + 304) / 2} 146.6 304 148.4" fill="none" stroke="#9A8F88" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    ${trainMarkup(look, { rider: false, night })}
    <g transform="translate(0.5 17) scale(0.57)">${penguMarkup(look, { pose: 'stand', base: true, gym })}</g>`;
  return svg;
}

// The art spec's legibility rule, for a drawing whose size follows the screen: `units` is how tall Pengu
// is in the drawing's own space. Under 120px on screen, the belly words and dumbbells are hidden.
export function fitGym(svg, units = 137) {
  const box = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  if (!box.height || !vb || !vb.height) return;
  svg.classList.toggle('is-small', (box.height / vb.height) * units < 120);
}

// Small tiles for the upgrade lists: the item on its own.
const GLYPHS = {
  scarf: '<path d="M6 15Q20 20 34 15L34.5 22Q20 27 5.5 22Z" fill="#FF6B4A"/><path d="M24 21.5c1 5 .5 9 2 13.5l5-1.5c-1.5-4.5-1-8.5-2.5-13Z" fill="#FF6B4A"/><path d="M8 18.4Q20 22.6 32 18.2" fill="none" stroke="#FFB199" stroke-width="1.2" stroke-dasharray="3 1.6"/>',
  cap: '<path d="M8 25A12.5 12 0 0 1 32 23Q20 28 8 25Z" fill="#FFCE3A"/><circle cx="20" cy="11.6" r="1.9" fill="#FF6B4A"/><path d="M10 25Q22 31 34 22Q36 24 34 25.5Q22 33 10 27Z" fill="#F2B92E"/>',
  backpack: '<rect x="9" y="8" width="22" height="26" rx="7" fill="#8A4E22"/><rect x="9" y="8" width="22" height="8" rx="4" fill="#B8763A"/><circle cx="20" cy="25" r="3.2" fill="#FF6B4A"/><path d="M15 8a5 5 0 0 1 10 0" fill="none" stroke="#5E3414" stroke-width="2.2"/>',
  conductor: '<path d="M10 27L8 14Q20 10 32 14L30 27Q20 30 10 27Z" fill="#2F3A52"/><path d="M9.6 23.5Q20 26.5 30.4 23.5L30 27Q20 30 10 27Z" fill="#E9A825"/><circle cx="20" cy="18" r="2.6" fill="#E9A825"/><path d="M11 27Q20 34 29 27Q20 30 11 27Z" fill="#141213"/>',
  headlamp: '<path d="M22 20L38 13V27Z" fill="#FFE08A" opacity=".55"/><rect x="7" y="13" width="14" height="14" rx="4" fill="#2F3A52"/><circle cx="19" cy="20" r="4.5" fill="#FFE08A"/>',
  paint: '<circle cx="12" cy="14" r="5" fill="#2F3A52"/><circle cx="24" cy="11" r="5" fill="#FF6B4A"/><circle cx="31" cy="22" r="5" fill="#FFCE3A"/><circle cx="23" cy="30" r="5" fill="#E99BCB"/><circle cx="11" cy="26" r="5" fill="#3A3436"/>',
  car: '<rect x="11" y="7" width="15" height="11" rx="2" fill="#B8763A"/><path d="M14.5 12.5c1.6-2 4-2 5.8 0-1.8 2-4.2 2-5.8 0Zm5.8 0 2-1.4v2.8Z" fill="none" stroke="#5E3414" stroke-width="1"/><rect x="4" y="19" width="32" height="10" rx="4" fill="#2F3A52"/><circle cx="12" cy="31" r="3.5" fill="#232C40" stroke="#D9472C" stroke-width="1.4"/><circle cx="28" cy="31" r="3.5" fill="#232C40" stroke="#D9472C" stroke-width="1.4"/>',
  'hat-bobble': '<path d="M8 27C8 18 13 12 20 12C27 12 32 18 32 27Z" fill="#F7BFDF"/><path d="M9.5 21.5Q20 24.5 30.5 21.5" fill="none" stroke="#F7EBD8" stroke-width="2.4"/><path d="M7.5 25Q20 28.5 32.5 25L32 29Q20 32.5 8 29Z" fill="#F7EBD8"/><circle cx="20" cy="9.6" r="3.6" fill="#E99BCB"/>',
  'hat-sun': '<path d="M3 26Q20 20 37 26Q20 32 3 26Z" fill="#F7EBD8" stroke="#E2D2B8" stroke-width=".8"/><path d="M12 25C12 17 15 13 20 13C25 13 28 17 28 25Q20 27 12 25Z" fill="#F2E3C6"/><path d="M12 22Q20 24 28 22L28 25Q20 27 12 25Z" fill="#FF6B4A"/>',
  'hat-party': '<path d="M13 31L20 8L27 31Q20 33 13 31Z" fill="#FFCE3A"/><circle cx="18.6" cy="22" r="1.4" fill="#FF6B4A"/><circle cx="21.6" cy="16" r="1.3" fill="#FF6B4A"/><circle cx="21" cy="27" r="1.4" fill="#FF6B4A"/><circle cx="20" cy="8" r="2.6" fill="#FF6B4A"/>',
  'decal-star': '<rect x="4" y="12" width="32" height="18" rx="6" fill="#2F3A52"/><path d="M20 14.2l1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.6 3.8-.5Z" fill="#FFCE3A"/>',
  'decal-wave': '<rect x="4" y="12" width="32" height="18" rx="6" fill="#2F3A52"/><path d="M9 21q2.75-3.5 5.5 0t5.5 0 5.5 0 5.5 0" fill="none" stroke="#F7EBD8" stroke-width="2" stroke-linecap="round"/>',
  'decal-bolt': '<rect x="4" y="12" width="32" height="18" rx="6" fill="#2F3A52"/><path d="M22 14L16 22.5H20L18 28L25 19.5H21L23 14Z" fill="#FF6B4A"/>',
};
// outline: a soft outline only, for an extra not earned yet (pengu.css draws it as a pencil line).
export function glyph(id, { outline = false } = {}) {
  const svg = svgEl('0 0 40 40', `py-glyph${outline ? ' is-outline' : ''}`);
  svg.innerHTML = GLYPHS[id] || '';
  return svg;
}

// The postcard's props, drawn (no emoji): confetti, a sun and snowflakes, in the palette and set to read
// on the sunny card. Seeded, so the same choice always draws the same picture.
function propMarkup(id) {
  const r = rng(id === 'confetti' ? 91 : 92);
  const n = (v) => Math.round(v * 10) / 10;
  if (id === 'confetti') {
    const colors = ['#FF6B4A', '#2F3A52', '#F7BFDF', '#FFFFFF', '#E5532F'];
    return Array.from({ length: 16 }, (_, i) => {
      const x = n(8 + r() * 84); const y = n(8 + r() * 84); const a = Math.round(r() * 180); const c = colors[i % colors.length];
      return i % 3 === 0 ? `<circle cx="${x}" cy="${y}" r="${n(3 + r() * 2)}" fill="${c}"/>`
        : `<rect x="${n(x - 5)}" y="${n(y - 2.2)}" width="10" height="4.4" rx="1.6" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`;
    }).join('');
  }
  if (id === 'sun') {
    const rays = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
      return `<path d="M${n(50 + c * 30)} ${n(50 + s * 30)}L${n(50 + c * (42 + (i % 2) * 5))} ${n(50 + s * (42 + (i % 2) * 5))}"/>`;
    }).join('');
    return `<g stroke="#E5532F" stroke-width="5" stroke-linecap="round">${rays}</g><circle cx="50" cy="50" r="22" fill="#FFE07A" stroke="#E5532F" stroke-width="4"/>
      <path d="M41 51q9 9 18 0" fill="none" stroke="#2B2628" stroke-width="3" stroke-linecap="round"/><circle cx="42" cy="44" r="2.4" fill="#2B2628"/><circle cx="58" cy="44" r="2.4" fill="#2B2628"/>`;
  }
  if (id === 'snow') {
    const flake = (cx, cy, s) => Array.from({ length: 3 }, (_, i) => {
      const a = (i / 3) * Math.PI; const c = Math.cos(a) * s; const sn = Math.sin(a) * s;
      return `M${n(cx - c)} ${n(cy - sn)}L${n(cx + c)} ${n(cy + sn)}`;
    }).join('');
    const spots = [[30, 32, 17], [70, 28, 11], [62, 70, 15], [24, 74, 9]];
    const d = spots.map(([x, y, s]) => flake(x, y, s)).join('');
    return `<path d="${d}" fill="none" stroke="#2F3A52" stroke-width="6.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round"/>`;
  }
  return '';
}
export function propFigure(id, cls = '') {
  const svg = svgEl('0 0 100 100', `py-art py-prop ${cls}`.trim());
  svg.innerHTML = propMarkup(id);
  return svg;
}

// A tiny seeded sparkle field for celebrations: deterministic positions, so screenshots match.
export function sparkleSpots(n, seed = 7) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => ({ angle: (i / n) * Math.PI * 2 + r() * 0.5, dist: 40 + r() * 46, size: 5 + r() * 5, kind: i % 3 }));
}
