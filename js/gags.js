// Gag props drawn over the page (not inside the robot's small 3D canvas, so
// they can be big and reach anywhere): the grabber stick with a white glove,
// the canister vacuum with its hose, and little synthesized sound effects.
// Sounds only play when the visitor turned Korosuke's voice on.
import { state, sleep } from './bus.js';

const gsap = window.gsap;
const NS = 'http://www.w3.org/2000/svg';

/* ---------------- sound effects (synthesized, no files) ---------------- */
let actx = null;
function ac() {
  if (!state.voice) return null;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  actx = actx || new AC(); actx.resume?.(); return actx;
}
function noise(c, secs) {
  const b = c.createBuffer(1, c.sampleRate * secs, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b; return s;
}
export const sfx = {
  /** vacuum motor: whirr that spins up, holds, spins down */
  vacuum(secs = 2.4) {
    const c = ac(); if (!c) return;
    const t = c.currentTime, out = c.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.16, t + 0.35); out.gain.setValueAtTime(0.16, t + secs - 0.4); out.gain.linearRampToValueAtTime(0, t + secs); out.connect(c.destination);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(220, t + 0.6); o.frequency.setValueAtTime(220, t + secs - 0.4); o.frequency.exponentialRampToValueAtTime(60, t + secs);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; o.connect(lp).connect(out);
    const n = noise(c, secs), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.7;
    const ng = c.createGain(); ng.gain.value = 0.5; n.connect(bp).connect(ng).connect(out);
    o.start(t); n.start(t); o.stop(t + secs); n.stop(t + secs);
    return () => { const now = c.currentTime; out.gain.cancelScheduledValues(now); out.gain.setTargetAtTime(0, now, 0.04); };   // switch it off early
  },
  /** quick "fwoop" (suck / pop out of the pouch) */
  pop(up = true) {
    const c = ac(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(up ? 220 : 700, t); o.frequency.exponentialRampToValueAtTime(up ? 760 : 160, t + 0.18);
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.25);
  },
  /** low, wobbly burp */
  burp() {
    const c = ac(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(70, t + 0.35);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 28; lg.gain.value = 18; lfo.connect(lg).connect(o.frequency);
    lp.type = 'lowpass'; lp.frequency.value = 600;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(lp).connect(g).connect(c.destination); o.start(t); lfo.start(t); o.stop(t + 0.45); lfo.stop(t + 0.45);
  },
  /** soft bonk */
  bonk() {
    const c = ac(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.12);
    g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.2);
  },
  /** the reveal chime: a bright little rising arpeggio (our own, not any show's tune) */
  jingle() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), at = t + i * 0.085;
      o.type = i === 4 ? 'sine' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.14, at + 0.02); g.gain.exponentialRampToValueAtTime(0.001, at + (i === 4 ? 0.7 : 0.25));
      o.connect(g).connect(c.destination); o.start(at); o.stop(at + 0.75);
    });
  },
  /** whoosh for slide swipes */
  whoosh() {
    const c = ac(); if (!c) return;
    const t = c.currentTime, n = noise(c, 0.35), bp = c.createBiquadFilter(), g = c.createGain();
    bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(2400, t + 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    n.connect(bp).connect(g).connect(c.destination); n.start(t); n.stop(t + 0.36);
  },
};

/* ---------------- shared overlay ---------------- */
function layer() {
  let l = document.getElementById('gag-layer');
  if (!l) { l = document.createElement('div'); l.id = 'gag-layer'; document.body.appendChild(l); }
  return l;
}

/* ---------------- the grabber stick with a glove ---------------- */
const GLOVE = `<svg viewBox="-40 -46 92 92" class="glove-svg">
  <rect x="-40" y="-13" width="20" height="26" rx="6" class="cuff"/>
  <g class="thumb"><rect x="-6" y="-38" width="16" height="34" rx="8" class="fing"/></g>
  <path d="M-24 -16 Q-24 -24 -14 -24 L14 -24 Q30 -24 30 -6 L30 10 Q30 26 12 26 L-14 26 Q-24 26 -24 16 Z" class="palm"/>
  <g class="fingers">
    <rect x="22" y="-22" width="28" height="13" rx="6.5" class="fing"/>
    <rect x="24" y="-7" width="26" height="13" rx="6.5" class="fing"/>
    <rect x="22" y="8" width="24" height="13" rx="6.5" class="fing"/>
  </g>
  <path d="M-8 -6 Q0 -2 -8 4 M-2 -10 Q6 -4 -2 2" class="crease"/>
</svg>`;

