// Korosuke's funny moments. Each one happens only now and then, and never while
// he is in the middle of explaining something.
//  · dizzy when the visitor scrolls really fast
//  · dozes off (Zzz) when nobody moves for a while, wakes up startled
//  · sneezes from the dust in the lamplight (his jets fire)
//  · a bumpy landing after flying: "I meant to do that."
//  · hiccups after eating a korokke
//  · low battery: eyes dim, he recharges
//  · a victory dance when a message is sent
import { bus, state, sleep } from './bus.js';
import { K, D } from './korosuke.js';

const gsap = window.gsap;
const F = D.korosuke.funny;
const last = {};
const free = () => state.introDone && !state.modal && !state.chatOpen && !document.hidden && !K.speaker.busy && K.mode === 'dock';
const once = (key, gap) => { const now = performance.now(); if (now - (last[key] || -1e9) < gap) return false; last[key] = now; return true; };

export function initFunny() {
  if (state.reducedMotion) return;
  const R = () => K.robot;
  const is3D = () => !!K.robot?.head;          // the still-picture fallback can't do any of this

  /* ---- dizzy: fast scrolling ---- */
  let lastY = scrollY, lastT = performance.now(), fastFor = 0;
  addEventListener('scroll', () => {
    const now = performance.now(), v = Math.abs(scrollY - lastY) / Math.max(1, now - lastT);
    lastY = scrollY; lastT = now;
    fastFor = v > 4.5 ? fastFor + 1 : Math.max(0, fastFor - 1);
    if (fastFor > 12 && is3D() && state.introDone && !state.modal && once('dizzy', 60000)) { fastFor = 0; dizzy(); }
  }, { passive: true });
  async function dizzy() {
    const r = R(); if (!r?.root) return;
    r.headBusy = true;
    gsap.to(r.head.rotation, { z: 0.35, duration: 0.25, yoyo: true, repeat: 7, ease: 'sine.inOut' });
    await gsap.to(r.root.rotation, { z: 0.18, duration: 0.3, yoyo: true, repeat: 5, ease: 'sine.inOut' }).then();
    gsap.to([r.head.rotation, r.root.rotation], { z: 0, duration: 0.3 });
    r.headBusy = false;
    await sleep(400);
    if (!K.speaker.busy) K.say(K.pick(F.dizzy));
  }

  /* ---- nap: nobody moved for a long while ---- */
  let lastInput = performance.now(), napping = false, zzz = null;
  const wake = async () => {
    lastInput = performance.now();
    if (!napping || !is3D()) return;
    napping = false; clearInterval(zzz);
    const r = R(); r.squint?.(false);
    gsap.to(r.head.rotation, { x: 0, duration: 0.2 }); r.headBusy = false;
    r.jump?.(0.4); r.scared?.(500);
    await sleep(350);
    K.say(K.pick(F.wake));
  };
  ['pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach((t) => addEventListener(t, wake, { passive: true }));
  setInterval(() => {
    if (napping || !is3D() || !free() || performance.now() - lastInput < 75000 || !once('nap', 240000)) return;
    napping = true;
    const r = R(); r.headBusy = true; r.squint?.(true);
    gsap.to(r.head.rotation, { x: 0.32, duration: 1.2, ease: 'sine.inOut' });
    zzz = setInterval(() => floatText('z', 1), 900);
  }, 3000);

  /* ---- random small moments while he's idle in the corner ---- */
  setInterval(() => {
    if (!is3D() || !free() || napping || performance.now() - lastInput < 6000) return;
    const roll = Math.random();
    if (roll < 0.04 && once('sneeze', 150000)) sneeze();
    else if (roll < 0.07 && once('battery', 300000)) battery();
  }, 4000);

  async function sneeze() {
    const r = R(); r.headBusy = true;
    K.say(F.sneeze);
    await gsap.to(r.head.rotation, { x: -0.3, duration: 0.6, ease: 'sine.in' }).then();
    await sleep(500);
    gsap.to(r.head.rotation, { x: 0.35, duration: 0.08 });
    r.jets?.forEach((j) => gsap.fromTo(j.scale, { x: 0.6, y: 0.9 }, { x: 0.001, y: 0.001, duration: 0.5 }));
    await r.jump?.(0.55);
    gsap.to(r.head.rotation, { x: 0, duration: 0.3 }); r.headBusy = false;
  }
  async function battery() {
    const r = R(), eyes = r.eyeLight;
    K.say(F.battery);
    gsap.to(r.root.scale, { y: 0.94, duration: 0.8 });
    if (eyes) gsap.to(eyes, { intensity: 0.02, duration: 0.8 });
    r.squint?.(true);
    floatText('🔋', 1.4); await sleep(900); floatText('⚡', 1.2); await sleep(900); floatText('⚡', 1.2);
    await sleep(700);
    gsap.to(r.root.scale, { y: 1, duration: 0.4, ease: 'back.out(3)' });
    r.squint?.(false); r.happyEyes?.(true); setTimeout(() => r.happyEyes?.(false), 900);
    K.say(F.charged);
  }

  /* ---- bumpy landing after a flight ---- */
  bus.on('robot:landed', async () => {
    if (!is3D() || Math.random() > 0.3 || K.speaker.busy || !once('landing', 60000)) return;
    const r = R();
    await gsap.timeline()
      .to(r.root.rotation, { z: -0.25, duration: 0.12 })
      .to(r.root.rotation, { z: 0.18, duration: 0.16 })
      .to(r.root.rotation, { z: 0, duration: 0.4, ease: 'elastic.out(1, .4)' }).then();
    r.dustHands?.();
    if (!K.speaker.busy) K.say(F.landing);
  });

  /* ---- hiccups after a korokke ---- */
  addEventListener('korosuke:snacked', async () => {
    await sleep(1800);
    for (let i = 0; i < 3; i++) { R().jump?.(0.15); floatText('hic!', 1); if (i === 0 && !K.speaker.busy) K.say(F.hiccup); await sleep(1100); }
  });

  /* ---- victory dance when a message is sent ---- */
  bus.on('contact:sent', async () => {
    const r = R(); if (!r?.body) return;
    await sleep(300);
    K.say(F.dance);
    const tl = gsap.timeline();
    for (let i = 0; i < 2; i++) tl.to(r.body.rotation, { y: '+=' + Math.PI * 2, duration: 0.6, ease: 'power2.inOut' }).to(r.root.position, { y: 0.2, duration: 0.15, yoyo: true, repeat: 1 }, '<0.15');
    r.wave?.(2);
    floatText('♪', 1.2); setTimeout(() => floatText('♫', 1.2), 500);
  });
}

/** A little word or symbol that floats up from Korosuke's head. */
function floatText(t, scale = 1) {
  const r = K.el.getBoundingClientRect();
  const el = document.createElement('div'); el.className = 'k-float'; el.textContent = t;
  document.body.appendChild(el);
  const x = r.left + r.width * (0.55 + Math.random() * 0.2), y = r.top + r.height * 0.08;
  gsap.fromTo(el, { x, y, opacity: 0, scale: 0.6 * scale }, { x: x + 20 + Math.random() * 30, y: y - 70, opacity: 1, scale, duration: 1.1, ease: 'sine.out' });
  gsap.to(el, { opacity: 0, duration: 0.5, delay: 1.1, onComplete: () => el.remove() });
}
