// Auto-tour + Korosuke's chatter.
// He explains the section on screen, then moves on by himself (auto-tour).
// When the visitor scrolls and settles somewhere else (~1 s), he finishes the
// sentence he is on, says a short wind-up, and starts on the new section.
// Sections he already explained get a short "back again" line, not a repeat.
// While the visitor lingers he keeps chatting: page tips, then idle lines.
import { bus, state, $, $$, sleep } from './bus.js';
import { K, D } from './korosuke.js';
import { Pouch } from './pouch.js?v=5';
import { Book } from './book.js';

const K_ = D.korosuke;
const gsap = window.gsap;
const ORDER = ['about', 'journey', 'experience', 'skills', 'education', 'projects', 'certificates', 'contact'];

// Cues: when Korosuke reaches a phrase, light up the matching thing on the page.
const CUES = {
  journey: [[/./, () => playJourney()]],
};

let current = null;         // section being explained
let token = 0;              // bumps on every interruption
let autoScrolling = false;
let lastAutoAt = 0;
let settleTimer = 0;
let passed = new Set();
let paused = false;         // chat / modal / pouch show
let finishedTour = false;
const explained = new Set();
const saidMore = {};        // section -> count of "more" lines used
let lastInput = performance.now();

export const Tour = {
  start({ muted } = {}) {
    initToggle();
    addEventListener('scroll', onScroll, { passive: true });
    ['wheel', 'touchmove'].forEach((t) => addEventListener(t, userIntent, { passive: true }));
    addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key) && !e.target.closest('input,textarea')) userIntent(); });
    $$('.nav-links a, .logo').forEach((a) => a.addEventListener('click', userIntent));
    addEventListener('pointerdown', (e) => { if (e.target.closest('main') && !e.target.closest('[data-open-slides], .vault')) hold(); }, { passive: true });
    $('#book').addEventListener('keydown', hold);
    ['pointermove', 'keydown', 'wheel', 'touchstart'].forEach((t) => addEventListener(t, () => (lastInput = performance.now()), { passive: true }));
    bus.on('tour:aside', aside);
    addEventListener('click', onPartClick);
    bus.on('chat:opened', () => { paused = true; token++; });
    bus.on('chat:closed', () => { paused = false; scheduleAdvance(2500); });
    bus.on('modal:open', () => { paused = true; });
    bus.on('modal:closed', ({ byRobot } = {}) => { paused = false; if (byRobot) advanceFrom('certificates'); else scheduleAdvance(4000); });
    bus.on('korosuke:clicked', () => { token++; });
    reactions();
    chatterLoop();
    const startAt = scrollY > 40 ? (visibleSection() || 'about') : 'about';
    explain(startAt, { lead: muted ? K_.intro.mutedPrefix : null });
  },
  explain, pause: () => (paused = true), resume: () => (paused = false),
  get token() { return token; },
};

function markAuto() { autoScrolling = true; lastAutoAt = performance.now(); setTimeout(() => (autoScrolling = false), 900); }
const nameOf = (sec) => $('#' + sec)?.dataset.name || sec;

/* ---------------- which section is on screen ---------------- */
function visibleSection() {
  const y = innerHeight * 0.42;
  const j = $('#journey').getBoundingClientRect();
  if (j.top < y && j.bottom > y * 0.6) return 'journey';
  for (const id of ORDER) {
    if (id === 'journey') continue;
    const r = $('#' + id).getBoundingClientRect();
    if (r.top <= y && r.bottom >= y) return id;
  }
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) return 'contact';
  return current;
}

