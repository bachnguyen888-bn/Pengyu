// Pengu and the train. Pengu is the founder's "Gym Lover" character, redrawn on Dec 8 2026 toward the
// character sheets Bach picked (variant V2: the round head and face of Sheet 2 on the egg-shaped body of
// Sheet 3): a big round head merged into an egg that is widest low, two-tone like a real penguin (Pengu pink
// outside: head top, back, sides, flippers; white inside: a heart-topped face mask and a belly patch), big
// shiny oval eyes (an identical pair: the founder's Nov 27 decision still holds, the eyes match), a soft rose
// blush, a big open orange beak with a tongue that is the smile, crescent flippers held out, orange feet and,
// where Pengu is shown 120px tall or more, a white shirt with "Gym Lover" in blue on it, and two dumbbells.
// Pengu is flat fills and ink outlines only. So is the Today hero's compact engine, drawn in Pengu's own
// line; the big train on the Pengu tab and in the shop keeps the gradients on its paint.
// Every part is its own <g>, so motion.js can hop, cheer and follow with it. The art is decorative: screen
// readers skip it, and the text around it says what is shown.

import { softRect, rng, ring } from './ink.js';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

// ---------- Pengu, in its own 200 × 240 space ----------
const PEN = '#2B2628';      // ink, as --ink
const PINK = '#F7BFDF';     // Pengu pink, as --pengu
const ORANGE = '#FF9B4F';   // the beak and feet, as --pengu-orange (the sheets' orange)
const CORAL = '#FF6B4A';    // the scarf and the trains' trim, as --coral
const BLUE = '#27648C';     // "Gym Lover" on the white shirt: a deeper sky blue, 6.4:1 on white
const WHITE = '#FFFFFF';    // the shirt, as --card
const LINE = `stroke="${PEN}" stroke-linecap="round" stroke-linejoin="round"`;
const r1 = (v) => Math.round(v * 10) / 10;
// Place a piece drawn in its own space: its point (ox, oy) goes to (nx, ny), scaled kx by ky.
const fit = (kx, ky, ox, oy, nx, ny) => `translate(${nx} ${ny}) scale(${kx} ${ky}) translate(${-ox} ${-oy})`;

// The body (Dec 8 2026): one smooth, symmetric outline, the round head merged into the egg with no neck
// pinch, widest low (116 across). It is a closed Catmull-Rom curve through points measured on the sheets,
// y 47.5 to 234. Its bottom is 3 longer than the sheets' proportions, so on Today's 127px hero Pengu is
// 124.6px tall and the shirt shows with room to spare (the rule is 120px; GYM_MIN_PX). The same path is the
// 5.4 ink outline. It replaces the founder's hand trace (Bach's pick, Dec 8).
const BODY = 'M100 47.5C105.8 47.5 112.2 47.7 117.5 49.6C122.8 51.5 127.8 54.8 132 58.8C136.2 62.8 139.9 68.4 142.6 73.5C145.3 78.6 147.2 84.6 148.4 89.6C149.6 94.6 149.8 98.8 150 103.5C150.2 108.2 149.5 113.4 149.4 118C149.3 122.6 149.2 126.3 149.6 131C150 135.8 151 141 152 146.5C153 152 154.6 158.1 155.6 164C156.6 169.9 157.5 176.2 157.8 182C158.1 187.8 158.3 193.5 157.4 199C156.5 204.5 155.1 210.2 152.4 214.8C149.8 219.4 146.7 223.8 141.5 226.8C136.4 229.9 128.4 231.9 121.5 233.1C114.6 234.3 107.2 233.9 100 233.9C92.8 233.9 85.4 234.3 78.5 233.1C71.6 231.9 63.7 229.9 58.5 226.8C53.4 223.8 50.2 219.4 47.6 214.8C44.9 210.2 43.5 204.5 42.6 199C41.7 193.5 41.9 187.8 42.2 182C42.5 176.2 43.4 169.9 44.4 164C45.4 158.1 47 152 48 146.5C49 141 50 135.8 50.4 131C50.8 126.3 50.7 122.6 50.6 118C50.5 113.4 49.8 108.2 50 103.5C50.2 98.8 50.4 94.6 51.6 89.6C52.8 84.6 54.7 78.6 57.4 73.5C60.1 68.4 63.8 62.8 68 58.8C72.2 54.8 77.2 51.5 82.5 49.6C87.8 47.7 94.2 47.5 100 47.5Z';

// Two-tone, like a real penguin: Pengu pink outside, white inside. The white face mask is heart-topped (its
// top edge dips at the brow, between two rounded lobes) and takes in both eyes, the blush and the beak. The
// belly is an oval nested in the lower body, pink all round it; the shirt sits on it with its own ink
// outline, so it still reads as a shirt, and the belly shows below its hem. The two tones are fills only,
// with no ink line between them, and the head top is smooth pink: no tuft.
const FACE_FRONT = 'M100 80.8C103 73.5 110.1 67.6 118.7 67.6C131.6 67.6 143 79.6 143 99.4C143 117.4 125.8 127.6 100 127.6C74.2 127.6 57 117.4 57 99.4C57 79.6 68.4 67.6 81.3 67.6C89.9 67.6 97 73.5 100 80.8Z';
const BELLY = '<ellipse class="py-belly" cx="100" cy="192" rx="43" ry="35.5"/>';
const inner = (id) => `<g class="py-inner" fill="${WHITE}" clip-path="url(#${id}-body)"><path class="py-face-front" d="${FACE_FRONT}"/>${BELLY}</g>`;

// The face, centred on the head (x 100). Eyes match: two identical tall ink ovals, 17.4 × 22.6, each with a
// white highlight up and to the left and a small sparkle down and to the right, inside the eye's own group so
// eye-follow (motion.js) moves them together. Happy (the reward) is two matching upward arcs and resting two
// matching closed curves, both sized to the eyes.
const FACE_X = 100;
const EYE_Y = 90.6;
const EYE_AT = [78.7, 121.3];
const ERX = 8.7;
const ERY = 11.3;
const EYE_K = ERX / 5.5;   // the arcs scale with the eye (5.5 was the old dot's radius)
const eyeOpen = (cx) => `<ellipse cx="${cx}" cy="${EYE_Y}" rx="${ERX}" ry="${ERY}" fill="${PEN}"/><ellipse cx="${r1(cx - ERX * 0.22)}" cy="${r1(EYE_Y - ERY * 0.42)}" rx="${r1(ERX * 0.34)}" ry="${r1(ERY * 0.3)}" fill="${WHITE}"/><circle cx="${r1(cx + ERX * 0.36)}" cy="${r1(EYE_Y + ERY * 0.3)}" r="${r1(ERX * 0.13)}" fill="${WHITE}"/>`;
const eyeHappy = (cx) => `<path d="M${r1(cx - 6.3 * EYE_K)} ${r1(EYE_Y + 2.7 * EYE_K)}Q${cx} ${r1(EYE_Y - 5.1 * EYE_K)} ${r1(cx + 6.3 * EYE_K)} ${r1(EYE_Y + 2.7 * EYE_K)}" fill="none" ${LINE} stroke-width="3.4"/>`;
const eyeRest = (cx) => `<path d="M${r1(cx - 6.1 * EYE_K)} ${r1(EYE_Y - 1.3 * EYE_K)}Q${cx} ${r1(EYE_Y + 4.9 * EYE_K)} ${r1(cx + 6.1 * EYE_K)} ${r1(EYE_Y - 1.3 * EYE_K)}" fill="none" ${LINE} stroke-width="3.2"/>`;
const EYES = { open: EYE_AT.map(eyeOpen), happy: EYE_AT.map(eyeHappy), rest: EYE_AT.map(eyeRest) };
// Blush: a deeper rose than Pengu pink so it reads, with soft edges from three flat steps (no gradient, no
// blur). Each cheek sits under its eye, a little to the outside.
const BLUSH = '#F27FA8';
const BLUSH_STEPS = [[9.5, 5, 0.26], [7.4, 3.9, 0.3], [5.2, 2.75, 0.36]];   // [rx, ry, opacity], outside in
const cheek = (cx, cy, k = 1) => BLUSH_STEPS.map(([rx, ry, o]) => `<ellipse cx="${cx}" cy="${cy}" rx="${r1(rx * k)}" ry="${r1(ry * k)}" fill="${BLUSH}" fill-opacity="${o}"/>`).join('');
const BLUSH_MARKUP = `<g class="py-blush">${cheek(71.3, 106.9, 0.94)}${cheek(128.7, 106.9, 0.94)}</g>`;
// The beak: a wide orange bill, its top arched and its bottom nearly flat, over an open mouth with a tongue:
// the smile (there is no separate smile line). The tongue is clipped to the mouth by the drawing's own
// clip (id-mouth). Resting closes it: the bill alone, a little lower.
const MOUTH = '#A8434B';    // inside the open beak
const TONGUE = '#F2646B';   // the tongue
const BILL = 'M85.3 103.1Q89.5 93.8 100 94.2Q110.5 93.8 114.7 103.1Q115.5 104.7 111.7 105.4Q100 106.8 88.3 105.4Q84.5 104.7 85.3 103.1Z';
const BILL_REST = 'M85.3 104.6Q89.5 95.3 100 95.6Q110.5 95.3 114.7 104.6Q115.5 106.1 111.7 106.8Q100 108.3 88.3 106.8Q84.5 106.1 85.3 104.6Z';
const MOUTH_D = 'M89.1 104.3C90.2 114.2 94.8 120.3 100 120.3C105.2 120.3 109.8 114.2 110.9 104.3Z';
const TONGUE_D = 'M89.1 113Q100 106.9 110.9 113L110.9 122.3H89.1Z';
const mouthClip = (id) => `<clipPath id="${id}-mouth"><path d="${MOUTH_D}"/></clipPath>`;
const beak = (id, mood) => (mood === 'rest' ? `<path d="${BILL_REST}" fill="${ORANGE}" ${LINE} stroke-width="2.4"/>`
  : `<path d="${MOUTH_D}" fill="${MOUTH}"/><path d="${TONGUE_D}" fill="${TONGUE}" clip-path="url(#${id}-mouth)"/><path d="${MOUTH_D}" fill="none" ${LINE} stroke-width="2.4"/><path d="${BILL}" fill="${ORANGE}" ${LINE} stroke-width="2.4"/>`);

