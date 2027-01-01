// Skills: Korosuke's back hatch, Doraemon-style.
// He stays in his corner, turns his back to you, opens the hatch on his back and
// digs in a hurry, flinging things over his shoulder — "This one!" — real skills
// arc onto the wall; junk ("Not this!") tumbles off the screen.
// He never stops until the wall is full, then the "?" card: the pouch never ends.
// The robot hand on each box catches its skills and fits them in. That show runs once.
// Later visits: the boxes stay full and the robot hands keep fixing them (hands.js).
import { bus, state, $, $$, sleep, esc } from './bus.js';
import { K, D } from './korosuke.js';
import { revealFlash } from './gadget.js';
import { sfx } from './gags.js';
import { Hands } from './hands.js?v=3';

const gsap = window.gsap;
const P = D.korosuke.pouch;
const COLORS = { lang: '#FFB454', backend: '#9CC4FF', frontend: '#F7A1C4', data: '#7EE0C3', cloud: '#7CC8FF', test: '#C8E68A', linux: '#E8D28A', ai: '#C5A8FF', embedded: '#FF9A6B' };
const FIRST = ['Java', 'Python', 'Spring Boot'];
const JUNK = ['🦆', '🧦', '🐟', '☕', '🍌', '🧸', '🔩'];
const icon = (name) => (name ? `<img src="assets/icons/${name}.svg" alt="" loading="lazy">` : '<i></i>');

let tiles = [], skills = [], revealed = false, running = false, incomingAt = -1e9, inView = false;

export const Pouch = {
  init() {
    render();
    Hands.init($('#pouch-wall'));
    $('#pouch-wall').addEventListener('click', (e) => {
      const t = e.target.closest('.ptile.qmark'); if (!t) return;
      K.robot.proud?.(); bus.emit('korosuke:say', { text: P.question });
    });
    // Arriving at Skills starts the show (the tour starts it itself, after its intro line).
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      inView = e.isIntersecting;
      clearTimeout(io.t);
      if (!inView) return;
      io.t = setTimeout(() => {
        if (!inView || running || !state.introDone || state.modal) return;
        if (performance.now() - incomingAt < 30000) return;            // the tour is about to run it
        if (!revealed) show();
      }, 900);
    }), { rootMargin: '-35% 0px -35% 0px' });          // 'in view' = crossing the middle of the screen
    io.observe($('#skills'));
    bus.on('pouch:incoming', () => (incomingAt = performance.now()));
    if (state.reducedMotion) quickReveal(true);
  },
  show,
};

function render() {
  skills = [];
  const groups = D.skills.map((c) => {
    const items = c.items.map((s) => { const i = skills.push({ ...s, cid: c.id }) - 1; return `<button class="ptile" data-i="${i}" style="--c:${COLORS[c.id]}">${icon(s.icon)}<span>${esc(s.name)}</span></button>`; }).join('');
    return `<div class="pgroup" style="--c:${COLORS[c.id]}"><h4>${esc(c.name)}<small>${c.items.length}</small></h4><div class="ptiles">${items}</div></div>`;
  }).join('');
  $('#pouch-wall').innerHTML = groups + `<div class="pgroup next"><h4>Next skill</h4><div class="ptiles"><button class="ptile qmark" aria-label="Next skill: loading">?<span>loading<i>.</i><i>.</i><i>.</i></span></button></div></div>`;
  tiles = $$('#pouch-wall .ptile');
}

/* ---------------- the show ---------------- */
let current = null;
/** Runs the show; if it is already running, waits for it (so the tour never walks away in the middle). */
function show(cancelled) { return running ? current : (current = run(cancelled)); }

async function run(cancelled = () => false) {
  if (state.reducedMotion) { revealAll(); return; }
  if (revealed) { await sleep(cancelled() ? 0 : 3500); return; }       // the boxes are full: the hands are busy fixing them
  running = true;
  const stop = () => cancelled() || !inView;                            // visitor scrolled away: finish at once
  const R = K.robot;
  const hand = () => R.handScreen?.() || { x: innerWidth - 110, y: innerHeight - 180 };
  const quip = (list) => { if (!K.speaker.busy) K.say(K.pick(list)); };

  R.lookAtPoint?.(innerWidth * 0.4, innerHeight * 0.3);
  K.say(P.open);
  await R.turnAway?.(true);                                           // his back to you: the hatch
  await R.openHatch?.();
  await R.reachPouch?.(true);                                         // arm deep in the hatch, rummaging
  await sleep(500);

  // one skill for each box in turn, so every hand has time to fit its skill in
  const byBox = D.skills.map((c) => skills.map((_, i) => i).filter((i) => skills[i].cid === c.id).sort((a, b) => FIRST.includes(skills[b].name) - FIRST.includes(skills[a].name)));
  const order = []; while (byBox.some((b) => b.length)) byBox.forEach((b) => { if (b.length) order.push(b.shift()); });
  // junk now and then: never two in a row, roughly one pull in six
  const queue = [];
  order.forEach((i, k) => { queue.push(i); if (k >= 2 && Math.random() < 0.17) queue.push('junk'); });

  let n = 0, junkN = 0;
  for (const item of queue) {
    if (stop()) break;
    const beat = Math.max(0.3, 0.8 * Math.pow(0.95, n));             // in a hurry, and hurrier
    // reach back into the hatch… fling it over his shoulder
    R.reachPouch?.();
    await sleep(beat * 450);
    if (stop()) break;
    R.pullOut?.(true);
    R.toss?.(-1);
    if (item === 'junk') {
      throwJunk(hand(), JUNK[junkN++ % JUNK.length]);
      quip(P.no);
      R.shakeHead?.(1);
    } else {
      throwSkill(item, hand(), Math.max(0.6, 1 - n * 0.01));
      if (n < 3 || Math.random() < 0.3) quip(P.yes);
      count(++n);
    }
    await sleep(beat * 550);
  }
  if (stop()) { Hands.flush(); revealAll(); return finish(); }

  // he digs as deep as he can… spins round and reveals the "?" card
  await sleep(400);
  await R.reachPouch?.(true);
  await sleep(900);
  if (!stop()) {
    await R.pullOut?.();
    await R.turnBack?.();
    revealFlash(); sfx.jingle();
    await R.holdUp?.();
    throwSkill(tiles.length - 1, hand(), 1.2, true);
    await sleep(1100);
    count(skills.length, true);
    await K.say(P.end);
    for (let t = 0; Hands.busy && !stop() && t < 120; t++) await sleep(100);      // let the hands finish
  }
  if (Hands.busy) Hands.flush();
  revealAll();
  return finish();

  async function finish() {
    revealed = true; running = false; Hands.startWork();
    await R.endHoldUp?.();
    await R.pouchDone?.();
    if (Math.abs(R.body?.rotation.y || 0) > 0.1) await R.turnBack?.();
    R.followPointer?.();
  }
}