/* ---------------- user scroll handling ---------------- */
let userScrolling = false;
let userTick = 0, lastUserAt = -1e9;
function userIntent() { userTick++; lastUserAt = performance.now(); if (!state.introDone) return; userScrolling = true; held = false; autoScrolling = false; clearTimeout(advanceTimer); clearTimeout(settleTimer); settleTimer = setTimeout(onSettle, 1500); }
const userRecently = (ms = 4000) => performance.now() - lastUserAt < ms;
// the visitor is using something on the page (book, pouch, cards): don't drag them away
let held = false, heldAt = 0;
function hold() { held = true; heldAt = performance.now(); }
const HOLD_MS = 8000;
function isHeld() { if (held && performance.now() - heldAt > HOLD_MS) held = false; return held; }
function onScroll() {
  if (!state.introDone || state.modal) return;
  const sec = visibleSection(); if (sec) passed.add(sec);
  highlightNav(sec);
  if (autoScrolling && performance.now() - lastAutoAt < 2500) return;
  if (!userScrolling) return;
  clearTimeout(settleTimer);
  settleTimer = setTimeout(onSettle, 600);    // the visitor has stopped for a moment
}
async function onSettle() {
  userScrolling = false;
  const sec = visibleSection();
  const fast = passed.size >= 3; passed = new Set();
  if (!sec || paused) return;
  if (sec === current) { if (!K.speaker.busy) scheduleAdvance(3500); return; } // still here: carry on
  // straight to the new topic: a funny lead-in only now and then
  let lead;
  if (fast && Math.random() < 0.3) lead = K.pick(K_.fastScroll);
  explain(sec, { lead });
}

/* ---------------- explaining ---------------- */
async function explain(sec, { lead, at } = {}) {
  const my = ++token;
  current = sec;
  K.robot.turnBack?.();
  K.robot.followPointer?.();
  if (K.speaker.busy) await K.interrupt();          // cut the old line right away
  if (my !== token) return;
  if (lead) { await K.say(lead); if (my !== token) return; }

  // already explained: a short "back again", plus one tip he hasn't said yet
  // (unless the visitor clicked a part: then he explains that part)
  if (explained.has(sec) && at == null) {
    const tip = nextMore(sec);
    const r = await K.say(K.pick(K_.again).replace('{section}', nameOf(sec)) + (tip ? ' ' + tip : ''));
    if (my === token && r === 'done') scheduleAdvance(2500, my);
    return;
  }

  if (sec === 'skills') bus.emit('pouch:incoming');   // hold the wall: the show is coming
  const cues = CUES[sec] || [];
  const fired = new Set();
  if (sec === 'about') K.robot.wave?.(3);
  if (sec === 'contact') K.robot.proud?.();
  // teacher style: one step at a time — light up the card, look/point at it, explain it
  const script = K_.tour[sec];
  const steps = Array.isArray(script) ? script : [{ say: script }];
  // start with what the visitor can see (or the part they clicked), not the top of the section
  let start = at ?? steps.findIndex((st) => { const el = stepEl(st); return el && el.getBoundingClientRect().bottom > 90; });
  if (start < 0) start = 0;
  let result = 'done';
  for (const st of steps.slice(start)) {
    if (my !== token) return;
    await focusStep(st, () => my !== token);
    if (my !== token) return;
    result = await K.say(st.say, {
      onChunk: (text) => cues.forEach(([re, fn], i) => { if (!fired.has(i) && re.test(text)) { fired.add(i); fn(); } }),
    });
    if (result !== 'done') break;
  }
  unlight();
  if (my !== token || result !== 'done') return;
  explained.add(sec);

  if (sec === 'skills') {
    paused = true;
    await Pouch.show(() => my !== token);
    paused = false;
    if (my !== token) return;
  }
  if (sec === 'projects') {
    await Book.open({ byRobot: true, cancelled: () => my !== token });
    if (my !== token) return;
    paused = true;                                    // he reads it page by page, then closes it
    await Book.readAll(() => my !== token || held);
    paused = false;
    if (my !== token) return;
  }
  if (sec === 'certificates') { if (!paused) bus.emit('slides:open', { set: 'achievements', tour: true }); return; }
  await mentionSkipped(sec, my);
  if (my !== token) return;
  scheduleAdvance(1500, my);
}

/* the visitor jumped past something: tell them there's more about him above (only twice) */
let skipNotes = 0;
const skippedBefore = (sec) => ORDER.slice(2, ORDER.indexOf(sec)).filter((s) => !explained.has(s));
async function mentionSkipped(sec, my) {
  const missed = skippedBefore(sec);
  if (!missed.length || skipNotes >= 2) return;
  skipNotes++;
  await sleep(400);
  if (my !== token) return;
  const line = K_.skipped[(skipNotes - 1) % K_.skipped.length];
  await K.say(line.replace('{section}', nameOf(missed[0])));
}