// Flippers: a mirror pair of crescents held out from the shoulders, turned 26° outward from straight down,
// each bulging on its outer edge. Each turns about its shoulder (PIVOT_L, PIVOT_R; pengu.css for the cheer).
const FLIP_L = 'M57.6 146C51.6 162.7 37.2 181.8 29.2 186.6C23.5 186 23.8 178.6 28.8 169C35.8 156.1 42.8 143.1 46.6 137.3C51.6 136 57.7 140.6 57.6 146Z';
const FLIP_R = 'M142.4 146C148.4 162.7 162.8 181.8 170.8 186.6C176.5 186 176.2 178.6 171.2 169C164.2 156.1 157.2 143.1 153.4 137.3C148.4 136 142.3 140.6 142.4 146Z';
const PIVOT_L = '51.5 143';
const PIVOT_R = '148.5 143';
const flipper = (side, d, turn = '') => `<g class="py-flipper-${side}">${turn ? `<g transform="${turn}">` : ''}<path d="${d}" fill="${PINK}" ${LINE} stroke-width="3.6"/>${turn ? '</g>' : ''}</g>`;

// A white tee on the belly with "Gym Lover" in blue on it and two dumbbells: only where it can be read
// (fitGym). The shirt is a tee front (a shallow scoop neck, short sleeves) in the app's card white with a
// 3.6px ink outline, drawn first in the group so the dumbbells and the words sit on top of it. The words are
// the app's own Rubik at weight 600, kept as outlines so they look the same everywhere, even in the saved
// postcard picture; "Gym" tilts -2° and "Lover" 1.5°, like handwriting. The blue is a deeper sky blue so
// the words read on the white. The tee, words and dumbbells are the same drawing as before, set on the egg's
// chest at 92% (GYM_AT), the left dumbbell moved in 9 so it rests on the narrower shoulder. Gear keeps the
// shirt underneath unless it covers it (the jacket's side panels cover the shirt's sides).
const SHIRT = 'M58 128Q100 136 142 128L156 134Q163 136 162 144L155 156Q151 160 146 156L145 192Q145 200 137 200Q100 204 63 200Q55 200 55 192L54 156Q49 160 45 156L38 144Q37 136 44 134L58 128Z';
const GYM_WORD = 'M-15.7 0.21Q-17.66 0.21 -19.06 -0.46Q-20.46 -1.12 -21.22 -2.39Q-21.98 -3.66 -22.06 -5.46Q-22.08 -6.36 -22.08 -7.39Q-22.08 -8.42 -22.06 -9.35Q-21.98 -11.11 -21.21 -12.35Q-20.44 -13.59 -19.03 -14.25Q-17.62 -14.91 -15.7 -14.91Q-14.14 -14.91 -12.96 -14.51Q-11.78 -14.11 -10.98 -13.47Q-10.18 -12.82 -9.77 -12.07Q-9.35 -11.32 -9.33 -10.62Q-9.32 -10.43 -9.45 -10.3Q-9.59 -10.17 -9.79 -10.17H-12.39Q-12.6 -10.17 -12.71 -10.25Q-12.82 -10.33 -12.92 -10.5Q-13.06 -10.87 -13.38 -11.26Q-13.7 -11.66 -14.26 -11.93Q-14.81 -12.2 -15.7 -12.2Q-17.01 -12.2 -17.78 -11.5Q-18.55 -10.81 -18.61 -9.24Q-18.68 -7.43 -18.61 -5.57Q-18.55 -3.94 -17.76 -3.22Q-16.96 -2.5 -15.65 -2.5Q-14.78 -2.5 -14.1 -2.81Q-13.41 -3.11 -13.02 -3.76Q-12.62 -4.41 -12.62 -5.42V-5.95H-14.91Q-15.13 -5.95 -15.28 -6.1Q-15.42 -6.26 -15.42 -6.48V-7.81Q-15.42 -8.04 -15.28 -8.19Q-15.13 -8.34 -14.91 -8.34H-9.76Q-9.53 -8.34 -9.38 -8.19Q-9.23 -8.04 -9.23 -7.81V-5.51Q-9.23 -3.73 -10.03 -2.45Q-10.82 -1.16 -12.28 -0.48Q-13.73 0.21 -15.7 0.21ZM-4.91 3.99Q-5.09 3.99 -5.22 3.86Q-5.35 3.74 -5.35 3.56Q-5.35 3.5 -5.34 3.42Q-5.32 3.35 -5.28 3.25L-3.63 -0.66L-7.66 -10.18Q-7.73 -10.36 -7.73 -10.46Q-7.71 -10.65 -7.58 -10.78Q-7.45 -10.92 -7.26 -10.92H-5.23Q-4.96 -10.92 -4.83 -10.79Q-4.7 -10.66 -4.65 -10.51L-2.04 -4L0.63 -10.51Q0.71 -10.67 0.84 -10.79Q0.97 -10.92 1.23 -10.92H3.24Q3.41 -10.92 3.55 -10.79Q3.69 -10.66 3.69 -10.49Q3.69 -10.37 3.62 -10.18L-2.33 3.58Q-2.4 3.74 -2.54 3.86Q-2.68 3.99 -2.94 3.99ZM5.88 0Q5.66 0 5.51 -0.15Q5.37 -0.3 5.37 -0.52V-10.4Q5.37 -10.62 5.51 -10.77Q5.66 -10.92 5.88 -10.92H7.83Q8.05 -10.92 8.2 -10.77Q8.35 -10.62 8.35 -10.4V-9.69Q8.79 -10.27 9.53 -10.69Q10.28 -11.11 11.31 -11.13Q13.72 -11.17 14.65 -9.29Q15.13 -10.1 16.04 -10.62Q16.94 -11.13 18.03 -11.13Q19.12 -11.13 20.01 -10.63Q20.89 -10.13 21.41 -9.11Q21.93 -8.1 21.93 -6.51V-0.52Q21.93 -0.3 21.78 -0.15Q21.63 0 21.41 0H19.34Q19.12 0 18.98 -0.15Q18.83 -0.3 18.83 -0.52V-6.35Q18.83 -7.2 18.58 -7.69Q18.33 -8.18 17.92 -8.4Q17.51 -8.61 17.01 -8.61Q16.57 -8.61 16.16 -8.4Q15.74 -8.18 15.48 -7.69Q15.22 -7.2 15.22 -6.35V-0.52Q15.22 -0.3 15.08 -0.15Q14.93 0 14.71 0H12.64Q12.42 0 12.27 -0.15Q12.12 -0.3 12.12 -0.52V-6.35Q12.12 -7.2 11.87 -7.69Q11.61 -8.18 11.2 -8.4Q10.79 -8.61 10.3 -8.61Q9.87 -8.61 9.45 -8.39Q9.04 -8.17 8.77 -7.69Q8.51 -7.2 8.51 -6.36V-0.52Q8.51 -0.3 8.36 -0.15Q8.21 0 7.99 0Z';
const LOVER_WORD = 'M-26.77 0Q-26.99 0 -27.14 -0.15Q-27.29 -0.3 -27.29 -0.52V-14.18Q-27.29 -14.4 -27.14 -14.55Q-26.99 -14.7 -26.77 -14.7H-24.43Q-24.21 -14.7 -24.06 -14.55Q-23.91 -14.4 -23.91 -14.18V-2.82H-17.4Q-17.17 -2.82 -17.02 -2.67Q-16.87 -2.53 -16.87 -2.29V-0.52Q-16.87 -0.3 -17.02 -0.15Q-17.17 0 -17.4 0ZM-10.31 0.21Q-12.04 0.21 -13.21 -0.37Q-14.39 -0.94 -15.01 -2.01Q-15.63 -3.08 -15.7 -4.52Q-15.73 -4.93 -15.73 -5.47Q-15.73 -6.01 -15.7 -6.4Q-15.63 -7.86 -14.98 -8.92Q-14.33 -9.98 -13.16 -10.55Q-11.98 -11.13 -10.31 -11.13Q-8.64 -11.13 -7.46 -10.55Q-6.29 -9.98 -5.64 -8.92Q-4.99 -7.86 -4.92 -6.4Q-4.88 -6.01 -4.88 -5.47Q-4.88 -4.93 -4.92 -4.52Q-4.99 -3.08 -5.61 -2.01Q-6.23 -0.94 -7.41 -0.37Q-8.58 0.21 -10.31 0.21ZM-10.31 -2.11Q-9.28 -2.11 -8.76 -2.74Q-8.23 -3.38 -8.18 -4.63Q-8.16 -4.94 -8.16 -5.46Q-8.16 -5.98 -8.18 -6.29Q-8.23 -7.53 -8.76 -8.17Q-9.28 -8.81 -10.31 -8.81Q-11.33 -8.81 -11.86 -8.17Q-12.39 -7.53 -12.44 -6.29Q-12.46 -5.98 -12.46 -5.46Q-12.46 -4.94 -12.44 -4.63Q-12.39 -3.38 -11.86 -2.74Q-11.33 -2.11 -10.31 -2.11ZM0.77 0Q0.45 0 0.29 -0.16Q0.13 -0.32 0.03 -0.53L-3.92 -10.27Q-3.96 -10.36 -3.96 -10.46Q-3.96 -10.65 -3.82 -10.78Q-3.68 -10.92 -3.49 -10.92H-1.46Q-1.19 -10.92 -1.06 -10.78Q-0.92 -10.64 -0.88 -10.51L1.71 -3.58L4.3 -10.51Q4.36 -10.64 4.49 -10.78Q4.62 -10.92 4.88 -10.92H6.92Q7.11 -10.92 7.25 -10.78Q7.38 -10.65 7.38 -10.46Q7.38 -10.36 7.35 -10.27L3.4 -0.53Q3.32 -0.32 3.15 -0.16Q2.98 0 2.66 0ZM13.61 0.21Q11.21 0.21 9.79 -1.13Q8.37 -2.48 8.29 -5.04Q8.28 -5.21 8.28 -5.49Q8.28 -5.77 8.29 -5.93Q8.36 -7.56 9.02 -8.72Q9.68 -9.89 10.85 -10.51Q12.02 -11.13 13.6 -11.13Q15.37 -11.13 16.55 -10.41Q17.73 -9.69 18.33 -8.43Q18.93 -7.18 18.93 -5.56V-5.08Q18.93 -4.86 18.77 -4.72Q18.62 -4.57 18.4 -4.57H11.55Q11.55 -4.56 11.55 -4.51Q11.55 -4.45 11.55 -4.41Q11.57 -3.74 11.8 -3.18Q12.03 -2.62 12.49 -2.28Q12.94 -1.94 13.59 -1.94Q14.09 -1.94 14.43 -2.1Q14.77 -2.25 14.99 -2.46Q15.22 -2.67 15.32 -2.8Q15.51 -3.03 15.63 -3.09Q15.74 -3.14 15.98 -3.14H18.18Q18.38 -3.14 18.52 -3.02Q18.65 -2.9 18.63 -2.7Q18.61 -2.35 18.29 -1.85Q17.96 -1.36 17.33 -0.89Q16.71 -0.41 15.77 -0.1Q14.83 0.21 13.61 0.21ZM11.55 -6.49H15.67V-6.54Q15.67 -7.29 15.42 -7.85Q15.18 -8.41 14.71 -8.72Q14.25 -9.03 13.6 -9.03Q12.95 -9.03 12.49 -8.72Q12.02 -8.41 11.79 -7.85Q11.55 -7.29 11.55 -6.54ZM21.54 0Q21.32 0 21.17 -0.15Q21.02 -0.3 21.02 -0.52V-10.39Q21.02 -10.61 21.17 -10.77Q21.32 -10.92 21.54 -10.92H23.59Q23.81 -10.92 23.96 -10.77Q24.11 -10.61 24.11 -10.39V-9.55Q24.64 -10.21 25.41 -10.56Q26.19 -10.92 27.18 -10.92H28.08Q28.3 -10.92 28.45 -10.77Q28.59 -10.62 28.59 -10.4V-8.58Q28.59 -8.36 28.45 -8.21Q28.3 -8.07 28.08 -8.07H26.25Q25.31 -8.07 24.79 -7.55Q24.27 -7.03 24.27 -6.09V-0.52Q24.27 -0.3 24.12 -0.15Q23.97 0 23.75 0Z';
const GYM_AT = fit(0.92, 0.92, 100, 128, 100, 132);
const GYM = `
  <g class="py-gym"><g transform="${GYM_AT}">
    <path class="py-shirt" d="${SHIRT}" fill="${WHITE}" ${LINE} stroke-width="3.6"/>
    <g class="py-dumbbell py-dumbbell-l" transform="translate(9 4)"><path d="M30.6 129.6L53.4 137.2" ${LINE} stroke-width="3"/>
      <ellipse cx="28.8" cy="128.8" rx="3.4" ry="5.7" fill="${PEN}" transform="rotate(18.5 28.8 128.8)"/>
      <ellipse cx="55.3" cy="137.8" rx="3.4" ry="5.7" fill="${PEN}" transform="rotate(18.5 55.3 137.8)"/></g>
    <g class="py-dumbbell py-dumbbell-r" transform="rotate(-8 135 137.4)"><path d="M131 137.4H139" ${LINE} stroke-width="2.4"/>
      <ellipse cx="128.6" cy="137.4" rx="2.8" ry="6.4" fill="${PEN}"/><ellipse cx="141.4" cy="137.4" rx="2.6" ry="6" fill="${PEN}"/></g>
    <g class="py-belly-words" fill="${BLUE}">
      <path d="${GYM_WORD}" transform="translate(95.5 151.6) rotate(-2)"/>
      <path d="${LOVER_WORD}" transform="translate(96.2 181.2) rotate(1.5)"/>
    </g>
  </g></g>`;

