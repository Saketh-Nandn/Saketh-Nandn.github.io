// Projects as "Kiteretsu's Encyclopedia" — a book of inventions.
// Desktop: two-page spreads (blueprint drawing on the left, the entry on the
// right). Phones: one page at a time. Pages turn with a 3D page-curl leaf.
import { bus, state, $, $$, sleep, esc } from './bus.js';
import { K, D } from './korosuke.js';
import { BLUEPRINTS, draw } from './sketches.js';
import { sfx } from './gags.js';

const gsap = window.gsap;
const B = D.korosuke.book;
const projects = D.projects;
let opened = false, idx = 0, turning = false;

const num = (i) => String(i + 1).padStart(2, '0');
const single = () => innerWidth <= 820;

/* ---------------- page content ---------------- */
function tocLeft() {
  return `<div class="pg-in toc"><div class="pg-kicker">Kiteretsu Daihyakka · vol. 1</div><h3>Contents</h3>
    <ol>${projects.map((p, i) => `<li><button data-goto="${i + 1}"><span>${num(i)}</span>${esc(p.title)}<i></i><em>${esc(p.year || '')}</em></button></li>`).join('')}</ol></div>`;
}
function tocRight() {
  return `<div class="pg-in toc-r"><div class="pg-kicker">How to read this book</div>
    <p class="hand big">Every invention gets two pages: the blueprint, and the story.</p>
    <p class="hand">→ use the arrows, swipe, or click a page corner<br>→ Korosuke reads each one out loud</p>
    <div class="toc-count"><span>A few favourites from the workshop.<br>Many more were built, and more are on the way.</span></div>
    <p class="sig hand">— S. N. R. Karla, inventor</p></div>`;
}
function blueprint(p, i) {
  const art = (BLUEPRINTS[p.id] || BLUEPRINTS['ms-ai'])();
  return `<div class="pg-in bp"><div class="bp-head"><span>FIG. ${num(i)}</span><span>${esc(p.title.toUpperCase())}</span></div>${art}<div class="bp-foot"><span>drawn by S.K.</span><span>scale 1:1</span></div></div>`;
}
function entry(p, i) {
  const d = p.details || {};
  return `<div class="pg-in entry"><div class="pg-kicker">Invention No. ${num(i)}${p.year ? ` · ${esc(p.year)}` : ''}</div>
    <h3>${esc(p.title)}</h3><div class="presult">${esc(p.result)}</div>
    <h4>What it does</h4><p>${esc(p.summary)}</p>
    ${d.built && d.built !== 'TODO' ? `<h4>How he built it</h4><p>${esc(d.built)}</p>` : ''}
    <h4>Parts used</h4><div class="chips">${p.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>
    <div class="entry-foot"><a href="${esc(p.github)}" target="_blank" rel="noopener">GitHub ↗</a></div>
    ${p.stamp ? `<div class="stamp">${esc(p.stamp)}</div>` : ''}</div>`;
}
/** content for view k: [left, right] on desktop, [single] on phones */
function view(k) {
  if (single()) return k === 0 ? [tocLeft() + tocRight()] : [blueprint(projects[k - 1], k - 1) + entry(projects[k - 1], k - 1)];
  return k === 0 ? [tocLeft(), tocRight()] : [blueprint(projects[k - 1], k - 1), entry(projects[k - 1], k - 1)];
}
const total = () => projects.length + 1;

/* ---------------- render ---------------- */
function paint(k) {
  const v = view(k), L = $('#page-l'), R = $('#page-r');
  if (single()) { L.innerHTML = ''; R.innerHTML = v[0] + corner(); }
  else { L.innerHTML = v[0] + corner('l'); R.innerHTML = v[1] + corner(); }
  $('#book-count').textContent = k === 0 ? 'Contents' : `Invention ${k} of ${projects.length}`;
  $('#book-prev').disabled = k === 0; $('#book-next').disabled = false; $('#book-next').setAttribute('aria-label', k === total() - 1 ? 'Close the book' : 'Next page');
  const sk = $('.book .bp .sk'); if (sk) draw(sk, 150);
}
const corner = (side = 'r') => `<button class="corner ${side}" data-turn="${side === 'r' ? 1 : -1}" aria-label="${side === 'r' ? 'Next page' : 'Previous page'}"></button>`;