/* ---------------- pointing at things while explaining ---------------- */
let lit = null;
function unlight() { lit?.classList.remove('hot', 'spotlit'); lit = null; }
function stepEl(st) {
  if (st.xp) return $('#xp-' + st.xp);
  if (st.edu != null) return $$('#edu-path .edu')[st.edu];
  if (st.spot) return $(st.spot);
  return null;
}
async function focusStep(st, cancelled) {
  if (st.xp) {
    bus.emit('xp:highlight', st.xp);
    if (st.ch != null) bus.emit('xp:chapter', { id: st.xp, i: st.ch });
  }
  const el = stepEl(st);
  if (!el) return;
  if (!st.xp) { unlight(); lit = el; el.classList.add(el.classList.contains('card') ? 'hot' : 'spotlit'); }
  // bring it into view if the visitor can't see it (never fights the visitor's own scrolling)
  const r = el.getBoundingClientRect();
  if (state.autoTour && !userScrolling && !isHeld() && !userRecently() && (r.top < 70 || r.bottom > innerHeight - 30)) {
    const target = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, scrollY + r.top - Math.max(90, (innerHeight - r.height) * 0.35)));
    await pullTo(target, cancelled);                     // he hauls the page there, hand over hand
    K.robot.restArms?.();
  }
  if (cancelled()) return;
  const r2 = el.getBoundingClientRect();
  K.robot.lookAtPoint?.(r2.left + r2.width / 2, r2.top + Math.min(r2.height / 2, 120));
  K.robot.point?.(-1);
  setTimeout(() => K.robot.followPointer?.(), 2500);
}

function nextMore(sec) {
  const list = K_.more[sec] || [], i = saidMore[sec] || 0;
  if (i >= list.length) return null;
  saidMore[sec] = i + 1; return list[i];
}

let advanceTimer = 0;
function scheduleAdvance(ms, my = token) {
  clearTimeout(advanceTimer);
  advanceTimer = setTimeout(() => {
    if (my !== token || !state.autoTour) return;                       // something newer took over, or the tour is off
    if (paused || isHeld() || userScrolling || userRecently() || K.speaker.busy) return scheduleAdvance(2000, my);   // not yet: look again soon
    advanceFrom(current);
  }, ms);
}

async function advanceFrom(sec) {
  if (!state.autoTour || paused) return;
  const i = ORDER.indexOf(sec);
  const next = ORDER[i + 1];
  if (!next) {
    if (!finishedTour) {
      finishedTour = true; await sleep(800);
      const missed = skippedBefore(sec);
      if (missed.length) await K.say(K_.skippedEnd.replace('{section}', nameOf(missed[0])));
      K.say(K_.tourEnd);
    }
    return;
  }
  const my = ++token;
  // "Follow me!" → he turns his back to us and hauls the page down, hand over hand
  K.say(K.pick(K_.nextSection));
  await K.robot.turnAway?.();
  if (my !== token) return K.robot.turnBack?.();
  await pullToSection(next, () => my !== token);
  await K.robot.restArms?.();
  await K.robot.turnBack?.();
  if (my !== token) return;
  explain(next);
}

