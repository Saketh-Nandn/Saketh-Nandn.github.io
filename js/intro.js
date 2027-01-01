// Intro: blurred page, big centred Korosuke boots up and asks to talk.
// "Continue muted" runs away from the pointer — gives up after 5 escapes.
import { bus, state, $, sleep } from './bus.js';
import { K, D } from './korosuke.js';

const gsap = window.gsap;
const T = D.korosuke.intro;

export function runIntro() {
  return new Promise(async (resolve) => {
    const intro = $('#intro'), allow = $('#allow-voice'), muted = $('#muted-btn'), taunt = $('#taunt');
    if (!location.hash) scrollTo(0, 0);
    const returning = localStorage.getItem('korosuke-seen') === '1';
    $('#intro-title').textContent = T.askTitle;
    $('#intro-text').textContent = returning ? T.returning : T.askText;
    $('span', allow).textContent = T.allow;
    muted.textContent = T.muted;

    // robot eyes flicker on
    await sleep(returning ? 150 : 400);
    await K.robot.boot?.();
    K.robot.wave?.(2);
    gsap.to('#intro-ask', { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(1.6)', startAt: { y: 16 } });
    await sleep(250);
    gsap.to('.intro-actions', { opacity: 1, duration: 0.4 });

    // place muted button next to the allow button
    const ar = allow.getBoundingClientRect();
    let mx = Math.min(innerWidth - 190, ar.right + 26), my = ar.top + ar.height / 2 - 22;
    if (state.mobile()) { mx = innerWidth / 2 - 70; my = ar.bottom + 14; }
    gsap.set(muted, { x: mx, y: my, opacity: 0 }); gsap.to(muted, { opacity: 1, duration: 0.4, delay: 0.15 });
    allow.focus({ preventScroll: true });

    // ---------- the chase ----------
    let escapes = 0, tired = false, touchArmed = false, armedAt = 0, done = false;
    const MAX = 5;
    const dodge = (px, py) => {
      escapes++;
      const bw = muted.offsetWidth, bh = muted.offsetHeight;
      // never land behind Korosuke, the question card or the allow button: always in plain sight
      const blocked = [allow, K.el, $('#intro-ask')].map((el) => el.getBoundingClientRect());
      const robot = blocked[1], bot = { left: robot.left + robot.width * 0.12, right: robot.right - robot.width * 0.12, top: robot.top + robot.height * 0.04, bottom: robot.bottom };
      blocked[1] = bot;
      const hits = (x, y) => blocked.some((r) => x < r.right + 18 && x + bw > r.left - 18 && y < r.bottom + 18 && y + bh > r.top - 18);
      let x, y, tries = 0;
      do {
        // try spots on a ring around the robot first, then anywhere on screen
        if (tries < 30) {
          const ang = Math.random() * Math.PI * 2, rad = Math.max(bot.right - bot.left, bot.bottom - bot.top) * 0.5 + 70 + Math.random() * 90;
          x = (bot.left + bot.right) / 2 + Math.cos(ang) * rad - bw / 2; y = (bot.top + bot.bottom) / 2 + Math.sin(ang) * rad - bh / 2;
        } else { x = 20 + Math.random() * (innerWidth - bw - 40); y = 90 + Math.random() * (innerHeight - bh - 140); }
        x = Math.max(16, Math.min(innerWidth - bw - 16, x)); y = Math.max(80, Math.min(innerHeight - bh - 16, y));
        tries++;
      } while (tries < 80 && (Math.hypot(x + bw / 2 - px, y + bh / 2 - py) < 220 || hits(x, y)));
      gsap.to(muted, { x, y, rotation: (Math.random() - 0.5) * 22, duration: 0.45, ease: 'back.out(1.8)' });
      K.robot.lookAtPoint?.(x + bw / 2, y + bh / 2);
      const line = escapes >= MAX ? T.giveUp : `"${T.chaseTaunts[(escapes - 1) % T.chaseTaunts.length]}" ${escapes}/${MAX}`;
      gsap.set(taunt, { x: Math.min(innerWidth - 240, x), y: y - 26, opacity: 1 }); taunt.textContent = line;
      gsap.to(taunt, { opacity: 0, duration: 0.6, delay: 1.3 });
      if (escapes >= MAX) { tired = true; muted.classList.add('tired'); gsap.to(muted, { rotation: 0, duration: 0.3 }); K.robot.sigh?.(); }
      else if (escapes % 2) K.robot.jump?.(0.25);
    };
    const onMove = (e) => {
      if (tired || done || e.pointerType === 'touch') return;
      const r = muted.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < Math.max(95, r.width * 0.75)) dodge(e.clientX, e.clientY);
    };
    addEventListener('pointermove', onMove, { passive: true });
    muted.addEventListener('pointerdown', (e) => {
      if (tired || done) return;
      if (e.pointerType === 'touch' && !touchArmed) { e.preventDefault(); touchArmed = true; armedAt = performance.now(); dodge(e.clientX, e.clientY); K.robot.blink?.(); }
      else if (e.pointerType !== 'touch') { e.preventDefault(); dodge(e.clientX, e.clientY); }
    });

    const finish = async (voiceOn) => {
      if (done) return; done = true;
      removeEventListener('pointermove', onMove);
      removeEventListener('keydown', onKey);
      if (voiceOn) K.speaker.unlock();
      K.setVoice(voiceOn);
      localStorage.setItem('korosuke-seen', '1');
      intro.classList.add('leaving');
      gsap.to(['#intro-ask', '.intro-actions', muted, '.intro-rings'], { opacity: 0, duration: 0.35 });
      gsap.to(intro, { backgroundColor: 'rgba(5,6,15,0)', duration: 0.9 });
      K.robot.followPointer?.();
      await sleep(250);
      document.body.classList.remove('is-intro');
      bus.emit('lab:lights');            // the desk lamp clicks on
      await K.shrinkToDock(voiceOn);
      intro.hidden = true;
      state.introDone = true;
      bus.emit('intro:done');
      resolve({ voiceOn });
    };
    allow.addEventListener('click', () => finish(true));
    // keyboard + touch second tap + tired button all work normally
    muted.addEventListener('click', (e) => { if (tired || e.detail === 0 || (touchArmed && performance.now() - armedAt > 450)) finish(false); });
    const onKey = (e) => { if (e.key === 'Escape') finish(false); };
    addEventListener('keydown', onKey);
  });
}
