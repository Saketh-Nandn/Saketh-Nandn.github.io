// One night in the workshop: the sky behind the blueprint follows the scroll.
//   top (About)            early night: deep blueprint blue, lamp just on
//   middle (Skills…Book)   midnight: darkest, lamp at its strongest
//   bottom (Contact)       sunrise: the sky warms to purple, pink and amber,
//                          the stars fade and a warm glow rises from below
// It sets state.skyLamp (lab.js multiplies the lamp by it) and emits
// 'sky:sunrise' once, the first time the sun comes up.
import { bus, state } from './bus.js';

// [progress, top colour, middle colour, bottom colour, lamp, stars, sun]
const STOPS = [
  [0.00, [20, 33, 61], [17, 28, 52], [15, 26, 48], 1.0, 0.7, 0],
  [0.45, [6, 10, 20], [7, 11, 22], [8, 13, 26], 1.35, 1, 0],
  [0.78, [6, 10, 20], [7, 11, 22], [8, 13, 26], 1.35, 1, 0],
  [1.00, [26, 33, 66], [92, 52, 88], [224, 149, 106], 0.5, 0, 1],
];
const mix = (a, b, k) => a + (b - a) * k;
const rgb = (c) => `rgb(${c.map((v) => Math.round(v)).join(',')})`;

export function initSky() {
  const sky = document.querySelector('.sky');
  if (!sky) return;
  const stars = sky.querySelector('.sky-stars');
  let rose = false, queued = false;

  const update = () => {
    queued = false;
    const contact = document.getElementById('contact');
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    // the sun starts coming up as Contact scrolls into view
    const sunStart = contact ? Math.min(0.95, Math.max(0.5, (contact.offsetTop - innerHeight * 1.2) / max)) : 0.78;
    STOPS[2][0] = sunStart; STOPS[1][0] = Math.min(0.45, sunStart - 0.05);
    const p = Math.min(1, Math.max(0, scrollY / max));
    let i = 0; while (i < STOPS.length - 2 && p > STOPS[i + 1][0]) i++;
    const a = STOPS[i], b = STOPS[i + 1], k = (p - a[0]) / Math.max(0.0001, b[0] - a[0]);
    const s = (j) => (Array.isArray(a[j]) ? a[j].map((v, n) => mix(v, b[j][n], k)) : mix(a[j], b[j], k));
    // the sun glow is part of the sky itself (one layer, so no edges anywhere)
    const sun = s(6);
    sky.style.background = `radial-gradient(120% 60% at 50% 115%, rgba(255,190,120,${(0.5 * sun).toFixed(3)}), rgba(255,190,120,0) 70%), linear-gradient(${rgb(s(1))} 0%, ${rgb(s(2))} 55%, ${rgb(s(3))} 100%)`;
    stars.style.opacity = s(5).toFixed(3);
    state.skyLamp = s(4);
    if (!rose && sun > 0.85) { rose = true; bus.emit('sky:sunrise'); }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
}