/** Scroll in steps, each one in time with one of his pulls. */
// the part of each section that must be fully on screen while he explains it
const CONTENT = { experience: '#xp-sdh', education: '#edu-path', projects: '.book-wrap', certificates: '#certificates .vaults', contact: '.contact-grid' };
function sectionTarget(id) {
  const sec = $('#' + id), NAV = id === 'journey' ? 120 : 76, H = innerHeight, max = document.documentElement.scrollHeight - H;
  const head = sec.getBoundingClientRect().top + scrollY - NAV;          // section title at the top
  const c = CONTENT[id] && $(CONTENT[id], sec);
  if (!c) return Math.min(max, head);
  const r = c.getBoundingClientRect(), top = r.top + scrollY, bottom = r.bottom + scrollY;
  if (bottom - head <= H - 20) return Math.min(max, head);               // title and content both fit
  const room = H - 76 - 20;
  if (r.height <= room) return Math.min(max, Math.max(0, top - 76 - (room - r.height) / 2));   // centre the content
  return Math.min(max, Math.max(0, top - 86));                            // too tall: start at its top
}
async function pullToSection(id, cancelled) {
  return pullTo(sectionTarget(id), cancelled);
}
async function pullTo(target, cancelled) {
  const start = scrollY, dist = target - start;
  if (state.reducedMotion || Math.abs(dist) < 8) { scrollTo({ top: target, behavior: 'instant' }); return; }
  // hand over hand: each hand reaches up (page still), then hauls down slowly — and the page comes with it
  const steps = Math.max(2, Math.min(10, Math.round(Math.abs(dist) / 300)));
  const DUR = 1.15, REACH = DUR * 0.38, HAUL = DUR * 0.62;
  autoScrolling = true;
  const tick = userTick, stop = () => cancelled() || userTick !== tick;   // the visitor scrolled: let go
  for (let i = 0; i < steps; i++) {
    if (stop()) break;
    markAuto();
    const from = start + (dist * i) / steps, to = start + (dist * (i + 1)) / steps;
    const pull = K.robot.pullPage?.(i % 2 ? 0 : 1, DUR);
    await sleep(REACH * 1000);                            // the hand reaches up and grabs…
    if (stop()) { await pull; break; }
    const p = { y: from };
    await new Promise((done) => {
      const tw = gsap.to(p, { y: to, duration: HAUL, ease: 'sine.inOut', onComplete: done, onUpdate: () => {
        if (stop()) { tw.kill(); done(); return; }
        lastAutoAt = performance.now(); scrollTo({ top: p.y, behavior: 'instant' });
      } });
    });
    if (stop()) { await pull; break; }   // …and the page comes down with the haul
    await pull;
    await sleep(120);                                     // a breath before the other hand
  }
  autoScrolling = false;
}

function scrollToSection(id) {
  const el = $('#' + id);
  const top = el.getBoundingClientRect().top + scrollY - (id === 'journey' ? 120 : 76);
  markAuto();
  return new Promise((resolve) => {
    let last = -1, still = 0;
    const iv = setInterval(() => { lastAutoAt = performance.now(); if (Math.abs(scrollY - last) < 1) { if (++still > 3) { clearInterval(iv); autoScrolling = false; resolve(); } } else still = 0; last = scrollY; }, 80);
    autoScrolling = true;
    scrollTo({ top, behavior: state.reducedMotion ? 'auto' : 'smooth' });
    setTimeout(() => { clearInterval(iv); autoScrolling = false; resolve(); }, 2200);
  });
}

/* ---------------- the visitor clicks a part: he explains that part ---------------- */
// (book, pouch, certificates, contact and the photo already have their own lines)
const OWN_LINES = 'a[href], [data-open-doc], [data-open-slides], [data-copy-email], .vault, #book, .book-wrap, #pouch-wall, .channel, form, .hero-portrait, .nav, #korosuke-hit';
function onPartClick(e) {
  if (!state.introDone || state.modal || state.chatOpen || paused) return;
  const t = e.target;
  if (t.closest(OWN_LINES)) return;
  const dot = t.closest('.jdot');
  if (dot) { const j = D.journey[+dot.dataset.i]; if (j) aside(`${j.year}. ${j.title}. ${j.text}`); return; }
  const sec = t.closest('section[id]')?.id;
  const script = sec && K_.tour[sec];
  if (!Array.isArray(script)) return;
  let at = -1;
  const tab = t.closest('[data-ch]');
  if (tab) {
    const xp = tab.closest('.xp')?.id.slice(3);
    at = script.findIndex((st) => st.xp === xp && (st.ch ?? 0) === +tab.dataset.ch);
    if (at < 0) at = script.findIndex((st) => st.xp === xp);
  }
  if (at < 0) at = script.findIndex((st) => stepEl(st)?.contains(t));
  if (at >= 0) explain(sec, { at });
}

/* ---------------- asides (skill clicks, book pages, reactions…) ---------------- */
async function aside(text) {
  if (!state.introDone) return;
  const my = ++token;
  clearTimeout(advanceTimer);
  if (K.speaker.busy) await K.interrupt();
  if (my !== token) return;
  const r = await K.say(text);
  if (r === 'done' && my === token) scheduleAdvance(7000, my);
}