// Feet: two flat-bottomed, rounded orange ovals, 28 across with an ink outline, toes turned 7° out, peeking
// from under the body's bottom curve (drawn behind it).
function foot(cx, bottom, w, h, turn) {
  const x0 = cx - w / 2; const x1 = cx + w / 2; const r = 3.4; const p = (x, y) => `${r1(x)} ${r1(y)}`;
  const d = `M${p(x0, bottom - r)}Q${p(x0, bottom)} ${p(x0 + r, bottom)}H${r1(x1 - r)}Q${p(x1, bottom)} ${p(x1, bottom - r)}C${p(x1 + 1, bottom - h * 1.15)} ${p(x0 - 1, bottom - h * 1.15)} ${p(x0, bottom - r)}Z`;
  return `<path d="${d}" fill="${ORANGE}" ${LINE} stroke-width="3.6" transform="rotate(${turn} ${r1(cx)} ${r1(bottom)})"/>`;
}
const FEET = `<g class="py-feet">${foot(70, 236.2, 28, 13.5, -7)}${foot(130, 236.2, 28, 13.5, 7)}</g>`;

// ---------- Gear, drawn for the egg (derived: the founder has not drawn any gear yet) ----------
// The pieces keep their earlier shapes and colours, placed on the body with these fits (see fit).
const ON_BACK = fit(1.2, 1.3, 60.5, 66, 100, 135);      // the backpack, behind the body: a little shows past each side
const ON_COAT = fit(2.4, 1.55, 60.5, 66, 100, 117);     // the conductor jacket, open wide enough for the words
const ON_NECK = fit(1.05, 1.1, 60.5, 94, 100, 129.5);   // the scarf, low on the neck, clear of the open beak
const STRAPS_AT = fit(0.62, 0.82, 100, 93, 100, 132);   // the straps, over the narrower shoulders
// Hats sit on the round head, smaller than on the old wide head, each placed so its brim clears both eyes'
// highlights; tall or wide ones a little smaller still.
const HAT_FIT = {
  cap: fit(1.45, 1.45, 60.5, 44, 100, 79.7), conductor: fit(1.41, 1.41, 60.5, 44, 100, 83.5),
  'hat-bobble': fit(1.41, 1.41, 60.5, 44, 100, 77.2), 'hat-sun': fit(1.2, 1.2, 60.5, 44, 100, 79.6), 'hat-party': fit(1.2, 1.2, 60.5, 36, 100, 79),
};