export class GloveStick {
  constructor() {
    this.el = document.createElement('div'); this.el.className = 'gag-stick';
    this.el.innerHTML = `<div class="pole"></div><div class="glove">${GLOVE}</div>`;
    layer().appendChild(this.el);
    this.pole = this.el.querySelector('.pole'); this.glove = this.el.querySelector('.glove');
    this.thumb = this.el.querySelector('.thumb'); this.fingers = this.el.querySelector('.fingers');
    this.len = 0; this.angle = 0; this.x = 0; this.y = 0;
  }
  /** Put the stick's base at the hand (screen px) and aim it at a point. */
  set(base, aimAt) {
    this.x = base.x; this.y = base.y;
    this.angle = Math.atan2(aimAt.y - base.y, aimAt.x - base.x) * 180 / Math.PI;
    this.reach = Math.hypot(aimAt.x - base.x, aimAt.y - base.y);
    this.draw();
  }
  draw() {
    gsap.set(this.el, { x: this.x, y: this.y, rotation: this.angle });
    this.pole.style.width = Math.max(0, this.len) + 'px';
    this.glove.style.transform = `translate(${Math.max(0, this.len) - 14}px, -50%)`;
  }
  /** Stretch out to a fraction of the reach. */
  extend(k, dur = 0.5, ease = 'power2.out') { return gsap.to(this, { len: this.reach * k, duration: dur, ease, onUpdate: () => this.draw() }).then(); }
  turn(deg, dur = 0.25, ease = 'sine.inOut') { return gsap.to(this, { angle: this.angle + deg, duration: dur, ease, onUpdate: () => this.draw() }).then(); }
  /** Pinch: thumb swings down onto the fingers (k 0 open … 1 closed). */
  pinch(k = 1, dur = 0.15) { return gsap.to(this.thumb, { rotation: k * 62, svgOrigin: '2 -4', duration: dur, ease: 'power2.in' }).then(); }
  /** A friendly little wave of the glove. */
  wave() { return gsap.to(this.glove.querySelector('svg'), { rotation: 25, duration: 0.12, yoyo: true, repeat: 5, transformOrigin: '30% 50%' }).then(); }
  remove(dur = 0.35) { return gsap.to(this, { len: 0, duration: dur, ease: 'power2.in', onUpdate: () => this.draw() }).then(() => this.el.remove()); }
}

/* ---------------- the canister vacuum ---------------- */
const CANISTER = `<svg viewBox="0 0 200 150" class="can-svg">
  <defs>
    <linearGradient id="canBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b5a"/><stop offset=".55" stop-color="#e0402f"/><stop offset="1" stop-color="#a8271b"/></linearGradient>
    <linearGradient id="canTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f52"/><stop offset="1" stop-color="#1c2030"/></linearGradient>
  </defs>
  <ellipse cx="100" cy="140" rx="82" ry="8" fill="rgba(0,0,0,.35)"/>
  <path d="M22 108 Q18 56 64 46 L136 46 Q182 56 178 108 Q176 128 150 130 L50 130 Q24 128 22 108 Z" fill="url(#canBody)" stroke="#5a1209" stroke-width="3"/>
  <path d="M40 62 Q100 44 160 62" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="5" stroke-linecap="round"/>
  <path d="M62 46 Q60 22 100 20 Q140 22 138 46" fill="none" stroke="url(#canTop)" stroke-width="11" stroke-linecap="round"/>
  <rect x="70" y="80" width="60" height="26" rx="13" fill="#1c2030" stroke="#0d1020" stroke-width="2"/>
  <circle cx="88" cy="93" r="6" fill="#7ee0a8" class="can-led"/><circle cx="112" cy="93" r="6" fill="#ffb454"/>
  <circle cx="18" cy="96" r="12" fill="#1c2030" stroke="#0d1020" stroke-width="3"/><circle cx="18" cy="96" r="5" fill="#3a3f52"/>
  <circle cx="54" cy="132" r="13" fill="#1c2030" stroke="#0d1020" stroke-width="3"/><circle cx="54" cy="132" r="5" fill="#6b7186"/>
  <circle cx="146" cy="132" r="13" fill="#1c2030" stroke="#0d1020" stroke-width="3"/><circle cx="146" cy="132" r="5" fill="#6b7186"/>
</svg>`;
const NOZZLE = `<svg viewBox="0 0 120 40" class="noz-svg"><rect x="0" y="14" width="78" height="12" rx="6" fill="#9aa3b8" stroke="#3a3f52" stroke-width="2"/>
  <path d="M74 8 L112 0 Q120 0 120 8 L120 32 Q120 40 112 40 L74 32 Z" fill="#1c2030" stroke="#0d1020" stroke-width="2"/></svg>`;

