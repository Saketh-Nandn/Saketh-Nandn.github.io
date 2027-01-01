// Korosuke controller: places the robot (intro / dock / slides), keeps the
// bubble attached to it, runs the click menu, and exposes one `K` API.
import { bus, state, $, sleep } from './bus.js';
import { Speaker } from './speech.js';
import { PORTFOLIO_DATA as D } from './data.js';

const gsap = window.gsap;

class Fallback { // used when WebGL isn't available or reduced motion is on
  constructor(el) { this.ready = false; this.el = el; }
  setTalking(on) { this.el.style.transform = on ? 'translateY(-2px)' : ''; }
  pulseWord() {}
}
const noop = async () => {};
const ACTIONS = ['boot', 'turnAway', 'turnBack', 'swipe', 'wave', 'point', 'relaxArms', 'jump', 'reachUp', 'coverEyes', 'nod', 'shakeHead', 'tilt', 'sigh', 'celebrate', 'dustHands', 'showProp', 'aimVacuum', 'shakeVacuum', 'aimStick', 'wobbleStick', 'poke', 'putAway', 'squint', 'happyEyes', 'blink',
  'reachPouch', 'pullOut', 'pouchDone', 'toss', 'openHatch', 'closeHatch', 'holdUp', 'endHoldUp', 'setFace', 'angry', 'pullPage', 'restArms', 'pressButton', 'releaseButton', 'flyStart', 'flyEnd', 'tapFoot', 'proud', 'scared', 'cry', 'stomp', 'tickled', 'snack'];

