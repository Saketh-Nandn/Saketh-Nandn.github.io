// Visual effects: the living lab background, self-drawing sketches, decrypt
// headings, 3D tilt, scroll reveals. Everything backs off for reduced motion.
import { bus, state, $, $$ } from './bus.js';
import { initLab } from './lab.js';
import { initSky } from './sky.js';
import { initSketches } from './sketches.js';

export function initEffects() {
  initSky();
  initLab();
  initSketches(state.reducedMotion);
  if (!state.reducedMotion && !state.touch) tilt();
  decryptHeadings();
  reveals();
}

/* ---------- 3D tilt on cards ---------- */
function tilt() {
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.tilt'); if (!card) return;
    const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
    const max = card.classList.contains('hero-portrait') ? 8 : 5;
    card.style.transform = `perspective(900px) rotateY(${px * max}deg) rotateX(${-py * max}deg)`;
  }, { passive: true });
  document.addEventListener('pointerout', (e) => { const card = e.target.closest?.('.tilt'); if (card && !card.contains(e.relatedTarget)) card.style.transform = ''; });
}

/* ---------- decrypt headings ---------- */
const GLYPHS = '·•+*~-=°';
export function decrypt(el, dur = 900) {
  if (state.reducedMotion) return;
  const nodes = [];
  const walk = (n) => n.childNodes.forEach((c) => (c.nodeType === 3 ? nodes.push([c, c.textContent]) : walk(c)));
  walk(el);
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    nodes.forEach(([n, full]) => {
      const done = Math.floor(full.length * k);
      n.textContent = full.slice(0, done) + full.slice(done).replace(/\S/g, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]);
    });
    if (k < 1) requestAnimationFrame(step); else nodes.forEach(([n, full]) => (n.textContent = full));
  };
  requestAnimationFrame(step);
}
function decryptHeadings() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { decrypt(e.target); io.unobserve(e.target); } }), { threshold: .6 });
  $$('[data-decrypt]').forEach((h) => { if (!h.classList.contains('hero-name')) io.observe(h); });
  bus.on('intro:done', () => decrypt($('.hero-name'), 1300));
}

/* ---------- scroll reveals ---------- */
function reveals() {
  const gsap = window.gsap, ST = window.ScrollTrigger;
  if (!gsap || !ST || state.reducedMotion) { $$('.reveal').forEach((r) => r.classList.remove('reveal')); return; }
  gsap.registerPlugin(ST);
  $$('.reveal').forEach((el) => {
    gsap.to(el, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  const tl = $('#timeline');
  gsap.fromTo(tl, { '--draw': 0 }, { '--draw': 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 75%', end: 'bottom 60%', scrub: true } });
  const jt = $('#journey-track');
  gsap.fromTo(jt, { '--progress': 0 }, { '--progress': 1, duration: 2.2, ease: 'power2.inOut', scrollTrigger: { trigger: jt, start: 'top 85%' } });
  gsap.from('.jdot', { opacity: 0, y: 12, stagger: .08, duration: .5, scrollTrigger: { trigger: jt, start: 'top 85%' } });
  gsap.from('.vault', { opacity: 0, y: 40, stagger: .15, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.vaults', start: 'top 85%' } });
  gsap.from('.book-wrap', { opacity: 0, y: 50, rotate: -2, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.book-wrap', start: 'top 85%' } });
  gsap.from('.channel', { opacity: 0, x: -30, stagger: .08, duration: .6, ease: 'power3.out', scrollTrigger: { trigger: '#channels', start: 'top 85%' } });
}