export const Book = {
  init() {
    $('#book-cover').addEventListener('click', () => Book.open({}));
    $('#book').addEventListener('click', (e) => {
      const g = e.target.closest('[data-goto]'); if (g) return go(+g.dataset.goto);
      const t = e.target.closest('[data-turn]'); if (t) return go(idx + +t.dataset.turn);
    });
    $('#book-prev').addEventListener('click', () => go(idx - 1));
    $('#book-next').addEventListener('click', () => go(idx + 1));
    $('#book').addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(idx + 1); if (e.key === 'ArrowLeft') go(idx - 1); });
    let sx = null;
    $('#book').addEventListener('touchstart', (e) => (sx = e.touches[0].clientX), { passive: true });
    $('#book').addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1)); sx = null; });
    let lastSingle = single();
    addEventListener('resize', () => { if (single() !== lastSingle) { lastSingle = single(); if (opened) paint(idx); } });
  },

  /** Open the cover. byRobot: Korosuke struggles with it during the tour. */
  async open({ byRobot = false, cancelled = () => false } = {}) {
    if (opened) { if (byRobot) await K.say(B.toc); return; }
    opened = true;
    const book = $('#book'), cover = $('#book-cover');
    paint(0);
    cover.hidden = false;
    if (byRobot) { K.robot.reachUp?.(); K.robot.squint?.(true); K.say(B.heavy); }
    if (state.reducedMotion) { book.classList.remove('closed'); cover.hidden = true; }
    else {
      book.classList.add('opening');
      await gsap.timeline()
        .to(cover, { rotateY: byRobot ? -28 : -10, duration: byRobot ? 0.5 : 0.2, ease: 'power2.out' })
        .to(cover, { rotateY: byRobot ? -12 : -10, duration: byRobot ? 0.35 : 0.01 })
        .to(cover, { rotateY: -180, duration: 1, ease: 'power2.inOut', onStart: () => sfx.whoosh() })
        .to(book, { '--shift': 0, duration: 0.8, ease: 'power2.inOut' }, '<')
        .then();
      book.classList.remove('closed', 'opening'); cover.hidden = true;
    }
    // open book always sits in the centre
    gsap.set(book, { '--shift': 0, clearProps: 'transform,rotation' });
    if (byRobot) { K.robot.squint?.(false); K.robot.relaxArms?.(); K.robot.dustHands?.(); }
    $('#book-nav').hidden = false;
    if (byRobot && !cancelled()) await K.say(B.toc);
    else if (!byRobot) bus.emit('korosuke:say', { text: B.toc });
  },
  go: (k) => go(k),

  /** Korosuke reads the whole book aloud, turning each page himself, then closes it. */
  async readAll(cancelled = () => false) {
    for (let k = 1; k < total(); k++) {
      if (cancelled()) return;
      K.robot.swipe?.(1);
      await go(k, { silent: true });
      if (cancelled()) return;
      const p = projects[k - 1];
      const r = await K.say(p.say || `${p.title}. ${p.summary}`);
      if (r !== 'done' || cancelled()) return;
      await sleep(500);
    }
    if (cancelled()) return;
    await K.say(B.last);
    if (cancelled()) return;
    await Book.close({ byRobot: true });
  },

  /** Close it again: the cover swings back over and the book slides back to its closed spot. */
  async close({ byRobot = false } = {}) {
    if (!opened || turning) return;
    turning = true;
    const book = $('#book'), cover = $('#book-cover');
    if (byRobot) K.say(B.close);
    $('#book-nav').hidden = true;
    if (!state.reducedMotion) {
      // flip back to the start, page by page (fast), then the cover comes down
      while (idx > 0) { const from = idx; idx = Math.max(0, idx - 3); await turn(from, idx, -1, 0.35); }
      paint(0);
      cover.hidden = false;
      book.classList.add('opening');
      gsap.set(cover, { rotateY: -180 });
      sfx.whoosh();
      await gsap.timeline()
        .to(cover, { rotateY: 0, duration: 0.9, ease: 'power2.inOut' })
        .to(book, { '--shift': '-25%', duration: 0.8, ease: 'power2.inOut' }, '<')
        .to(book, { y: -6, duration: 0.08, yoyo: true, repeat: 1 })          // thump
        .then();
      book.classList.remove('opening');
    } else { cover.hidden = false; gsap.set(cover, { rotateY: 0 }); }
    book.classList.add('closed');
    idx = 0; opened = false; turning = false;
    if (byRobot) K.robot.dustHands?.();
  },
};

async function go(k, { silent = false } = {}) {
  if (!opened) return Book.open({});
  if (turning) return;
  // turning past the last page closes the book, like finishing a real one
  if (k >= total()) { bus.emit('korosuke:say', { text: B.close }); return Book.close(); }
  if (k < 0 || k === idx) return;
  const dir = k > idx ? 1 : -1, from = idx; idx = k;
  if (state.reducedMotion) { paint(k); if (!silent) speak(k); return; }
  turning = true;
  sfx.whoosh();
  await turn(from, k, dir);
  turning = false;
  if (!silent) speak(k);
}

function speak(k) {
  if (k === 0) return;
  const p = projects[k - 1];
  bus.emit('korosuke:say', { text: p.say || `${p.title}. ${p.summary}` });
}

/** The page-curl leaf: front = page being turned, back = page it reveals. */
function turn(from, to, dir, speed = 1) {
  const book = $('#book'), L = $('#page-l'), R = $('#page-r');
  const a = view(from), b = view(to), one = single();
  const leaf = document.createElement('div'); leaf.className = 'leaf ' + (dir > 0 ? 'fwd' : 'back') + (one ? ' one' : '');
  if (one) {
    leaf.innerHTML = `<div class="face front">${a[0]}</div><div class="face backside"></div><div class="shade"></div>`;
    R.innerHTML = b[0] + corner();
  } else if (dir > 0) {
    leaf.innerHTML = `<div class="face front">${a[1]}</div><div class="face backside">${b[0]}</div><div class="shade"></div>`;
    R.innerHTML = b[1] + corner();
  } else {
    leaf.innerHTML = `<div class="face front">${a[0]}</div><div class="face backside">${b[1]}</div><div class="shade"></div>`;
    L.innerHTML = b[0] + corner('l');
  }
  book.appendChild(leaf);
  const rot = one ? -150 : dir > 0 ? -180 : 180;
  return gsap.timeline()
    .fromTo(leaf, { rotateY: 0 }, { rotateY: rot, duration: (one ? 0.7 : 0.9) * speed, ease: 'power2.inOut' })
    .fromTo(leaf.querySelector('.shade'), { opacity: 0 }, { opacity: 0.55, duration: 0.45 * speed, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0)
    .to(leaf, { opacity: one ? 0 : 1, duration: 0.15 }, '-=0.15')
    .then(() => { leaf.remove(); paint(to); });
}