export const K = {
  robot: null, speaker: null, mode: 'intro', el: null,

  async init() {
    this.el = $('#korosuke');
    let robot = null;
    if (!state.reducedMotion) {
      try {
        const { Korosuke } = await import('./robot3d.js');
        robot = new Korosuke(this.el);
        if (!robot.ready) robot = null;
      } catch (e) { console.warn(e); }
    }
    if (!robot) {
      $('#korosuke-canvas').hidden = true;
      const img = $('#korosuke-fallback'); img.hidden = false;
      robot = new Fallback(img);
      ACTIONS.forEach((a) => (robot[a] = noop));
      robot.screenOf = robot.nozzleScreen = robot.stickTipScreen = () => { const r = this.el.getBoundingClientRect(); return { x: r.left, y: r.top + r.height * 0.4 }; };
      robot.pouchScreen = robot.handScreen = () => { const r = this.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 }; };
      robot.vacuumFill = robot.setPropArm = () => {}; robot.lookAtPoint = robot.followPointer = robot.lookForward = () => {};
    }
    this.robot = robot;
    this.speaker = new Speaker({ bubble: $('#bubble'), text: $('#bubble-text'), robot });

    this.place('intro', 0);
    addEventListener('resize', () => this.place(this.mode, 0));
    bus.on('bubble:resize', () => this.placeBubble());
    bus.on('bubble:show', () => this.placeBubble());
    bus.on('korosuke:say', ({ text }) => bus.emit('tour:aside', text));
    this._menu();
  },

  /* ---------------- placement ---------------- */
  rectFor(mode) {
    const W = innerWidth, H = innerHeight, mobile = state.mobile();
    if (mode === 'intro') {
      const h = Math.min(H * (mobile ? 0.5 : 0.66), 620), w = h * 0.78;
      const top = mobile ? Math.max(64, H * 0.36 - h / 2) : H * 0.47 - h / 2 + 20;
      return { left: (W - w) / 2, top, width: w, height: h };
    }
    if (mode === 'stage' && this.stageRect) return this.stageRect();
    // Korosuke lives in the bottom-right corner (slideshows included)
    const w = mobile ? 104 : 170, h = mobile ? 140 : 230;
    return { left: W - w - (mobile ? 10 : 24), top: H - h - (mobile ? 10 : 24), width: w, height: h };
  },

  /** Move to a spot. Long moves are a little flight: hop, lean, jets, landing squash. */
  async place(mode, dur = 0.9) {
    this._wide = false;
    this.mode = mode; this.el.dataset.mode = mode;
    const r = this.rectFor(mode), cur = this.el.getBoundingClientRect();
    this.el.style.right = 'auto'; this.el.style.bottom = 'auto';
    this.robot?.setPropArm?.(0); // the left hand faces the page
    if (!dur || state.reducedMotion) { gsap.set(this.el, { ...px(r) }); this.placeBubble(); return; }
    const dist = Math.hypot(r.left - cur.left, r.top - cur.top), fly = mode !== 'intro' && cur.width > 0 && dist > 120;
    if (fly) await this.robot.flyStart?.(Math.sign(r.left - cur.left));
    await gsap.to(this.el, { ...px(r), duration: dur, ease: fly ? 'power2.inOut' : 'power3.inOut', onUpdate: () => this.placeBubble() }).then();
    if (fly) { await this.robot.flyEnd?.(); bus.emit('robot:landed'); }
  },

  /** After the launch screen: wave goodbye at full size, then glide down to the bottom-right corner,
   *  shrinking slowly and evenly the whole way, and land with a small bounce.
   *  The box is zoomed (transform), not resized, so the 3D drawing is never wiped mid-move. */
  async shrinkToDock(voiceOn) {
    const from = this.el.getBoundingClientRect();
    this.mode = 'dock'; this.el.dataset.mode = 'dock';
    this.el.style.right = 'auto'; this.el.style.bottom = 'auto';
    const to = this.rectFor('dock');
    if (state.reducedMotion) { gsap.set(this.el, { ...px(to) }); return; }
    this.robot?.setPropArm?.(0);
    gsap.set(this.el, { ...px(from), x: 0, y: 0, scale: 1, transformOrigin: '0 0' });
    if (voiceOn) this.say(D.korosuke.intro.toCorner);
    this.robot.wave?.(2);
    await sleep(900);
    // where the shrunken box ends up: same size as the corner spot, centred on it
    const k = to.height / from.height;
    const endX = to.left + (to.width - from.width * k) / 2 - from.left, endY = to.top - from.top;
    const body = this.robot?.body;
    if (body) gsap.to(body.rotation, { z: -0.12, duration: 0.6, ease: 'sine.out' });     // a slight lean toward the corner
    const p = { t: 0 };
    await gsap.to(p, {
      t: 1, duration: 2.8, ease: 'power1.inOut',
      onUpdate: () => {
        const t = p.t;
        gsap.set(this.el, { x: endX * t, y: endY * t, scale: Math.pow(k, t) });          // even, smooth shrink
        this.placeBubble();
      },
    }).then();
    if (body) gsap.to(body.rotation, { z: 0, duration: 0.45, ease: 'back.out(2)' });
    // swap the zoom for the real corner size (the robot redraws at once, so there is no blink)
    gsap.set(this.el, { ...px(to), x: 0, y: 0, scale: 1, clearProps: 'transform,transformOrigin' });
    this.placeBubble();
    await this.robot.flyEnd?.();
  },

  /** Widen the robot's canvas sideways (same height, so he stays the same size) so props fit. */
  widen(on) {
    const r = this.el.getBoundingClientRect(), extra = Math.round(r.height * 0.7);
    if (on && !this._wide) { this._wide = true; return gsap.set(this.el, { left: r.left - extra / 2 + 'px', width: r.width + extra + 'px' }); }
    if (!on && this._wide) { this._wide = false; return gsap.set(this.el, { left: r.left + extra / 2 + 'px', width: r.width - extra + 'px' }); }
  },

  placeBubble() {
    const b = $('#bubble'); if (b.hidden) return;
    const r = this.el.getBoundingClientRect(), mobile = state.mobile();
    const bw = b.offsetWidth, bh = b.offsetHeight;
    let left, top;
    // bubble sits up and to the left of the robot, toward the page (only shown when muted)
    const onRight = r.left + r.width / 2 > innerWidth / 2;
    if (mobile) { left = innerWidth - bw - 12; top = r.top - bh - 6; }
    else if (onRight) { left = r.left + r.width * 0.22 - bw; top = r.top - bh + r.height * 0.28; }
    else { left = r.right - r.width * 0.22; top = r.top - bh + r.height * 0.28; }
    b.style.borderRadius = onRight ? '18px 18px 4px 18px' : '18px 18px 18px 4px';
    b.style.transformOrigin = onRight ? 'bottom right' : 'bottom left';
    left = Math.max(12, Math.min(innerWidth - bw - 12, left)); top = Math.max(80, top);
    b.style.left = left + 'px'; b.style.top = top + 'px';
  },

  /* ---------------- speech helpers ---------------- */
  say(text, opts) { return this.speaker.say(text, opts); },
  interrupt() { return this.speaker.interrupt(); },
  stop() { this.speaker.stop(); },
  hideBubble() { this.speaker.hideBubble(); },
  pick(list) { return list[(Math.random() * list.length) | 0]; },

  setVoice(on) {
    state.voice = on;
    if (!on) this.speaker.stop(); else this.speaker.hideBubble();
    localStorage.setItem('korosuke-voice', on ? '1' : '0');
    const b = $('[data-menu="voice"] span'); if (b) b.textContent = `Voice: ${on ? 'ON' : 'OFF'}`;
    $('[data-menu="voice"]').firstChild.textContent = on ? '🔊 ' : '🔇 ';
  },

  /* ---------------- click menu ---------------- */
  _menu() {
    const hit = $('#korosuke-hit'), menu = $('#korosuke-menu');
    const close = () => { menu.hidden = true; hit.setAttribute('aria-expanded', 'false'); };
    hit.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!menu.hidden) return close();
      bus.emit('korosuke:clicked');
      const r = this.el.getBoundingClientRect();
      menu.hidden = false;
      const mw = menu.offsetWidth, mh = menu.offsetHeight;
      menu.style.left = Math.max(10, r.left - mw - 6) + 'px';
      menu.style.top = Math.max(80, r.top + r.height * 0.35 - mh / 2) + 'px';
      hit.setAttribute('aria-expanded', 'true');
      gsap.from(menu.children, { x: -20, opacity: 0, stagger: 0.06, duration: 0.3, ease: 'back.out(2)' });
      menu.querySelector('button').focus({ preventScroll: true });
      this.robot.lookForward?.(); this.robot.tilt?.(true); setTimeout(() => this.robot.tilt?.(false), 600);
    });
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-menu]'); if (!b) return;
      close();
      if (b.dataset.menu === 'talk') bus.emit('chat:open');
      if (b.dataset.menu === 'voice') { this.setVoice(!state.voice); if (state.voice) { this.speaker.unlock(); this.say(D.korosuke.voiceOn); } }
    });
    document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); close(); hit.focus(); } });
  },
};

function px(r) { return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }; }
export { sleep, D };