/* ---------------- chatter: he never really stops talking ---------------- */
function chatterLoop() {
  let idleIdx = 0, nextAt = performance.now() + 12000;
  setInterval(() => {
    const now = performance.now();
    if (!state.introDone || paused || state.modal || state.chatOpen || document.hidden || K.speaker.busy || userScrolling) { nextAt = Math.max(nextAt, now + 6000); return; }
    if (now < nextAt) return;
    // lingering on a section: page tips first
    const tip = current && explained.has(current) ? nextMore(current) : null;
    if (tip) { nextAt = now + 9000 + Math.random() * 5000; chat(tip); return; }
    // nothing left to say about the page: little idle lines about himself
    if (now - lastInput > 20000) {
      const line = K_.idle[idleIdx++ % K_.idle.length];
      nextAt = now + 25000 + Math.random() * 15000;
      if (/korokke/i.test(line)) K.robot.snack?.();
      else if (Math.random() < 0.5) K.robot.tapFoot?.();
      else { K.robot.tilt?.(true); setTimeout(() => K.robot.tilt?.(false), 900); }
      chat(line);
    }
  }, 1500);
}
function chat(text) { const my = token; K.say(text).then((r) => { if (r === 'done' && my === token && state.autoTour) scheduleAdvance(2500, my); }); }

/* ---------------- reactions to the visitor ---------------- */
function reactions() {
  const last = {};
  const once = (key, gap, fn) => { const now = performance.now(); if (now - (last[key] || -1e9) < gap) return; last[key] = now; fn(); };
  const R = K_.reactions;
  // the pointer leaves the window (heading for another tab)
  document.addEventListener('mouseout', (e) => {
    if (e.relatedTarget || e.clientY > 8 || !state.introDone || state.modal || state.chatOpen) return;
    once('leave', 45000, () => { K.robot.scared?.(900); aside(K.pick(R.leave)); });
  });
  // tab hidden for a while, then back
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = performance.now(); return; }
    if (!state.introDone || performance.now() - hiddenAt < 4000) return;
    once('back', 30000, () => { K.robot.jump?.(0.35); K.robot.happyEyes?.(true); setTimeout(() => K.robot.happyEyes?.(false), 1200); aside(K.pick(R.back)); });
  });
  // hovering over him
  let hoverT = 0;
  const hit = $('#korosuke-hit');
  hit.addEventListener('pointerenter', () => { hoverT = setTimeout(() => once('tickle', 40000, () => { K.robot.tickled?.(); if (!K.speaker.busy) K.say(K.pick(R.tickle)); }), 1200); });
  hit.addEventListener('pointerleave', () => clearTimeout(hoverT));
  // clicking his photo: he'd swap in his own, but he can't reach
  $('.hero-portrait')?.addEventListener('click', () => { if (!state.introDone) return; K.robot.jump?.(0.35); setTimeout(() => K.robot.jump?.(0.35), 450); aside(R.photo); });
  // the sun comes up at Contact: a sleepy stretch, only if he's free
  bus.on('sky:sunrise', () => once('sunrise', 1e9, () => { if (!K.speaker.busy && !paused && state.introDone) { K.robot.sigh?.(); K.say(K.pick(R.sunrise)); } }));
  // the background's paper plane flies past
  bus.on('lab:plane', () => once('plane', 90000, () => { if (!K.speaker.busy && !paused) { K.robot.lookAtPoint?.(innerWidth / 2, innerHeight / 3); K.say(K.pick(R.plane)).then(() => K.robot.followPointer?.()); } }));
}

/* ---------------- journey playback ---------------- */
async function playJourney() {
  const n = D.journey.length;
  for (let i = 0; i < n; i++) { bus.emit('journey:show', i); await sleep(450); }
}

/* ---------------- nav + toggle ---------------- */
function highlightNav(sec) {
  const id = sec === 'journey' ? 'about' : sec;
  $$('.nav-links a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
}
function initToggle() {
  const t = $('#tour-toggle');
  const set = (on) => { state.autoTour = on; t.setAttribute('aria-pressed', on); $('span', t).textContent = `Auto-Tour: ${on ? 'ON' : 'OFF'}`; };
  set(true);
  t.addEventListener('click', () => {
    set(!state.autoTour);
    if (state.autoTour) { K.say(K_.tourOn).then((r) => r === 'done' && scheduleAdvance(800)); }
    else { clearTimeout(advanceTimer); }
  });
}
