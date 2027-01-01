// Smoke panel: certificate/achievement slideshows + résumé/CV viewer.
// Korosuke explains each slide, then swipes it away with his hand to the next
// one (speech-paced, never on a timer) — unless the visitor moves the slides.
// At the end he can't reach the ×: he jumps and misses, tries his grabber
// stick (the glove won't grab), then pulls a vacuum out of his pouch and sucks
// the whole panel in.
import { bus, state, $, $$, sleep, esc } from './bus.js';
import { K, D } from './korosuke.js';
import { GloveStick, Canister, sfx } from './gags.js';
import { fetchGadget } from './gadget.js';

const gsap = window.gsap;
const S = D.korosuke.slideshow;
const SETS = { achievements: D.achievements, certifications: D.certifications };
const LABEL = { achievements: '🏆 ACHIEVEMENTS', certifications: '📜 CERTIFICATIONS' };

let kind = null;            // 'slides' | 'docs'
let set = null, idx = 0, list = [];
let tourMode = false, userDriven = false;
let token = 0, closing = false, lastFocus = null;
let gag = null;           // Korosuke's closing show while it runs; the visitor can stop it at any moment
const smoke = () => $('#smoke');
const menuOpen = () => !$('#korosuke-menu').hidden;

export function initSmoke() {
  smokeParticles();
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-open-slides]'); if (s) openSlides({ set: s.dataset.openSlides, index: +(s.dataset.index || 0) });
    const d = e.target.closest('[data-open-doc]'); if (d) openDocs(d.dataset.openDoc);
  });
  bus.on('slides:open', openSlides);
  bus.on('docs:open', openDocs);
  // clicking him (or opening the chat) mid-show: he drops everything, the certificates stay open
  const attend = () => { if (gag && !smoke().hidden) { stopShow(); closing = false; restorePanel(); } };
  bus.on('korosuke:clicked', attend); bus.on('chat:opened', attend);
  $('#smoke-close').addEventListener('click', () => closeSmoke({ byRobot: false }));
  smoke().addEventListener('click', (e) => { if (e.target === smoke() && !menuOpen()) closeSmoke({ byRobot: false }); });
  // during his closing show the × shakes, shrinks and slides away, so a press anywhere in the window closes it
  // (on press, not on click: a moving target often misses the click). The arrows still bring the slides back.
  smoke().addEventListener('pointerdown', (e) => { if (gag && !e.target.closest('[data-nav], [data-dot]')) closeSmoke({ byRobot: false }); });
  addEventListener('keydown', (e) => {
    if (smoke().hidden) return;
    if (e.key === 'Escape' && !e.defaultPrevented && !menuOpen()) closeSmoke({ byRobot: false });   // Esc closes his menu first
    if (kind === 'slides' && e.key === 'ArrowRight') go(idx + 1, 'user');
    if (kind === 'slides' && e.key === 'ArrowLeft') go(idx - 1, 'user');
    if (e.key === 'Tab') trapFocus(e);
  });
  // touch swipe on the slide stage
  let sx = null;
  smoke().addEventListener('touchstart', (e) => { if (kind === 'slides') sx = e.touches[0].clientX; }, { passive: true });
  smoke().addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1), 'user'); sx = null; });
}

function show() {
  lastFocus = document.activeElement;
  const el = smoke(); el.hidden = false; state.modal = kind; document.body.style.overflow = 'hidden';
  bus.emit('modal:open');
  gsap.fromTo('#smoke-panel', { opacity: 0, scale: 0.92, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.6, ease: 'power3.out', clearProps: 'filter,transform' }); // a leftover filter would stop the cloud's frosted blur
  gsap.fromTo(el, { backgroundColor: 'rgba(5,6,15,0)' }, { backgroundColor: 'rgba(5,6,15,.28)', duration: 0.5 });
  puff(1);
  setTimeout(() => $('#smoke-close').focus({ preventScroll: true }), 50);
}