const backpack = () => `
  <g class="py-backpack"><g transform="${ON_BACK}">
    <path d="M10 76Q10 66 20 66H101Q111 66 111 76V118Q111 128 101 128H20Q10 128 10 118Z" fill="#8A4E22"/>
    <path d="M14 66H107Q111 66 111 72V78H10V72Q10 66 14 66Z" fill="#B8763A"/>
    <circle cx="13.6" cy="104" r="3.2" fill="#FF6B4A"/>
  </g></g>`;
// The straps go over the shoulders and round to the back, clear of the words on the belly.
const STRAPS = `
  <g class="py-straps"><g transform="${STRAPS_AT}">
    <path d="M40.5 93C33 99.5 27 108.5 22.6 119.5L30.6 123.5C34.2 113.6 39.6 105.6 46.5 99.6Z" fill="#B8763A" stroke="#8A4E22" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M159.5 93C167 99.5 173 108.5 177.4 119.5L169.4 123.5C165.8 113.6 160.4 105.6 153.5 99.6Z" fill="#B8763A" stroke="#8A4E22" stroke-width="1.4" stroke-linejoin="round"/>
  </g></g>`;
const jacket = (id) => `
  <g class="py-outfit">
    <g clip-path="url(#${id}-body)"><g transform="${ON_COAT}">
      <path d="M14 96L44 100L49 114L44.5 126L43 146L14 146Z" fill="#2F3A52"/>
      <path d="M107 96L77 100L72 114L76.5 126L78 146L107 146Z" fill="#2F3A52"/>
      <path d="M44 100L49 114L44.5 126L43 146M77 100L72 114L76.5 126L78 146" fill="none" stroke="#E9A825" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M22 99Q34 102 44 100M99 99Q87 102 77 100" fill="none" stroke="#4A5876" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="40.5" cy="112" r="2.8" fill="#E9A825"/><circle cx="40.5" cy="112" r="1.1" fill="#B8861A"/>
      <circle cx="40" cy="126" r="2.8" fill="#E9A825"/><circle cx="40" cy="126" r="1.1" fill="#B8861A"/>
      <circle cx="80.5" cy="112" r="2.8" fill="#E9A825"/><circle cx="80.5" cy="112" r="1.1" fill="#B8861A"/>
      <circle cx="81" cy="126" r="2.8" fill="#E9A825"/><circle cx="81" cy="126" r="1.1" fill="#B8861A"/>
    </g></g>
    <path d="${BODY}" fill="none" ${LINE} stroke-width="3.6" clip-path="url(#${id}-low)"/>
  </g>`;

// The scarf: a coral knit band with two stripe lines, and one tail that lags behind (its own group). It sits
// low on the neck, under the open beak and over the shirt's neckline; the knot and tail hang on the right,
// tucked behind the right flipper and clear of the words and the dumbbell.
const SCARF_BAND = `
  <path d="M15.5 83.5Q60 95.5 105.5 82.5L105 93Q60 106.5 16 94Z" fill="#FF6B4A"/>
  <path d="M18 88.4Q60.5 99.8 103.4 87.6M18.6 91.6Q60 103 103.6 90.8" fill="none" stroke="#FFB199" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="5.5 2.6"/>
  <path d="M16.2 93.6Q60 106 104.8 92.6" fill="none" stroke="#E5532F" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>`;
const SCARF_TAIL = `
  <g transform="translate(26 0)"><g class="py-scarf-tail">
    <path d="M74 97C76 108.5 75 118.5 79.5 129L89.5 126C85.5 115.5 86.5 105.5 83.5 95Z" fill="#FF6B4A"/>
    <path d="M78 104.5Q81.5 104 84.6 102.6M79.2 114Q82.6 113.4 86 111.8" fill="none" stroke="#FFB199" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M81 129.5l-.8 4.4M84.6 128.5l-.2 4.6M88 127.2l.4 4.4" stroke="#E5532F" stroke-width="1.6" stroke-linecap="round"/>
  </g></g>`;
// Riding, the tail streams back out of the cab window.
const SCARF_WIND = `
  <g class="py-scarf-tail is-wind">
    <path d="M30 92C18 86 6 94-14 82L-10 99C4 106 18 101 31 102Z" fill="#FF6B4A"/>
    <path d="M14 89.6L11.8 100.4M0 88.6L-2 99.6" stroke="#E5532F" stroke-width="2" stroke-linecap="round"/>
  </g>`;
// Riding in the Today hero's open cab, a shorter tail: it streams back only as far as Pengu's left flipper,
// so it stays on the card at the route's left edge.
const SCARF_RIDE = `
  <g class="py-scarf-tail is-wind">
    <path d="M30 92C22 88 14 93 4 86L6 100C14 104 22 101 31 102Z" fill="#FF6B4A"/>
    <path d="M15.4 90.2L13.6 100.8" stroke="#E5532F" stroke-width="2" stroke-linecap="round"/>
  </g>`;
const scarf = (pose) => `<g class="py-scarf"><g transform="${ON_NECK}">${pose === 'ride' ? SCARF_RIDE : pose === 'cab' ? SCARF_WIND : SCARF_TAIL}${SCARF_BAND}<ellipse cx="${pose === 'cab' || pose === 'ride' ? 78.5 : 104.5}" cy="97.5" rx="6" ry="5" fill="#F25A3A"/></g></g>`;