export class Canister {
  constructor() {
    const L = layer();
    this.body = document.createElement('div'); this.body.className = 'gag-can'; this.body.innerHTML = CANISTER;
    this.hoseSvg = document.createElementNS(NS, 'svg'); this.hoseSvg.setAttribute('class', 'gag-hose');
    this.hose = document.createElementNS(NS, 'path'); this.hose.setAttribute('class', 'hose');
    this.hoseRib = document.createElementNS(NS, 'path'); this.hoseRib.setAttribute('class', 'hose-rib');
    this.hoseSvg.append(this.hose, this.hoseRib);
    this.nozzle = document.createElement('div'); this.nozzle.className = 'gag-noz'; this.nozzle.innerHTML = NOZZLE;
    L.append(this.hoseSvg, this.body, this.nozzle);
    this.w = 112; this.h = 84; this.wob = 0; this.t = 0; this.hoseOn = false;
    gsap.set([this.body, this.nozzle], { opacity: 0 });
    this.tick = () => { this.t += 0.016; this.drawHose(); };
  }
  /** Pops out of the pouch (from), grows far too big, lands on the floor at `floor`. */
  async popOut(from, floor) {
    sfx.pop(true);
    gsap.set(this.body, { opacity: 1, width: this.w, height: this.h, x: from.x - this.w / 2, y: from.y - this.h / 2, scale: 0.05, rotation: -30 });
    this.floor = floor;
    await gsap.timeline()
      .to(this.body, { scale: 1, rotation: 0, duration: 0.4, ease: 'back.out(1.8)' })                  // held up high for the reveal
      .to({}, { duration: 1.1 })
      .to(this.body, { x: floor.x - this.w / 2, y: floor.y - this.h, rotation: -8, duration: 0.55, ease: 'power2.in' })
      .to(this.body, { rotation: 0, duration: 0.15 })
      .to(this.body, { scaleY: 0.82, scaleX: 1.12, transformOrigin: '50% 100%', duration: 0.09 })
      .to(this.body, { scaleY: 1, scaleX: 1, duration: 0.4, ease: 'elastic.out(1, .4)' }).then();
  }
  /** Show the hose + nozzle: the robot holds the nozzle at `hand`, aimed at `aim`. */
  hold(hand, aim) {
    this.hand = hand;
    this.nozAngle = Math.atan2(aim.y - hand.y, aim.x - hand.x) * 180 / Math.PI;
    gsap.set(this.nozzle, { opacity: 1, x: hand.x, y: hand.y - 14, rotation: this.nozAngle, transformOrigin: '0px 14px', scale: 0.2 });
    gsap.to(this.nozzle, { scale: 1, duration: 0.3, ease: 'back.out(2)' });
    this.hoseOn = true; gsap.ticker.add(this.tick);
  }
  /** Mouth of the nozzle in screen px (where things get sucked in). */
  mouth() {
    const a = this.nozAngle * Math.PI / 180;
    return { x: this.hand.x + Math.cos(a) * 80, y: this.hand.y + Math.sin(a) * 80 };
  }
  drawHose() {
    if (!this.hoseOn) return;
    const b = this.body.getBoundingClientRect();
    const sx = b.left + b.width * 0.1, sy = b.top + b.height * 0.62;          // hose outlet on the side
    const ex = this.hand.x + 2, ey = this.hand.y;
    const w = Math.sin(this.t * 22) * 10 * this.wob, w2 = Math.cos(this.t * 17) * 7 * this.wob;
    const d = `M${sx} ${sy} C ${sx - 60 + w} ${sy + 50 + w2}, ${ex - 30 - w} ${ey + 80 - w2}, ${ex} ${ey}`;
    this.hose.setAttribute('d', d); this.hoseRib.setAttribute('d', d);
  }
  /** Motor on: wobble, shake, LED blink. */
  async run(secs) {
    this.hush = sfx.vacuum(secs);
    this.wob = 1;
    gsap.to(this.body, { x: '+=2', duration: 0.04, yoyo: true, repeat: Math.round(secs / 0.08), ease: 'none' });
    gsap.to(this.nozzle, { rotation: this.nozAngle + 3, duration: 0.05, yoyo: true, repeat: Math.round(secs / 0.1) });
    await sleep(secs * 1000);
    this.wob = 0;
  }
  /** Too full! Puffs up, burps, shrinks back. */
  async puff() {
    await gsap.to(this.body, { scale: 1.32, transformOrigin: '50% 100%', duration: 0.35, ease: 'power2.out' }).then();
    sfx.burp();
    await gsap.to(this.body, { scale: 1, duration: 0.5, ease: 'elastic.out(1, .35)' }).then();
  }
  /** Gone at once (the visitor closed the panel mid-show). */
  vanish() {
    this.hush?.(); this.wob = 0; this.hoseOn = false; gsap.ticker.remove(this.tick);
    [this.body, this.nozzle, this.hoseSvg].forEach((e) => e.remove());
  }
  /** Back into the pouch. */
  async putAway(pouch) {
    this.hoseOn = false; gsap.ticker.remove(this.tick);
    gsap.to(this.nozzle, { scale: 0, opacity: 0, duration: 0.2 });
    gsap.to(this.hoseSvg, { opacity: 0, duration: 0.2 });
    sfx.pop(false);
    await gsap.to(this.body, { x: pouch.x - this.w / 2, y: pouch.y - this.h / 2, scale: 0.04, rotation: 40, duration: 0.5, ease: 'power3.in' }).then();
    this.body.remove(); this.nozzle.remove(); this.hoseSvg.remove();
  }
}
