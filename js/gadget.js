// Korosuke's back hatch + the big gadget reveal.
//   fetchGadget(): turn round, open the hatch on his back, rummage (junk flies out
//   if he's in a hurry), pull it out, turn to face you, hold it high over his
//   head — flash behind him, sparkles, star eyes, a little chime — and say its name.
//   stowGadget(): turn round, pop it back in, the hatch clicks shut, turn back.
import { state, sleep } from './bus.js';
import { K } from './korosuke.js';
import { sfx } from './gags.js';

const gsap = window.gsap;
const JUNK = ['🧦', '🦆', '🐟', '🍌', '🔩', '🧸'];

/** A bright radial burst behind Korosuke for the reveal. */
export function revealFlash() {
  if (state.reducedMotion) return;
  const r = K.el.getBoundingClientRect();
  const f = document.createElement('div'); f.className = 'reveal-flash';
  const size = Math.max(r.width, r.height) * 2.6;
  Object.assign(f.style, { width: size + 'px', height: size + 'px', left: r.left + r.width / 2 - size / 2 + 'px', top: r.top + r.height * 0.35 - size / 2 + 'px' });
  document.body.appendChild(f);
  gsap.timeline({ onComplete: () => f.remove() })
    .fromTo(f, { scale: 0.2, opacity: 0, rotation: 0 }, { scale: 1, opacity: 1, rotation: 25, duration: 0.35, ease: 'power2.out' })
    .to(f, { rotation: 60, duration: 1.1, ease: 'none' })
    .to(f, { opacity: 0, scale: 1.15, duration: 0.45 }, '-=0.45');
}

/** Junk thrown out of the hatch: up over his shoulder, then down off the screen. */
export function junkOut(emoji = JUNK[(Math.random() * JUNK.length) | 0]) {
  if (state.reducedMotion) return;
  const from = K.robot.pouchScreen?.() || K.robot.handScreen?.() || { x: innerWidth - 120, y: innerHeight - 160 };
  const el = document.createElement('div'); el.className = 'pjunk'; el.textContent = emoji;
  document.body.appendChild(el);
  const px = from.x - 120 - Math.random() * 200, py = Math.max(80, from.y - 260 - Math.random() * 120);
  gsap.timeline({ onComplete: () => el.remove() })
    .set(el, { left: 0, top: 0, x: from.x - 22, y: from.y - 22, scale: 0.4 })
    .to(el, { x: px, duration: 0.6, ease: 'power1.out' })
    .to(el, { y: py, scale: 1.1, rotation: -90, duration: 0.6, ease: 'power2.out' }, '<')
    .to(el, { y: innerHeight + 120, x: px - 50, rotation: -300, duration: 1, ease: 'power2.in' });
}

/**
 * Get a gadget out of the back hatch and reveal it.
 * name: what he announces ("Grabber Stick!"). hurry: junk comes out first.
 * onHold(handXY): called at the top of the reveal, to show the page-drawn gadget in his hand.
 */
export async function fetchGadget(name, { hurry = false, onHold, cancelled = () => false } = {}) {
  const R = K.robot;
  await R.turnAway?.(true);                // his back to you: the hatch
  if (cancelled()) return;
  await R.openHatch?.();
  await R.reachPouch?.(true);              // rummage…
  if (hurry) {
    for (let i = 0; i < 2; i++) { junkOut(); R.toss?.(); await sleep(420); if (cancelled()) return; await R.reachPouch?.(); }
  }
  await sleep(250);
  if (cancelled()) return;
  sfx.pop(true);
  await R.pullOut?.();
  if (cancelled()) return;
  await R.turnBack?.();                    // …and spins round to face you
  if (cancelled()) return;
  revealFlash();
  sfx.jingle();
  const held = R.holdUp?.();
  await sleep(180);
  if (cancelled()) return;
  onHold?.(R.handScreen?.());
  K.say(name);
  await held;
  await sleep(600);
}

/** Put the gadget back in the hatch. */
export async function stowGadget() {
  const R = K.robot;
  await R.endHoldUp?.();
  await R.turnAway?.(true);
  await R.reachPouch?.();
  sfx.pop(false);
  await sleep(200);
  await R.closeHatch?.();
  await R.pouchDone?.();
  await R.turnBack?.();
}