// Hats, drawn in their own small space (the reward face uses them too, at its own size).
const HATS = {
  cap: `
    <g transform="rotate(-7 60 30)">
      <path d="M32.5 36C32 21 45 10 60.5 10C76 10 88.5 20 88.5 34Q60.5 42 32.5 36Z" fill="#FFCE3A"/>
      <path d="M60.5 10.5Q50 19 47.5 37M60.5 10.5Q71 19 73.5 37" fill="none" stroke="#E3A21A" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="47" cy="20" rx="6" ry="2.6" fill="#FFFFFF" opacity=".5" transform="rotate(-30 47 20)"/>
      <circle cx="60.5" cy="10.5" r="3" fill="#FF6B4A"/>
      <path d="M30 35Q60 44.5 92 31.5Q99 33 95.5 37.5Q62 50 29.5 40Z" fill="#F2B92E"/>
    </g>`,
  conductor: `
    <path d="M35 38L32 15Q60.5 6 89 15L86 38Q60.5 44 35 38Z" fill="#2F3A52"/>
    <path d="M32 15Q60.5 6 89 15Q60.5 22 32 15Z" fill="#4A5876"/>
    <path d="M34 30.5Q60.5 36.5 87 30.5L86 38Q60.5 44 35 38Z" fill="#E9A825"/>
    <circle cx="60.5" cy="23" r="4.4" fill="#E9A825"/><circle cx="60.5" cy="23" r="1.8" fill="#2F3A52"/>
    <path d="M37 38Q60.5 50 84 38Q60.5 44 37 38Z" fill="#141213"/>`,
  'hat-bobble': `
    <path d="M31 39C31 22 44 11 60.5 11C77 11 90 22 90 39Q60.5 46.5 31 39Z" fill="#F7BFDF"/>
    <path d="M33.6 30.5Q60.5 37.5 87.4 30.5M38.8 20.8Q60.5 26.8 82.2 20.8" fill="none" stroke="#F7EBD8" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M30 34Q60.5 42 91 34L90 43Q60.5 51 31 43Z" fill="#F7EBD8"/>
    <path d="M38 37.5v6.6M46 39.4v7M53.5 40.5v7M60.5 41v7M67.5 40.5v7M75 39.4v7M83 37.5v6.6" stroke="#E2D2B8" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="60.5" cy="8.5" r="7" fill="#E99BCB"/><circle cx="58.2" cy="6.2" r="2.2" fill="#FFFFFF" opacity=".7"/>`,
  'hat-sun': `
    <path d="M10 38Q60.5 25 111 38Q60.5 53 10 38Z" fill="#F7EBD8" stroke="#E2D2B8" stroke-width="1.2"/>
    <path d="M37 36.5C37 19 45.5 11 60.5 11C75.5 11 84 19 84 36.5Q60.5 42 37 36.5Z" fill="#F2E3C6"/>
    <path d="M37.3 30Q60.5 35.5 83.7 30L84 36.5Q60.5 42 37 36.5Z" fill="#FF6B4A"/>
    <ellipse cx="48" cy="19.5" rx="5.2" ry="2.4" fill="#FFFFFF" opacity=".55" transform="rotate(-30 48 19.5)"/>`,
  'hat-party': `
    <path d="M47 34L60.5-6L74 34Q60.5 39.5 47 34Z" fill="#FFCE3A"/>
    <circle cx="56.2" cy="20" r="2.2" fill="#FF6B4A"/><circle cx="64.6" cy="11.5" r="2" fill="#FF6B4A"/><circle cx="62.4" cy="27.4" r="2.3" fill="#FF6B4A"/><circle cx="54.6" cy="31" r="1.8" fill="#FF6B4A"/><circle cx="60.2" cy="3" r="1.5" fill="#FF6B4A"/>
    <path d="M47 34Q60.5 39.5 74 34" fill="none" stroke="#E3A21A" stroke-width="2" stroke-linecap="round"/>
    <circle cx="60.5" cy="-6" r="4.6" fill="#FF6B4A"/><circle cx="59" cy="-7.4" r="1.4" fill="#FFFFFF" opacity=".7"/>`,
};

// The lamp base and its glow (the Pengu tab's showcase), sized to Pengu's body (x 41.7 to 158.3). The dish
// is a little wider than the body where Pengu sits in it; its depth and the line it stands on are unchanged.
// The glow is an oval behind Pengu that has faded out by Pengu's edges, so it lights Pengu from behind
// without washing over the train beside it.
const DISH_W = 64;                                    // the dish's half-width
const DISH_K = DISH_W / 50;                           // its drawing is 100 wide (x 10.5 to 110.5), drawn 1.65289x deep
const HALO = { cx: 100, cy: 140, rx: 64, ry: 104 };