/* ================= SLIDESHOW ================= */
async function openSlides({ set: s = 'achievements', index = 0, tour = false } = {}) {
  if (!smoke().hidden) return;
  stopShow();                                           // he may still be tidying up after the last one
  kind = 'slides'; set = s; list = SETS[s]; idx = Math.max(0, Math.min(list.length - 1, index));
  tourMode = tour; userDriven = false; closing = false;
  if (!tour && K.speaker.busy) K.interrupt();          // the visitor opened it: stop the tour talk
  $('#smoke-body').innerHTML = `
    <div class="slides">
      <div class="slides-robot-slot" aria-hidden="true"></div>
      <div class="slides-main">
        <div class="slides-head"><span class="mono">${LABEL[s]}</span><span class="mono" id="slide-count" style="color:var(--dim)"></span></div>
        <div class="slides-stage" id="slides-stage"></div>
        <div class="slide-info"><div><h3 id="smoke-title"></h3><p id="slide-sub"></p></div></div>
        <div class="slide-info" style="margin-top:14px">
          <div class="slide-nav">
            <button class="arrow" data-nav="-1" aria-label="Previous slide">←</button>
            <div class="dots" id="dots">${list.map((_, i) => `<button aria-label="Slide ${i + 1}" data-dot="${i}"></button>`).join('')}</div>
            <button class="arrow" data-nav="1" aria-label="Next slide">→</button>
          </div>
        </div>
      </div>
    </div>`;
  $('#smoke-body').onclick = (e) => {
    const n = e.target.closest('[data-nav]'); if (n) go(idx + +n.dataset.nav, 'user');
    const d = e.target.closest('[data-dot]'); if (d) go(+d.dataset.dot, 'user');
  };
  show();
  render(0);
  await sleep(80);
  await K.place('slides', 0.8);
  K.robot.lookForward?.();
  K.robot.point?.(-1);
  if (tour) await K.say(S.openTour);
  explainCurrent();
}

