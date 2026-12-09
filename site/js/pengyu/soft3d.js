// Soft-3D Pengu: two of the approved renders (Dec 8 2026), shown only as large, still presentation panels:
// Pengu resting on a rest day (Today, a portrait box) and cheering on the reward sheet (a square box, so
// both raised flippers show whole). The hero render stays in site/assets/pengu-3d/ for later but has no
// place in the app: above the first plan it pushed Next below the fold, so it is not listed here and not
// kept offline. Each panel is a fixed box in an ink frame; the picture fills it (object-fit: cover in
// pengu.css), so it is cropped, never stretched.
// Everywhere Pengu is functional, the SVG drawing in art.js stays: the train cab, gear and paint
// previews, the avatar, toasts, view heads, the tab glyph and the icons, and anything under 120px tall
// (GYM_MIN_PX): no panel is drawn shorter than that. The files are local (site/assets/pengu-3d/), resized
// copies at about twice the size they are shown at (3:2, like the renders, so each crop is unchanged), and
// sw.js keeps them for offline use. Nothing here reads more than what Today already shows, and nothing
// is saved.

import { h } from './ui.js';

export const SOFT3D = {
  celebrating: { src: 'assets/pengu-3d/pengu-celebrating-3d.webp', width: 420, height: 280, alt: 'Pengu cheering with both flippers up, eyes shut in a big smile.' },
  resting: { src: 'assets/pengu-3d/pengu-resting-3d.webp', width: 630, height: 420, alt: 'Pengu resting, sitting with eyes closed and a calm smile.' },
};

// A rest day: this week has a plan, today is not one of its days, and nothing is logged today (Begin
// would move the next station here, or ride beyond the plan). Read-only.
export function restDay(S) {
  const kind = S.logPreview().kind;
  return kind === 'moved' || kind === 'extra';
}

// One framed panel. width and height are the file's own, so the browser knows its shape before it loads;
// the frame's aspect ratio and height come from pengu.css, so nothing shifts while it loads.
export function soft3dPanel(kind, cls = '', { lazy = false } = {}) {
  const p = SOFT3D[kind];
  return h('figure', { class: `py-3d is-${kind} ${cls}`.trim() },
    h('img', { class: 'py-3d-img', src: p.src, width: String(p.width), height: String(p.height), alt: p.alt, decoding: 'async', loading: lazy ? 'lazy' : null }));
}