// Pengu wearing `look` (from state.look()), as markup in its own space.
// pose: "stand", "cab", "bust" or "ride" (the Today hero: riding in the open cab of his engine, feet out
// of sight in the cab, scarf streaming, right flipper waving, shirt on). base: sit in the lamp base (stand only).
// mood: "open" (the drawing), "happy" (flippers up, happy eyes) or "rest" (eyes closed, beak closed,
// flippers tucked, a small z). Happy and rest are derived from the drawing.
// The bust (the head: the avatar, heads, toasts, the postcard, the window) never carries the shirt: its crop
// ends above the words, so only a sliver of the neckline would show. It is cut off at the bottom of its box
// (id-crop), so the egg never hangs out below a heading or a toast; above and to the sides it is open, so a
// hat may still rise past the box. The cut sits outside .py-pengu, so a hop lifts Pengu inside it.
const BUST_BOX = [44, 19, 112, 119.4];   // x, y, width, height in Pengu's space
// The goal cards (Today's first goal, the reward sheet's next goal) preview a piece of gear before it is
// unlocked, and the scarf (low on the neck) and the backpack's straps (on the shoulders) sit below the head
// crop. So these cards show the bust in a wider box of the same shape and hat room: the head and shoulders.
// Their frames cut the bottom fifth off (pengu.css), and the scarf and the tops of the straps still show.
const GOAL_BOX = [24, 19, 152, 162];
function penguMarkup(look, { pose = 'stand', base = false, mood = 'open', box = BUST_BOX } = {}) {
  const id = `pg${++uid}`;
  const lamp = pose === 'stand' && base;
  const crop = pose === 'bust';
  const eyes = EYES[mood] || EYES.open;
  const turnL = mood === 'happy' ? `rotate(118 ${PIVOT_L})` : mood === 'rest' ? `rotate(-14 ${PIVOT_L})` : '';
  const turnR = pose === 'cab' || pose === 'ride' || mood === 'happy' ? `rotate(-118 ${PIVOT_R})` : mood === 'rest' ? `rotate(14 ${PIVOT_R})` : '';
  const markup = `
    <defs><clipPath id="${id}-body"><path d="${BODY}"/></clipPath>${mood === 'rest' ? '' : mouthClip(id)}${look.outfit ? `<clipPath id="${id}-low"><rect x="0" y="150" width="200" height="92"/></clipPath>` : ''}${crop ? `<clipPath id="${id}-crop"><rect x="-100" y="-100" width="400" height="${r1(box[1] + box[3] + 100)}"/></clipPath>` : ''}${lamp ? `
      <radialGradient id="${id}-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".45" stop-color="#FDE6F3" stop-opacity=".6"/><stop offset="1" stop-color="#FDE6F3" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8763A"/><stop offset=".55" stop-color="#8A4E22"/><stop offset="1" stop-color="#5E3414"/></linearGradient>` : ''}</defs>
    ${lamp ? `<ellipse class="py-halo" cx="${HALO.cx}" cy="${HALO.cy}" rx="${HALO.rx}" ry="${HALO.ry}" fill="url(#${id}-halo)"/><ellipse cx="100" cy="208.3" rx="${DISH_W}" ry="18.2" fill="#5E3414"/>` : ''}
    ${crop ? `<g clip-path="url(#${id}-crop)">` : ''}<g class="py-pengu">
      ${look.backpack ? backpack() : ''}
      ${pose === 'stand' && !base ? FEET : ''}
      <g class="py-body"><path d="${BODY}" fill="${PINK}"/></g>
      ${inner(id)}
      <path class="py-outline" d="${BODY}" fill="none" ${LINE} stroke-width="5.4"/>
      ${BLUSH_MARKUP}
      ${pose === 'cab' || pose === 'bust' ? '' : GYM}
      ${look.outfit ? jacket(id) : ''}
      ${look.backpack ? STRAPS : ''}
      ${look.scarf ? scarf(pose) : ''}
      ${flipper('l', FLIP_L, turnL)}
      ${flipper('r', FLIP_R, turnR)}
      <g class="py-eye py-eye-l">${eyes[0]}</g>
      <g class="py-eye py-eye-r">${eyes[1]}</g>
      <g class="py-beak">${beak(id, mood)}</g>
      ${mood === 'rest' ? `<path class="py-zz" d="M139 34H148L139 44H148" fill="none" ${LINE} stroke-width="2.2"/>` : ''}
      ${look.hat && HATS[look.hat] ? `<g class="py-hat"><g transform="${HAT_FIT[look.hat] || HAT_FIT.cap}">${HATS[look.hat]}</g></g>` : ''}
    </g>${crop ? '</g>' : ''}
    ${lamp ? `<g transform="translate(100 0) scale(${DISH_K} 1.65289) translate(-60.5 0)">
      <path d="M10.5 126Q10.5 137.5 60.5 137.5Q110.5 137.5 110.5 126V140Q110.5 152 60.5 152Q10.5 152 10.5 140Z" fill="url(#${id}-base)"/>
      <path d="M10.5 126Q10.5 137.5 60.5 137.5Q110.5 137.5 110.5 126" fill="none" stroke="#D49A5E" stroke-width="2" stroke-linecap="round"/>
      <path d="M11.5 141Q12 150.5 60.5 150.5Q109 150.5 109.5 141" fill="none" stroke="#5E3414" stroke-width="1.4" stroke-linecap="round" opacity=".7"/></g>` : ''}`;
  return markup;
}

// The legibility rule: the belly words and both dumbbells show only where Pengu is on screen at 120px
// tall or more (the Today hero and the Pengu tab's showcase, at phone widths); smaller, the plain body and
// face show. pengu.css hides .py-gym unless the drawing carries .is-gym, which this sets from Pengu's
// measured height and keeps up to date as the drawing resizes. A drawing that is never on screen (the saved
// postcard picture) has no stylesheet and keeps them: it is drawn large.
export const GYM_MIN_PX = 120;
export function fitGym(svg) {
  if (typeof ResizeObserver !== 'function' || !svg.querySelector('.py-gym')) return svg;
  const body = svg.querySelector('.py-body');
  const watch = new ResizeObserver(() => {
    if (!svg.isConnected) { watch.disconnect(); return; }
    const tall = body.getBoundingClientRect().height;
    if (tall) svg.classList.toggle('is-gym', tall >= GYM_MIN_PX);
  });
  watch.observe(svg);
  return svg;
}

function svgEl(viewBox, cls) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg;
}

// bust: the head, with room above for a hat; for the narrower egg (Dec 8) a tighter box of the same shape as
// before (0.938 wide to tall), so every place that shows a bust keeps its size. goal: the head and shoulders,
// in the same shape (GOAL_BOX).
const VIEW = { stand: '0 0 200 240', lamp: '-26.4 -33.1 252.9 297.5', bust: BUST_BOX.join(' '), goal: GOAL_BOX.join(' ') };

// pose: 'stand' (full body), 'bust' (the head, for the avatar and toasts), 'goal' (the head and shoulders,
// for the goal cards). base: the lamp base. mood: see penguMarkup. (The old option name `view` still works.)
export function penguFigure(look, { cls = '', pose, view, base = false, mood = 'open' } = {}) {
  const p = pose || view || 'stand';
  const crop = p === 'bust' || p === 'goal';
  const svg = svgEl(crop ? VIEW[p] : base ? VIEW.lamp : VIEW.stand, `py-art py-pengu-art ${cls}`.trim());
  svg.innerHTML = penguMarkup(look, { pose: crop ? 'bust' : 'stand', base, mood, box: p === 'goal' ? GOAL_BOX : BUST_BOX });
  return fitGym(svg);
}

// The big simple face that rises like a sun on the reward sheet: Pengu happy, in the same two tones: the
// smooth pink dome of the head with Pengu's own face on it at 2.1× (FACE_AT, anchored on the eye line): the
// white heart-topped mask, matching happy eyes, the blush and the big open orange beak with its tongue. It
// wears the same hat as Pengu (the face is only the top of the head, so the scarf and pack stay out of view).
// The space above the dome is kept for hats, with or without one, so the face never shifts.
const FACE_HAT = 'translate(63 2) scale(2)';
const FACE_DOME = 'M6 170C6 92 86 42 181 42C276 42 354 94 354 170';
const FACE_AT = `translate(180 104.6) scale(2.1) translate(${-FACE_X} ${-EYE_Y})`;
export function faceFigure(cls = '', look = {}) {
  const svg = svgEl('0 -26 360 196', `py-art py-face ${cls}`.trim());
  const id = `pf${++uid}`;
  const hat = look.hat && HATS[look.hat] ? `<g class="py-hat"><g transform="${FACE_HAT}">${HATS[look.hat]}</g></g>` : '';
  svg.innerHTML = `
    <defs><clipPath id="${id}-dome"><path d="${FACE_DOME}Z"/></clipPath>${mouthClip(id)}</defs>
    <g class="py-face-body">
      <path d="${FACE_DOME}Z" fill="${PINK}"/>
      <g class="py-inner" fill="${WHITE}" clip-path="url(#${id}-dome)"><path class="py-face-front" d="${FACE_FRONT}" transform="${FACE_AT}"/></g>
      <path d="${FACE_DOME}" fill="none" ${LINE} stroke-width="7.5"/>
      <g transform="${FACE_AT}">${BLUSH_MARKUP}${EYES.happy.join('')}<g class="py-beak">${beak(id, 'happy')}</g></g>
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

// The engine's face, the same on both trains: Pengu's dot eyes (with his white shine when they are ink),
// his blush and a small smile, drawn in the paint's own ink colour so it reads on every paint (cream on
// navy and charcoal, ink on coral, sunny and pink). k scales it; (cx, cy) is the middle of the eyes.
function trainFace(p, cx, cy, k) {
  const ex = 6 * k, er = 2.7 * k;
  const shine = p.ink === PEN ? [-1, 1].map((s) => `<circle cx="${r1(cx + s * ex - 0.8 * k)}" cy="${r1(cy - 1 * k)}" r="${r1(0.95 * k)}" fill="${WHITE}"/>`).join('') : '';
  return `<g class="py-train-face">${[-1, 1].map((s) => `<circle cx="${r1(cx + s * ex)}" cy="${cy}" r="${r1(er)}" fill="${p.ink}"/>`).join('')}${shine}`
    + `${cheek(r1(cx - 10.5 * k), r1(cy + 6 * k), 0.55 * k)}${cheek(r1(cx + 10.5 * k), r1(cy + 6 * k), 0.55 * k)}`
    + `<path d="M${r1(cx - 3.1 * k)} ${r1(cy + 5.1 * k)}Q${cx} ${r1(cy + 8.5 * k)} ${r1(cx + 3.1 * k)} ${r1(cy + 5.1 * k)}" fill="none" stroke="${p.ink}" stroke-width="${r1(1.9 * k)}" stroke-linecap="round"/></g>`;
}
// A box with small top corners and big round bottom ones: the bathtub cab both engines share.
const tub = (x, y, w, h, rt, rb) => `M${x + rt} ${y}H${x + w - rt}Q${x + w} ${y} ${x + w} ${y + rt}V${y + h - rb}Q${x + w} ${y + h} ${x + w - rb} ${y + h}H${x + rb}Q${x} ${y + h} ${x} ${y + h - rb}V${y + rt}Q${x} ${y} ${x + rt} ${y}Z`;

// A wheel: a true circle (so it can spin) with red spokes in their own group and a Pengu-pink hub.
const wheel = (cx, cy, r, rim) => `
  <g class="py-wheel">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#232C40" stroke="${rim}" stroke-width="2.5"/>
    <g class="py-spokes"><path d="M${cx} ${cy - r + 3}V${cy + r - 3}M${cx - r + 3} ${cy}H${cx + r - 3}${r > 12 ? `M${cx - r * 0.6} ${cy - r * 0.6}L${cx + r * 0.6} ${cy + r * 0.6}M${cx + r * 0.6} ${cy - r * 0.6}L${cx - r * 0.6} ${cy + r * 0.6}` : ''}" stroke="#D9472C" stroke-width="2.6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy - r + 4.5}" r="1.4" fill="#D9472C"/></g>
    <circle cx="${cx}" cy="${cy}" r="${r1(Math.max(3, r * 0.21))}" fill="${PINK}"/>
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
// The same character as the Today hero, in this train's own proportions and with its gradients and brass:
// a bathtub cab, a fat round boiler with the face near its front, a short stack under a dome cap, and big
// wheels with Pengu-pink hubs. Anchors kept from before: the picture (300 × 168, 412 wide with the car),
// the cowcatcher's tip (288.4, 140), and every wheel standing on y 143.
function trainMarkup(look, { rider = true, night = false } = {}) {
  const id = `tr${++uid}`;
  const p = PAINT_COLORS[look.paint] || NAVY;
  const acc = look.paint === 'coral' ? '#D9472C' : '#FF6B4A';   // coral trim; warm red on the coral engine
  const o = `stroke="${INK}" stroke-opacity=".75" stroke-width="2.3"`;   // the same weight as Pengu's outline
  const lamp = look.headlamp
    ? `<circle cx="252" cy="42" r="10" fill="${p.hi}" ${o}/>
       <g class="py-lamp"><path class="py-lamp-cone" d="M262 42L300 26V58Z" fill="#FFE08A" opacity="${night ? 0.42 : 0.26}"/>
       <circle cx="256" cy="42" r="17" fill="#FFE08A" opacity="${night ? 0.32 : 0.2}"/><circle cx="256" cy="42" r="10" fill="#FFE08A" opacity=".45"/>
       <circle cx="256" cy="42" r="6" fill="#FFE08A"/></g>`
    : `<circle cx="252" cy="42" r="10" fill="${p.hi}" ${o}/><circle cx="256" cy="42" r="6" fill="#8A97B0" stroke="#5C6B8A" stroke-width="1.6"/>`;
  return `
    <defs>
      <linearGradient id="${id}-boiler" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.hi}"/><stop offset=".45" stop-color="${p.body}"/><stop offset="1" stop-color="${p.lo}"/></linearGradient>
      <linearGradient id="${id}-cab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.cab}"/><stop offset="1" stop-color="${p.lo}"/></linearGradient>
      <linearGradient id="${id}-car" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NAVY.hi}"/><stop offset=".5" stop-color="${NAVY.body}"/><stop offset="1" stop-color="${NAVY.lo}"/></linearGradient>
    </defs>
    <g class="py-steam" fill="#EDE8EE"><circle class="py-puff" cx="214" cy="2" r="6"/><circle class="py-puff" cx="200" cy="-2" r="4.6"/><circle class="py-puff" cx="188" cy="-5" r="3.4"/></g>
    ${look.car ? extraCar(id) : ''}
    <rect x="38" y="104" width="222" height="12" rx="6" fill="#161C2A"/>
    <path d="${softRect(94, 97, 158, 9, 4.5, { seed: 2 })}" fill="${p.rim}"/>
    <path d="${softRect(96, 46, 154, 54, 27, { seed: 3, amp: 0.7 })}" fill="url(#${id}-boiler)" ${o}/>
    <path d="M110 53.5Q170 50 230 53" fill="none" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/>
    <path d="M128.4 46.6L128 99.6M170.6 46.4L170.2 99.8" stroke="${p.lo}" stroke-width="5.4"/>
    <path d="M104 70.6Q150 69.8 186 70.4" fill="none" stroke="#E9A825" stroke-width="2.4" stroke-linecap="round"/>
    ${look.decal && DECALS[look.decal] ? DECALS[look.decal] : ''}
    ${trainFace(p, 212, 66, 1.6)}
    <path d="${softRect(234, 48, 22, 54, 11, { seed: 4 })}" fill="${p.lo}" ${o}/>
    <path d="${softRect(203, 30, 24, 22, 10, { seed: 5, amp: 0.4 })}" fill="${p.body}" ${o}/>
    <path d="M196 26Q196 10 215 10Q234 10 234 26Q234 31 229 31H201Q196 31 196 26Z" fill="${p.hi}" stroke="${INK}" stroke-opacity=".75" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M203.5 18Q208 13.6 214.5 13" fill="none" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${softRect(197, 24, 36, 8, 4, { seed: 6, amp: 0.4 })}" fill="${acc}" ${o}/>
    <path d="${softRect(160, 30, 26, 20, 11, { seed: 7, amp: 0.4 })}" fill="${p.hi}" ${o}/><circle cx="173" cy="30" r="3.4" fill="${p.rim}"/>
    <path d="M133 40h18M134 40v12M150 40v12" stroke="${p.rim}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <path d="M136 53C136 45 139 42 142 42C145 42 148 45 148 53Z" fill="#E9A825"/><circle cx="142" cy="40" r="1.8" fill="#E9A825"/>
    ${lamp}
    <path d="M250 106.6Q252.4 105.2 254.2 107.2L288.4 140H250.4Z" fill="${acc}" stroke="${INK}" stroke-opacity=".75" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M256 112.4V139.6M264 119.2V139.6M272 126.4V139.6M280 133V139.6" stroke="${p.rim}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="${tub(12, 4, 92, 102, 7, 22)}" fill="url(#${id}-cab)" ${o}/>
    <path d="${softRect(22, 12, 72, 70, 10, { seed: 9, amp: 0.6 })}" fill="${night ? '#0F131C' : '#A8D8EA'}" ${o}/>
    ${rider ? `<g class="py-rider"><g transform="translate(21.7 19.7) scale(0.363)">${penguMarkup(look, { pose: 'cab' })}</g></g>` : ''}
    <path d="${tub(12, 80, 92, 26, 4, 22)}" fill="${p.lo}" ${o}/>
    <path d="${softRect(22, 86, 72, 12, 6, { seed: 11, amp: 0.5 })}" fill="${acc}"/>
    <path d="${softRect(4, -4, 108, 12, 6, { seed: 12, amp: 0.5 })}" fill="${acc}" ${o}/>
    <path d="M58 127H206" stroke="${p.rim}" stroke-width="4" stroke-linecap="round"/>
    ${wheel(58, 127, 16, p.rim)}${wheel(114, 122, 21, p.rim)}${wheel(160, 122, 21, p.rim)}${wheel(206, 122, 21, p.rim)}${wheel(244, 131, 12, p.rim)}
    <path class="py-rod" d="M114 122L206 122" stroke="#AEB8CC" stroke-width="3" stroke-linecap="round" opacity=".9"/>`;
}

export function trainFigure(look, { cls = '', rider = true, night = false } = {}) {
  const svg = svgEl(look.car ? '-112 -8 412 168' : '0 -8 300 168', `py-art py-train-art ${cls}`.trim());
  svg.innerHTML = trainMarkup(look, { rider, night });
  return svg;
}

// ---------- The Today hero: Pengu riding in the open cab of a compact engine ----------
// The engine is drawn in Pengu's own 200 × 240 space, so Pengu rides at full size and the engine shares his
// line: ink outlines at 3.6, the weight of his flippers and shirt, and flat paint (no gradients, no shine).
// It is only as long as Pengu is wide plus a short boiler, so the week gets the rail. Pengu is drawn first; the
// cab wall covers his lower body (the shirt's hem tucks in under "Lover") and the wheels stand on the rail
// at y 232. Paint, decal, headlamp and the extra car are the same upgrades as on the big train, and it is
// the same character: a bathtub cab, a fat round boiler wearing the face, a short stack under a dome cap,
// big wheels with Pengu-pink hubs. The decal sits between the first two wheels, where nothing covers it.
const HERO_LINE = `${LINE} stroke-width="3.6"`;
const heroWheel = (cx, cy, r, rim) => `
  <g class="py-wheel">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#232C40" ${HERO_LINE}/>
    <g class="py-spokes"><path d="M${cx} ${cy - r + 3.6}V${cy + r - 3.6}M${cx - r + 3.6} ${cy}H${cx + r - 3.6}" stroke="#D9472C" stroke-width="2.4" stroke-linecap="round"/></g>
    <circle cx="${cx}" cy="${cy}" r="${r > 8 ? 2.8 : 2.2}" fill="${PINK}"/>
  </g>`;
// The extra car: a short navy wagon close-coupled behind the cab (its front tucks behind the cab wall),
// carrying the wooden crate stamped with a fish.
const heroCar = () => `
  <g class="py-car">
    <path d="${softRect(-22, 170, 21, 19, 2, { seed: 31, amp: 0.4 })}" fill="#B8763A" ${HERO_LINE}/>
    <path d="M-19.4 176.6H-3.6M-19.4 182.8H-3.6" stroke="#8A4E22" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M-16.6 179.7c2.4-2.9 6-2.9 8.6 0-2.6 2.9-6.2 2.9-8.6 0Zm8.6 0 3-2.1v4.2Z" fill="none" stroke="#5E3414" stroke-width="1.4" stroke-linejoin="round"/>
    <rect x="-25" y="215" width="30" height="12" rx="3" fill="#161C2A"/>
    <path d="${softRect(-26, 193, 34, 27, 5, { seed: 32, amp: 0.5 })}" fill="${NAVY.body}" ${HERO_LINE}/>
    <path d="${softRect(-29, 188, 33, 8, 4, { seed: 33, amp: 0.4 })}" fill="${CORAL}" ${HERO_LINE}/>
    ${heroWheel(-18, 225, 7, NAVY.rim)}${heroWheel(-2, 225, 7, NAVY.rim)}
  </g>`;
function heroTrain(look, { night = false } = {}) {
  const p = PAINT_COLORS[look.paint] || NAVY;
  const acc = look.paint === 'coral' ? '#D9472C' : CORAL;   // coral trim; warm red on the coral engine
  const lens = look.headlamp
    ? `<g class="py-lamp"><path class="py-lamp-cone" d="M206 190L230 181V199Z" fill="#FFE08A" opacity="${night ? 0.42 : 0.26}"/>
       <circle cx="204" cy="190" r="9" fill="#FFE08A" opacity="${night ? 0.32 : 0.2}"/><circle cx="204" cy="190" r="3.4" fill="#FFE08A"/></g>`
    : `<circle cx="204" cy="190" r="2.8" fill="#8A97B0"/>`;
  return `
    <g class="py-steam" fill="#EDE8EE"><circle class="py-puff" cx="184" cy="150" r="6"/><circle class="py-puff" cx="192" cy="142" r="4.6"/><circle class="py-puff" cx="198" cy="135" r="3.4"/></g>
    ${look.car ? heroCar() : ''}
    <path d="${softRect(6, 189, 160, 39, 19, { seed: 8, amp: 0.6 })}" fill="${p.cab}" ${HERO_LINE}/>
    <path d="${softRect(20, 199, 132, 17, 8.5, { seed: 10, amp: 0.4 })}" fill="${p.lo}"/>
    ${look.decal && DECALS[look.decal] ? `<g transform="translate(64 204) scale(0.72) translate(-152 -86)">${DECALS[look.decal]}</g>` : ''}
    <path d="${softRect(152, 189, 50, 39, 19.5, { seed: 3, amp: 0.5 })}" fill="${p.body}" ${HERO_LINE}/>
    <path d="M162 191.4V226" stroke="#E9A825" stroke-width="2.4" stroke-linecap="round"/>
    ${trainFace(p, 183.5, 202.5, 1)}
    <path d="${softRect(2, 186, 180, 10, 5, { seed: 12, amp: 0.4 })}" fill="${acc}" ${HERO_LINE}/>
    <path d="${softRect(174, 174, 18, 15, 7, { seed: 5, amp: 0.3 })}" fill="${p.body}" ${HERO_LINE}/>
    <path d="M169 171Q169 159.5 183 159.5Q197 159.5 197 171Q197 175.5 193 175.5H173Q169 175.5 169 171Z" fill="${p.hi}" ${HERO_LINE}/>
    <path d="${softRect(170, 171.5, 26, 6, 3, { seed: 6, amp: 0.3 })}" fill="${acc}" ${HERO_LINE}/>
    <circle cx="200.5" cy="190" r="6.5" fill="${p.hi}" ${HERO_LINE}/>
    ${lens}
    <rect x="12" y="219" width="192" height="12" rx="6" fill="#161C2A"/>
    <path d="M199 210.6Q200.8 209.4 202.2 211.2L216.5 230.6H199Z" fill="${acc}" ${HERO_LINE}/>
    <path d="M203.4 216.6V229.2M207.6 221.6V229.2M211.8 226.6V229.2" stroke="${p.rim}" stroke-width="1.8" stroke-linecap="round"/>
    ${heroWheel(38, 219.5, 12.5, p.rim)}${heroWheel(90, 219.5, 12.5, p.rim)}${heroWheel(140, 219.5, 12.5, p.rim)}${heroWheel(186, 224, 8, p.rim)}
    <path class="py-rod" d="M38 219.5H140" stroke="#AEB8CC" stroke-width="3" stroke-linecap="round" opacity=".9"/>`;
}

// Width ÷ height, and where the front (the cowcatcher's tip) sits across the width: the route stops the
// train with its front at the last filled station. These are the Today hero's numbers (one 220 × 190
// picture, 252 wide with the extra car); pengu.css carries the same ratios.
export const TRAIN_SHAPE = { plain: { ratio: 220 / 190, front: 216.5 / 220 }, car: { ratio: 252 / 190, front: 248.5 / 252 } };

// The Today hero: one drawing — Pengu, big and shirted, riding in the open cab of his engine on the
// route's rail. The engine's nose is the progress marker; the stations sit on the same rail. The picture
// is cropped tight (Pengu's head to the rail), so Pengu's body is 97% of its height.
export function heroFigure(look, { night = false } = {}) {
  const svg = svgEl(look.car ? '-32 44 252 190' : '0 44 220 190', 'py-art py-hero-art');
  svg.innerHTML = `${penguMarkup(look, { pose: 'ride' })}${heroTrain(look, { night })}`;
  return fitGym(svg);
}

// The Pengu tab's showcase: Pengu glowing in the lamp base, stepped out of the cab, with the train and
// its upgrades behind on a short rail. Only Pengu moves (motion.js); the train stays put.
export function sceneFigure(look, cls = '', { night = false } = {}) {
  const x0 = look.car ? -118 : -8;
  const svg = svgEl(`${x0} -14 ${304 - x0} 168`, `py-art ${cls}`.trim());
  svg.innerHTML = `
    <path d="M${x0} 148Q${(x0 + 304) / 2} 146.6 304 148.4" fill="none" stroke="#9A8F88" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    ${trainMarkup(look, { rider: false, night })}
    <g transform="translate(0.5 -15.5) scale(0.67)">${penguMarkup(look, { pose: 'stand', base: true })}</g>`;
  return fitGym(svg);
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