/** Arc from (x0,y0) up over a peak and on to (x1,y1). */
function arc(el, from, to, w, h, dur, { spin = 0, onDone } = {}) {
  const sx = from.x - w / 2, sy = from.y - h / 2, gx = to.x, gy = to.y;
  const peakY = Math.max(70, Math.min(sy, gy) - 180 - Math.random() * 80);
  const cx = (sx + gx) / 2 + (Math.random() - 0.5) * 120;
  const p = { t: 0 };
  gsap.set(el, { left: 0, top: 0, x: sx, y: sy, scale: 0.35, rotation: 0 });
  return gsap.to(p, {
    t: 1, duration: dur, ease: 'none',
    onUpdate: () => {
      const t = p.t, u = 1 - t;
      const x = u * u * sx + 2 * u * t * cx + t * t * gx;
      const y = u * u * sy + 2 * u * t * peakY + t * t * gy;
      gsap.set(el, { x, y, scale: 0.35 + 0.65 * Math.min(1, t * 1.6), rotation: spin * (1 - t) });
    },
    onComplete: onDone,
  });
}

/** A real skill: up in the air, into the robot hand of its box, and into its place. */
function throwSkill(i, from, dur = 0.9, big = false) {
  const tile = tiles[i]; if (!tile) return;
  const to = tile.getBoundingClientRect();
  if (state.reducedMotion || to.bottom < 0 || to.top > innerHeight) { tile.classList.add('in'); return; }
  const ghost = tile.cloneNode(true); ghost.className = 'ptile pfly' + (big ? ' qmark' : ''); ghost.removeAttribute('data-i');
  ghost.tabIndex = -1; ghost.setAttribute('aria-hidden', 'true');
  Hands.give(tile, (at, w, h) => {
    ghost.style.width = w + 'px'; ghost.style.height = h + 'px'; document.body.appendChild(ghost);
    return { el: ghost, done: new Promise((r) => arc(ghost, from, at, w, h, dur, { spin: (Math.random() < 0.5 ? -1 : 1) * 360, onDone: r })) };
  });
}

/** Junk: thrown up, wobbles at the top, then falls off the bottom of the screen. */
function throwJunk(from, emoji) {
  if (state.reducedMotion) return;
  const el = document.createElement('div'); el.className = 'pjunk'; el.textContent = emoji;
  document.body.appendChild(el);
  const sx = from.x - 24, sy = from.y - 24, peakX = from.x - 160 - Math.random() * 220, peakY = Math.max(90, from.y - 320 - Math.random() * 120);
  gsap.timeline({ onComplete: () => el.remove() })
    .set(el, { left: 0, top: 0, x: sx, y: sy, scale: 0.4, rotation: 0 })
    .to(el, { x: peakX, duration: 0.55, ease: 'power1.out' })
    .to(el, { y: peakY, scale: 1.15, duration: 0.55, ease: 'power2.out' }, '<')
    .to(el, { rotation: 18, duration: 0.12, yoyo: true, repeat: 3, ease: 'sine.inOut' })     // "uh oh" wobble
    .to(el, { y: innerHeight + 120, x: peakX - 60, rotation: 260, duration: 0.95, ease: 'power2.in' });
}

function count(n, plus = false) {
  const c = $('#pouch-count');
  c.innerHTML = plus ? `${n}<sup>+</sup>` : n;
  if (!state.reducedMotion) gsap.fromTo(c, { scale: 1.18 }, { scale: 1, duration: 0.25, ease: 'back.out(3)' });
}

function revealAll() { tiles.forEach((t) => t.classList.add('in')); count(skills.length, true); }

async function quickReveal(instant = false) {
  revealed = true;
  if (instant || state.reducedMotion) { revealAll(); return; }
  tiles.forEach((t, i) => setTimeout(() => { t.classList.add('in'); count(Math.min(i + 1, skills.length), i >= skills.length); }, i * 28));
  await sleep(tiles.length * 28 + 300);
  count(skills.length, true);
}