function render(dir) {
  const c = list[idx], stage = $('#slides-stage');
  const img = new Image(); img.src = c.image; img.alt = c.title;
  const old = stage.firstElementChild;
  stage.appendChild(img);
  if (old && dir) {
    gsap.to(old, { x: -dir * 120, opacity: 0, duration: 0.4, ease: 'power2.in', onComplete: () => old.remove() });
    gsap.fromTo(img, { x: dir * 160, opacity: 0, position: 'absolute' }, { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out', delay: 0.1, onComplete: () => gsap.set(img, { position: 'relative' }) });
  } else if (old) old.remove();
  $('#smoke-title').textContent = c.title;
  $('#slide-sub').textContent = [c.org, c.year].filter(Boolean).join(' · ');
  $('#slide-count').textContent = `${idx + 1} / ${list.length}`;
  $$('#dots button').forEach((d, i) => d.classList.toggle('on', i === idx));
}

async function go(i, who) {
  if (closing && !gag) return;
  if (i < 0 || i >= list.length) { if (who !== 'robot' && !gag) K.robot.shakeHead?.(1); return; }
  if (i === idx && !gag) return;
  const dir = Math.sign(i - idx); idx = i;
  if (who === 'user') userDriven = true;
  if (dir) render(dir);                                 // the slide changes at once, whatever he is doing
  if (who !== 'robot') {
    const my = ++token;
    if (gag) { const tidy = stopShow(); closing = false; restorePanel(); await tidy; }
    else if (K.speaker.busy) await K.interrupt();
    if (my !== token || closing || smoke().hidden) return;
  }
  explainCurrent(who === 'user' ? K.pick(S.userMoved) : null);
}

async function explainCurrent(prefix) {
  const my = ++token, c = list[idx];
  K.robot.point?.(-1);
  const text = (prefix ? prefix + ' ' : '') + (tourMode && !userDriven ? c.sayShort : c.say);
  const r = await K.say(text);
  if (my !== token || r !== 'done' || closing) return;
  K.robot.relaxArms?.();
  // always carry on: after explaining a slide (even one the visitor picked), Korosuke moves to the next
  await sleep(1100);
  if (my !== token || closing) return;
  if (idx < list.length - 1) {
    await buttonPress();
    if (my !== token || closing) return;
    go(idx + 1, 'robot');
  } else {
    robotClose();
  }
}

/** He reaches out his claw and presses the → button himself: it pushes in, glows and clicks. */
async function buttonPress() {
  const R = K.robot, btn = $('#smoke-body [data-nav="1"]'); if (!btn) return;
  const b = btn.getBoundingClientRect();
  R.lookAtPoint?.(b.left + b.width / 2, b.top + b.height / 2);
  await R.pressButton?.();
  btn.classList.add('robot-press'); sfx.pop(false);
  setTimeout(() => btn.classList.remove('robot-press'), 380);
  await sleep(120);
  R.releaseButton?.();
}

/* ================= DOCS (résumé / CV) ================= */
function openDocs(which = 'resume') {
  if (!smoke().hidden) return;
  stopShow();
  kind = 'docs'; closing = false;
  if (K.speaker.busy) K.interrupt();
  const p = D.profile, mobile = state.mobile() || state.touch;
  const tab = (w) => `<button role="tab" aria-selected="${w === which}" data-doc="${w}">${w === 'resume' ? 'Résumé' : 'CV'}</button>`;
  $('#smoke-body').innerHTML = `
    <div class="docs">
      <div class="docs-top"><div class="seg" role="tablist" aria-label="Document">${tab('resume')}${tab('cv')}</div>
        <a id="doc-dl" download>Download ↓</a><a id="doc-open" target="_blank" rel="noopener">Open in new tab ↗</a></div>
      ${mobile ? `<div class="docs-mobile"><p id="smoke-title">PDFs read best in your phone's viewer.</p><a class="btn btn-primary" id="doc-open-m" target="_blank" rel="noopener">Open PDF ↗</a></div>`
               : `<div class="docs-frame"><iframe id="doc-frame" title="Résumé"></iframe></div><h3 id="smoke-title" class="sr-only" hidden>Résumé and CV</h3>`}
    </div>`;
  const setDoc = (w) => {
    const url = w === 'cv' ? p.cv : p.resume;
    $$('[data-doc]').forEach((b) => b.setAttribute('aria-selected', b.dataset.doc === w));
    $('#doc-dl').href = url; $('#doc-open').href = url;
    const m = $('#doc-open-m'); if (m) m.href = url;
    const f = $('#doc-frame'); if (f) { f.src = url + '#view=FitH'; f.title = w === 'cv' ? 'CV' : 'Résumé'; }
  };
  $('#smoke-body').onclick = (e) => { const b = e.target.closest('[data-doc]'); if (b) { setDoc(b.dataset.doc); K.say(D.korosuke.docs[b.dataset.doc]); } };
  setDoc(which);
  show();
  K.say(D.korosuke.docs[which]);
}

/* ================= CLOSING ================= */
async function closeSmoke({ byRobot }) {
  if (smoke().hidden) return;
  if (gag) stopShow();                                // the visitor is quicker than his show: it ends here
  else if (closing) return;
  closing = true; token++;
  if (K.speaker.busy && !byRobot) K.interrupt();
  if (!byRobot) {
    puff(2);
    await gsap.to('#smoke-panel', { opacity: 0, scale: 1.04, filter: 'blur(16px)', duration: 0.26, ease: 'power2.out' }).then();   // responds at once
    if (kind === 'slides') K.say(S.userClosed);
  }
  hidePanel();
  bus.emit('modal:closed', { byRobot: byRobot && tourMode });
}
/** Take the panel away and give the page back to the visitor. */
function hidePanel() {
  smoke().hidden = true; gsap.set(['#smoke-panel', smoke()], { clearProps: 'all' });
  $('#smoke-body').innerHTML = ''; document.body.style.overflow = '';
  state.modal = null; closing = false;
  const wasSlides = kind === 'slides'; kind = null;
  if (wasSlides) K.place('dock', 0.8);
  lastFocus?.focus?.({ preventScroll: true });
}
/** Un-crumple the panel when the visitor goes back to the slides mid-vacuum. */
function restorePanel() {
  gsap.to('#smoke-panel', { opacity: 1, scale: 1, rotation: 0, skewX: 0, skewY: 0, filter: 'blur(0px)', duration: 0.35, ease: 'power3.out', overwrite: true, clearProps: 'filter,transform' });
  gsap.to(smoke(), { backgroundColor: 'rgba(5,6,15,.28)', duration: 0.3, overwrite: true });
}

/* ---- his closing show: every step checks whether the visitor has ended it ---- */
const STOP = Symbol('stop');
/** End the show now: props vanish, he goes quiet, then turns back to normal. Resolves once he is ready again. */
function stopShow() {
  const me = gag; if (!me) return Promise.resolve();
  gag = null; me.off = true;
  gsap.killTweensOf(['#smoke-panel', smoke()]);
  suck.on = false;
  me.props.forEach((p) => { try { p(); } catch (e) { console.warn(e); } });   // a prop must never block the closing
  if (K.speaker.busy) K.interrupt();
  me.stop();
  return me.over;
}

/** Korosuke closes the panel himself: jump (back to you) → grabber stick → angry → vacuum. */
function robotClose() {
  closing = true; token++;
  const me = gag = { off: false, props: [], freed: false };
  me.stopped = new Promise((res) => (me.stop = res));
  me.step = async (p) => { const v = await p; if (me.off) throw STOP; return v; };          // wait for it, then go on only if still wanted
  me.cut = (p) => me.step(Promise.race([p, me.stopped]));                                    // same, but doesn't wait for long ones
  return (me.over = runShow(me));
}
async function runShow(me) {
  const R = K.robot;
  let stopped = false;
  try { await closingShow(me); } catch (e) {
    stopped = true;
    if (e !== STOP) { console.warn(e); stopShow(); if (!smoke().hidden) hidePanel(); }     // never leave the visitor locked in
    await Promise.all([R.pouchDone?.(), R.turnBack?.()]);
  }
  R.setFace?.('normal');
  if (!stopped) R.relaxArms?.();
  if (gag === me) gag = null;
  me.unwatch?.();
  // the panel was already gone when he finished (or was cut short while tidying up): now the tour may carry on
  if (me.freed && smoke().hidden) bus.emit('modal:closed', { byRobot: !stopped && !me.acted && tourMode });
}
async function closingShow(me) {
  const R = K.robot, { step } = me;
  await step(K.say(S.lastSlide));
  const xBtn = () => { const r = $('#smoke-close').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  // 1) he turns his back to you, faces the × and jumps for it… twice. Misses.
  await step(R.turnAway?.(true));
  await step(sleep(300));
  await step(R.reachUp?.());
  await step(sleep(250));
  await step(R.jump?.(0.5));
  await step(sleep(350));
  await step(R.jump?.(0.65));
  await step(sleep(300));
  R.relaxArms?.();
  await step(K.say(S.jumpMiss));
  // 2) the grabber stick, out of the back hatch — too short
  await stickTry(me, xBtn);
  // 3) he turns round to you, cross
  await step(R.turnBack?.());
  R.angry?.();
  await step(K.say(S.stickFail));
  await step(sleep(300));
  // 4) Plan C: the vacuum
  await step(K.say(S.vacuum));
  await vacuumGag(me);
}

async function stickTry(me, xBtn) {
  const R = K.robot, { step } = me;
  await step(K.say(S.stickTry));
  let st = null;
  // out of the hatch with the full reveal: "Grabber Stick!"
  await step(fetchGadget(S.stickName, {
    cancelled: () => me.off,
    onHold: (hand) => { st = new GloveStick(); me.props.push(() => st.el.remove()); st.set(hand, { x: hand.x, y: hand.y - 200 }); st.reach = 130; st.extend(1, 0.35, 'back.out(2)'); },
  }));
  if (!st) return;
  await step(R.endHoldUp?.());
  // turn his back again, stretch up at the × with it
  await step(R.turnAway?.(true));
  const hand = R.handScreen?.() || { x: innerWidth - 120, y: innerHeight - 180 };
  const target = xBtn();
  st.x = hand.x; st.y = hand.y;
  await step(gsap.to(st, { angle: Math.atan2(target.y - hand.y, target.x - hand.x) * 180 / Math.PI, duration: 0.5, ease: 'sine.inOut', onUpdate: () => st.draw() }).then());
  R.reachUp?.();
  await step(gsap.to(st, { y: hand.y - 40, duration: 0.6, ease: 'sine.out', onUpdate: () => st.draw() }).then());       // on tiptoes…
  await step(st.pinch(1, 0.15)); await step(st.pinch(0, 0.15));
  await step(st.pinch(1, 0.15)); await step(st.pinch(0, 0.15));
  const hop = R.jump?.(0.35);                                                                                     // a hopeful hop
  await step(gsap.to(st, { y: st.y - 70, duration: 0.38, ease: 'power2.out', yoyo: true, repeat: 1, onUpdate: () => st.draw() }).then());
  await step(hop);
  await step(sleep(300));
  await step(gsap.to(st, { y: hand.y, duration: 0.35, onUpdate: () => st.draw() }).then());
  await step(sleep(250));
  await step(st.remove(0.4));                                                                                     // back it goes
  R.relaxArms?.();
}

async function vacuumGag(me) {
  const R = K.robot, { step, cut } = me;
  const robotBox = K.el.getBoundingClientRect();
  let can = null;
  // out of the hatch, held high: "Super Vacuum!"
  await step(fetchGadget(S.vacuumName, {
    cancelled: () => me.off,
    onHold: (hand) => { can = new Canister(); me.props.push(() => can.vanish()); can.popping = can.popOut(hand, { x: Math.max(80, robotBox.left - 60), y: innerHeight - 14 }); },
  }));
  if (!can) { hidePanel(); me.freed = true; return; }
  await cut(can.popping);                               // he sets it down on the floor beside him
  await step(R.endHoldUp?.());
  const panel = $('#smoke-panel'), pr = panel.getBoundingClientRect();
  const hand = R.handScreen?.() || { x: robotBox.left + 40, y: robotBox.top + robotBox.height * 0.5 };
  const aim = { x: pr.left + pr.width / 2, y: pr.top + pr.height / 2 };
  R.lookAtPoint?.(aim.x, aim.y);
  R.point?.(-1);
  R.setFace?.('strain');
  can.hold(hand, aim);
  await step(sleep(500));
  const mouth = can.mouth();
  gsap.set(panel, { transformOrigin: `${mouth.x - pr.left}px ${mouth.y - pr.top}px` });
  suck.target = mouth; suck.on = true;
  const run = can.run(2.6);
  // the panel crumples and gets sucked into the nozzle
  await cut(Promise.all([
    gsap.timeline()
      .to(panel, { skewX: -6, skewY: 3, scale: 0.85, duration: 0.6, ease: 'sine.inOut' })
      .to(panel, { skewX: 8, skewY: -4, scale: 0.55, rotation: 10, duration: 0.6, ease: 'sine.inOut' })
      .to(panel, { scale: 0.02, rotation: 40, skewX: 0, skewY: 0, opacity: 0, filter: 'blur(6px)', duration: 1.0, ease: 'power3.in' }).then(),
    gsap.to(smoke(), { backgroundColor: 'rgba(5,6,15,0)', duration: 2.2 }).then(),
  ]));
  // swallowed: the page is the visitor's again, he tidies up on his own
  suck.on = false; hidePanel(); me.freed = true;
  const EV = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  const act = () => { me.acted = true; stopShow(); };   // the visitor carries on: he packs up at once
  EV.forEach((t) => addEventListener(t, act, { passive: true }));
  me.unwatch = () => EV.forEach((t) => removeEventListener(t, act));
  await cut(run);
  R.setFace?.('surprised');
  // too full! it puffs up… *burp*
  const b = can.body.getBoundingClientRect();
  const puffing = can.puff();
  burst(b.left + b.width / 2, b.top, '*burp*');
  await cut(puffing);
  R.setFace?.('happy');
  await step(K.say(S.burp));
  // back into the hatch, dust off his hands
  R.relaxArms?.();
  await step(R.turnAway?.(true));
  await step(R.openHatch?.());
  await step(R.reachPouch?.());
  await step(can.putAway(R.pouchScreen?.() || hand));
  await step(R.closeHatch?.());
  await step(R.pouchDone?.());
  await step(R.turnBack?.());
  R.setFace?.('normal');
  await step(R.dustHands?.());
}

function burst(x, y, text) {
  const b = document.createElement('div'); b.className = 'burst'; b.textContent = text; document.body.appendChild(b);
  gsap.fromTo(b, { x, y, scale: 0.4, opacity: 0 }, { y: y - 50, scale: 1.2, opacity: 1, duration: 0.4, ease: 'back.out(2)' });
  gsap.to(b, { opacity: 0, y: y - 80, duration: 0.5, delay: 0.9, onComplete: () => b.remove() });
}

/* ================= smoke particles ================= */
const suck = { on: false, target: null };
let puffs = 0;
function puff(k = 1) { puffs = Math.max(puffs, k); }
function smokeParticles() {
  const c = $('#smoke-canvas'), g = c.getContext('2d');
  let parts = [], W = 0, H = 0;
  const sprite = (() => { const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d'); const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(190,190,235,.22)'); r.addColorStop(1, 'rgba(190,190,235,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return s; })();
  const spawn = (n, fromEdge = true) => {
    const p = $('#smoke-panel').getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const side = Math.random();
      const x = fromEdge ? (side < 0.5 ? p.left + Math.random() * p.width : (side < 0.75 ? p.left : p.right)) : p.left + Math.random() * p.width;
      const y = fromEdge ? (side < 0.25 ? p.top : side < 0.5 ? p.bottom : p.top + Math.random() * p.height) : p.top + Math.random() * p.height;
      parts.push({ x, y, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.4 - 0.15, s: 60 + Math.random() * 120, a: 0, life: 0, max: 220 + Math.random() * 200, rot: Math.random() * 6 });
    }
  };
  const loop = () => {
    requestAnimationFrame(loop);
    if (smoke().hidden && !parts.length) return;
    if (c.width !== innerWidth || c.height !== innerHeight) { W = c.width = innerWidth; H = c.height = innerHeight; }
    g.clearRect(0, 0, W, H);
    if (!smoke().hidden && !suck.on && parts.length < 70 && !state.reducedMotion) spawn(1);
    if (puffs > 0) { spawn(Math.round(puffs * 14), false); parts.forEach((p) => { p.vx *= 2; p.vy *= 2; }); puffs = 0; }
    if (suck.on) spawn(2, false);
    parts = parts.filter((p) => {
      p.life++;
      if (suck.on && suck.target) {
        const dx = suck.target.x - p.x, dy = suck.target.y - p.y, d = Math.hypot(dx, dy) || 1;
        const f = Math.min(14, 220 / d + 2);
        p.vx = p.vx * 0.85 + (dx / d) * f * 0.35 + (-dy / d) * 1.2; p.vy = p.vy * 0.85 + (dy / d) * f * 0.35 + (dx / d) * 1.2;
        p.s *= 0.975; if (d < 18) return false;
      }
      p.x += p.vx; p.y += p.vy; p.rot += 0.003;
      const t = p.life / p.max; p.a = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      if (smoke().hidden && !suck.on) p.a *= 0.9;
      g.globalAlpha = Math.max(0, p.a);
      g.drawImage(sprite, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      return p.life < p.max && p.a > 0.01;
    });
    g.globalAlpha = 1;
  };
  loop();
}

function trapFocus(e) {
  const f = $$('button, a[href], iframe, [tabindex]:not([tabindex="-1"])', smoke()).filter((x) => !x.disabled && x.offsetParent);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export { closeSmoke, robotClose };
