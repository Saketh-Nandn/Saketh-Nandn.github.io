// Skills: one small robot hand on every box.
// First visit: it catches the skills Korosuke throws and fits them in. After that
// it rides around all four sides of its box, turning screws, welding and tapping
// loose skills back in. Point at a skill and the hand points at it too.
// The parts (base, two arm pieces, joints, hand poses) are one picture, each part
// drawn around its own joint; they are put together here with simple arm maths.
import { state, $$, sleep } from './bus.js';

const gsap = window.gsap, PI = Math.PI, RAD = PI / 180;
const CELL = 352, PX = 16;                                   // one part in the picture; its pixels per unit
const PART = { base: 0, lower: 1, upper: 2, kS: 3, kE: 4, kF: 5, open: 6, half: 7, grip: 8, point: 9, thumb: 10, driver: 11, torch: 12 };
const TIP = { open: [8.5, 105.6], half: [7.5, 102], grip: [6.9, 101], point: [8.6, 113.6], thumb: [6.2, 105], driver: [10.2, 109], torch: [9.6, 109.4] };   // wrist to tip: length, drawn angle
const L1 = 6.53, L2 = 5.35, A1 = -77.2 * RAD, A2 = -157 * RAD, SH = 3.48;
const PAD = 100, R = 14, SCREW = 9;
const pick = (a) => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const small = () => innerWidth < 760;
const atlas = new Image();
let K = 5.8, cells = [], working = false;

export const Hands = {
  init(wall) {
    atlas.src = 'assets/img/hand-parts.webp?v=1';
    K = small() ? 5.2 : 5.8;
    cells = $$('.pgroup', wall).map((el, i) => new Cell(el, i));
    atlas.onload = () => cells.forEach((c) => c.draw(0));
    if (state.reducedMotion) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { const c = cells.find((x) => x.el === e.target); if (c) c.seen = e.isIntersecting; }), { rootMargin: '110px' });
    cells.forEach((c) => io.observe(c.el));
    let last = 0;
    const loop = (t) => { const dt = Math.min(0.04, (t - last) / 1000 || 0); last = t; for (const c of cells) if (c.seen) c.draw(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  },
  /** Korosuke throws a skill: the hand of its box catches it and fits it in. `throwIt` brings it to where the hand waits. */
  give(tile, throwIt) {
    const c = cells.find((x) => x.el.contains(tile)); if (!c) { tile.classList.add('in'); return; }
    const gen = c.gen; c.todo++;
    c.queue = c.queue.then(() => (gen === c.gen ? fit(c, tile, throwIt) : 0)).catch((e) => { if (e) console.error(e); if (gen === c.gen) tile.classList.add('in'); }).then(() => { if (gen === c.gen) c.todo--; });
  },
  get busy() { return cells.some((c) => c.todo > 0); },
  /** Stop everything at once (the visitor moved on). */
  flush() { cells.forEach((c) => { c.stop(); c.queue = Promise.resolve(); c.todo = 0; c.rest().catch(() => {}); }); },
  /** From now on they keep fixing the boxes. */
  startWork() {
    if (working || state.reducedMotion) return; working = true;
    setInterval(() => {
      if (state.modal || document.hidden) return;
      const on = cells.filter((c) => c.seen), free = on.filter((c) => !c.busy && !c.guest && !c.todo && performance.now() > c.pause);
      if (on.filter((c) => c.busy).length < (small() ? 1 : 3) && free.length) work(pick(free));
    }, 500);
  },
};

class Cell {
  constructor(el, i) {
    this.el = el; this.tiles = $$('.ptile', el); this.gen = 0; this.todo = 0; this.queue = Promise.resolve(); this.busy = this.guest = this.arc = false; this.pause = 0; this.pose = 'half'; this.sparks = []; this.seams = []; this.seen = true;
    this.screws = [0, 1, 2, 3].map(() => { const s = document.createElement('i'); s.className = 'pscrew'; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); return s; });
    this.cv = document.createElement('canvas'); this.cv.className = 'phand'; this.cv.setAttribute('aria-hidden', 'true'); el.appendChild(this.cv); this.g = this.cv.getContext('2d');
    this.size();
    const side = this.flat('top'), r = this.restAt('top');
    this.s = { p: side.a + side.L * (0.5 + (i % 3) * 0.16), face: 1, hx: r.hx, hy: r.hy, ha: r.ha, hl: r.hl };
    new ResizeObserver(() => this.size()).observe(el);
    this.tiles.forEach((t) => { t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pointAt(this, t); }); t.addEventListener('pointerleave', () => letGo(this)); });
  }
  size() {
    const w = this.el.offsetWidth, h = this.el.offsetHeight; if (w === this.w && h === this.h) return;
    const d = Math.min(2, devicePixelRatio || 1); this.w = w; this.h = h; this.d = d; this.cv.width = (w + PAD * 2) * d; this.cv.height = (h + PAD * 2) * d; this.cv.style.width = w + PAD * 2 + 'px'; this.cv.style.height = h + PAD * 2 + 'px';
    this.A = w - 2 * R; this.B = h - 2 * R; this.C = PI / 2 * R; this.P = 2 * (this.A + this.B) + 4 * this.C;
    if (this.s) this.draw(0);
  }
  /** The straight part of a side: where it starts on the way around, and how long it is. */
  flat(side) { const { A, B, C } = this; return { top: { a: 0, L: A }, right: { a: A + C, L: B }, bottom: { a: A + B + 2 * C, L: A }, left: { a: 2 * A + B + 3 * C, L: B } }[side]; }
  /** A point on the border, and the direction of the border there. */
  rail(p) {
    const { A, B, C, P, w, h } = this; p = ((p % P) + P) % P;
    const len = [A, B, A, B], mid = [[w - R, R], [w - R, h - R], [R, h - R], [R, R]], from = [[R, 0], [w, R], [w - R, h], [0, h - R]];
    for (let i = 0; i < 4; i++) {
      const f = i * PI / 2;
      if (p <= len[i]) return { x: from[i][0] + Math.cos(f) * p, y: from[i][1] + Math.sin(f) * p, f };
      p -= len[i];
      if (p <= C) { const a = f + p / R; return { x: mid[i][0] + Math.sin(a) * R, y: mid[i][1] - Math.cos(a) * R, f: a }; }
      p -= C;
    }
    return { x: R, y: 0, f: 0 };
  }
  /** From the hand's own space (x along the border, y into the box) to the box. */
  toBox(p, face, x, y) { const q = this.rail(p), c = Math.cos(q.f), s = Math.sin(q.f); return { x: q.x + face * x * c - y * s, y: q.y + face * x * s + y * c }; }
  get tip() { const s = this.s; return this.toBox(s.p, s.face, s.hx, s.hy); }
  get side() { const p = ((this.s.p % this.P) + this.P) % this.P, { A, B, C } = this; return p < A + C / 2 ? 'top' : p < A + B + C * 1.5 ? 'right' : p < 2 * A + B + C * 2.5 ? 'bottom' : p < this.P - C / 2 ? 'left' : 'top'; }
  /** Where to put the base, and how to reach, to touch the point (x, y) from a side. */
  reach(side, x, y, hl) {
    const { w, h } = this, f = this.flat(side), off = { top: x - R, right: y - R, bottom: w - R - x, left: h - R - y }[side], depth = { top: y, right: w - x, bottom: h - y, left: x }[side];
    const dy = depth - hl + SH * K, o = clamp(Math.sqrt(Math.max(0, (7 * K) ** 2 - dy * dy)), 3.4 * K, 8 * K), at = f.a + off, now = this.s.face > 0 ? 1 : -1;
    const fits = (face) => { const b = off + face * o; return b >= -2 && b <= f.L + 2; }, face = fits(now) || !fits(-now) ? now : -now;
    return { p: at + face * o, face, hx: -o, hy: depth, ha: PI / 2 };
  }
  /** The side a skill is easiest to reach from. The top costs extra: the title is there. */
  best(tile) {
    const b = this.boxOf(tile), m = { top: [b.y + 40, b.x + b.w / 2, b.y], right: [this.w - b.x - b.w, b.x + b.w, b.y + b.h / 2], bottom: [this.h - b.y - b.h, b.x + b.w / 2, b.y + b.h], left: [b.x, b.x, b.y + b.h / 2] };
    const sides = small() ? ['top', 'bottom'] : Object.keys(m);       // no room beside the boxes on a phone
    const side = sides.sort((a, z) => m[a][0] - m[z][0])[0]; return { side, x: m[side][1], y: m[side][2] };
  }
  boxOf(tile) { let x = this.el.clientLeft, y = this.el.clientTop, n = tile; while (n && n !== this.el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: tile.offsetWidth, h: tile.offsetHeight }; }

  /* ---- moving ---- */
  async go(to, d = 0.3, ease = 'power2.inOut') { const gen = this.gen; await gsap.to(this.s, { ...to, duration: d, ease, overwrite: 'auto' }).then(); if (gen !== this.gen) throw 0; }
  async wait(s) { const gen = this.gen; await sleep(s * 1000); if (gen !== this.gen) throw 0; }
  /** Change the hand's pose; the arm makes room for the new length. */
  take(pose, d = 0.16) { this.pose = pose; return this.go({ hl: TIP[pose][0] * K }, d); }
  restAt(side) { const low = side === 'left' || side === 'right'; return { hx: (low ? -7.9 : -5.5) * K, hy: (low ? -0.8 : -4.7) * K, ha: 102 * RAD, hl: TIP.half[0] * K }; }
  async rest(d = 0.32) { this.pose = 'half'; await this.go(this.restAt(this.side), d); }
  /** Ride to another place on the border, the short way round, and turn to face the work. */
  async ride(p, face) {
    const P = this.P, dp = ((p - this.s.p + P * 1.5) % P + P) % P - P / 2, d = clamp(Math.abs(dp) / 420, 0.12, 1.1);
    await Promise.all([this.go({ p: this.s.p + dp }, d), face === this.s.face ? 0 : this.go({ face }, Math.min(0.3, Math.max(0.2, d)))]);
  }
  /** Everything stops; a skill still in the air or in the hand is let go. */
  stop() { this.gen++; gsap.killTweensOf(this.s); this.s.face = this.s.face < 0 ? -1 : 1; this.ghost?.remove(); this.ghost = this.held = null; this.busy = this.arc = false; this.seams.forEach((m) => (m.hot = false)); }
  spark(x, y, n, v) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), k = rnd(0.2, 1) * v; this.sparks.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - v * 0.2, l: rnd(0.15, 0.5) }); } }

  /* ---- drawing ---- */
  part(name, x, y, rot, stretch = 1, axis = 0) {
    const g = this.g, i = PART[name], k = K / PX; g.save(); g.translate(x, y); g.rotate(rot);
    if (stretch !== 1) { g.rotate(axis); g.scale(stretch, 1); g.rotate(-axis); }
    g.drawImage(atlas, (i % 4) * CELL, (i >> 2) * CELL, CELL, CELL, -CELL / 2 * k, -CELL / 2 * k, CELL * k, CELL * k); g.restore();
  }
  draw(dt) {
    const g = this.g, s = this.s; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w + PAD * 2, this.h + PAD * 2); g.translate(PAD, PAD); g.lineCap = g.lineJoin = 'round';
    this.seams = this.seams.filter((m) => (m.life -= m.hot ? 0 : dt * 0.4) > 0);
    for (const m of this.seams) {
      g.beginPath(); const n = Math.max(1, Math.abs(m.b - m.a) / 4 | 0); for (let i = 0; i <= n; i++) { const q = this.rail(m.a + (m.b - m.a) * i / n); g.lineTo(q.x, q.y); }
      g.globalAlpha = m.life * 0.35; g.strokeStyle = '#ff7a2a'; g.lineWidth = 7; g.stroke(); g.globalAlpha = m.life; g.strokeStyle = '#ffd59a'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    }
    if (atlas.complete && atlas.naturalWidth) {
      const q = this.rail(s.p), sy = -SH * K, fx = s.hx - Math.cos(s.ha) * s.hl, fy = s.hy - Math.sin(s.ha) * s.hl;
      let dx = fx, dy = fy - sy; const l1 = L1 * K, l2 = L2 * K, d = Math.max(l1 - l2 + 1, Math.hypot(dx, dy)), st = Math.max(1, d / (l1 + l2 - 0.5)), a = l1 * st, b = l2 * st;
      const e = Math.atan2(dy, dx) + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), ex = Math.cos(e) * a, ey = sy + Math.sin(e) * a, u = Math.atan2(fy - ey, fx - ex);
      g.save(); g.translate(q.x, q.y); g.rotate(q.f); g.scale(Math.abs(s.face) < 0.04 ? 0.04 : s.face, 1);
      this.part('lower', 0, sy, e - A1, st, A1); this.part('base', 0, 0, 0); this.part('kS', 0, sy, 0);
      this.part('upper', ex, ey, u - A2, st, A2); this.part('kE', ex, ey, 0);
      this.part(this.pose, fx, fy, s.ha - TIP[this.pose][1] * RAD); this.part('kF', fx, fy, 0); g.restore();
    }
    const t = this.tip;
    if (this.held) {                                              // the skill hangs from the fingertips
      const f = this.rail(s.p).f, cx = s.face * Math.cos(s.ha), cy = Math.sin(s.ha), ux = cx * Math.cos(f) - cy * Math.sin(f), uy = cx * Math.sin(f) + cy * Math.cos(f), { el, w, h } = this.held;
      const k = Math.min(w / 2 / Math.max(0.001, Math.abs(ux)), h / 2 / Math.max(0.001, Math.abs(uy))) - 5; gsap.set(el, { x: t.x + ux * k - w / 2 - this.el.clientLeft, y: t.y + uy * k - h / 2 - this.el.clientTop, scale: 1, rotation: 0 });
    }
    g.globalCompositeOperation = 'lighter';
    if (this.arc) { const r = rnd(10, 22), f = g.createRadialGradient(t.x, t.y, 0, t.x, t.y, r); f.addColorStop(0, '#fff'); f.addColorStop(0.2, 'rgba(180,218,255,.8)'); f.addColorStop(1, 'rgba(90,150,255,0)'); g.fillStyle = f; g.fillRect(t.x - r, t.y - r, r * 2, r * 2); this.spark(t.x, t.y, 2, 150); }
    this.sparks = this.sparks.filter((p) => (p.l -= dt) > 0); g.lineWidth = 1.2;
    for (const p of this.sparks) { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.strokeStyle = `rgba(255,196,120,${Math.min(1, p.l * 3)})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
  }
}

/* ---------------- first visit: catch and fit ---------------- */
async function fit(c, tile, throwIt) {
  const gen = c.gen, b = c.boxOf(tile), at = c.best(tile), end = c.reach(at.side, at.x, at.y, TIP.grip[0] * K), hold = { hx: -8 * K, hy: -8 * K, ha: 150 * RAD };
  c.busy = true; end.hy += 5;                                       // the fingers overlap the edge a little
  // it flies to where the hand will be waiting
  const m = c.toBox(end.p, end.face, hold.hx - (at.side === 'top' || at.side === 'bottom' ? b.w : b.h) / 2, hold.hy), box = c.el.getBoundingClientRect();
  const air = throwIt({ x: box.left + m.x - b.w / 2, y: box.top + m.y - b.h / 2 }, b.w, b.h); c.ghost = air.el;
  c.pose = 'open'; await Promise.all([c.ride(end.p, end.face), c.go({ ...hold, hl: TIP.open[0] * K }, 0.35)]);
  await air.done; if (gen !== c.gen) throw 0;
  air.el.classList.remove('pfly'); air.el.classList.add('pheld'); c.el.appendChild(air.el); c.held = { el: air.el, w: b.w, h: b.h };
  await c.take('grip', 0.1);
  await c.go({ hx: end.hx, hy: end.hy - 9, ha: end.ha }, 0.4);
  await c.go({ hy: end.hy }, 0.1, 'power3.in');
  c.held = c.ghost = null; tile.style.transition = 'none'; tile.classList.add('in'); void tile.offsetWidth; tile.style.transition = ''; air.el.remove(); c.spark(at.x, at.y, 6, 90); c.pose = 'open';
  await c.go({ hy: end.hy - 12 }, 0.12); await c.rest(0.26); if (c.todo <= 1) await home(c);
  if (c.todo <= 1 && c.tiles.every((t) => t.classList.contains('in'))) await cheer(c);
  c.busy = false;
}
/** All done: a thumbs up from the top of the box. */
async function cheer(c) {
  const f = c.flat('top'); await c.ride(f.a + f.L * 0.6, 1); c.pose = 'thumb';
  await c.go({ hx: -9.8 * K, hy: -11.5 * K, ha: 184 * RAD, hl: TIP.thumb[0] * K }, 0.35, 'back.out(1.6)'); await c.wait(0.9); await c.rest();
}

/* ---------------- later: they keep fixing the boxes ---------------- */
const sides = () => (small() ? ['top', 'bottom'] : ['top', 'right', 'bottom', 'left']);
async function screw(c) {
  const n = Math.random() * 4 | 0, el = c.screws[n], x = n % 2 ? c.w - SCREW : SCREW, y = n > 1 ? c.h - SCREW : SCREW, side = small() || Math.random() < 0.5 ? (n > 1 ? 'bottom' : 'top') : (n % 2 ? 'right' : 'left'), r = c.reach(side, x, y, TIP.driver[0] * K);
  await c.ride(r.p, r.face); await c.take('driver'); await c.go({ hx: r.hx, hy: r.hy - 12, ha: r.ha }, 0.35); await c.go({ hy: r.hy }, 0.14);
  for (let i = 0; i < 4; i++) { gsap.to(el, { rotation: '+=140', duration: 0.3, ease: 'power2.inOut' }); await c.go({ ha: r.ha + 0.12 }, 0.28); await c.go({ ha: r.ha - 0.1 }, 0.18); }
  await c.go({ hy: r.hy - 14, ha: r.ha }, 0.2);
}
async function weld(c) {
  const side = pick(sides()), f = c.flat(side), n = Math.min(80, f.L * 0.4), o = 3.5 * K, face = Math.random() < 0.5 ? 1 : -1, from = rnd(Math.max(0, face > 0 ? 0 : o), f.L - n - (face > 0 ? o : 0)), back = Math.random() < 0.5;
  let a = f.a + from, b = a + n; if (back) [a, b] = [b, a];
  await c.ride(a + face * o, face); await c.take('torch'); await c.go({ hx: -o, hy: -1, ha: PI / 2 }, 0.35);
  const m = { a, b: a, life: 1, hot: true }; c.seams.push(m); c.arc = true;
  const gen = c.gen, p0 = c.s.p;
  await gsap.to(c.s, { p: p0 + (b - a), duration: 2, ease: 'none', overwrite: 'auto', onUpdate: () => { m.b = a + (c.s.p - p0); } }).then();
  m.hot = false; if (gen !== c.gen) throw 0; c.arc = false;
}
async function tap(c) {
  const t = pick(c.tiles.filter((x) => x.classList.contains('in'))); if (!t) return;
  const at = c.best(t), r = c.reach(at.side, at.x, at.y, TIP.point[0] * K);
  gsap.to(t, { rotation: 4, y: 2, duration: 0.4, ease: 'back.out(3)' }); await c.ride(r.p, r.face); await c.take('point'); await c.go({ hx: r.hx, hy: r.hy - 10, ha: r.ha }, 0.35);
  for (let i = 0; i < 2; i++) { await c.go({ hy: r.hy + 2 }, 0.08, 'power3.in'); if (i) gsap.to(t, { rotation: 0, y: 0, duration: 0.15, clearProps: 'transform' }); await c.go({ hy: r.hy - 8 }, 0.14); }
}
/** Every hand rests on top of its own box, so two neighbours never rest in the same gap. */
async function home(c) { if (c.side === 'top') return; const f = c.flat('top'); await c.ride(f.a + f.L * rnd(0.3, 0.7), c.s.face); await c.rest(); }
const JOBS = [screw, weld, tap]; let turn = 0;
async function work(c) {
  const gen = c.gen; c.busy = true;
  try { await JOBS[turn++ % 3](c); await c.rest(); await home(c); } catch (e) { if (e) console.error(e); }
  if (gen === c.gen) { c.busy = false; c.pause = performance.now() + rnd(1500, 4000); }
}

/* ---------------- the visitor points at a skill ---------------- */
async function pointAt(c, t) {
  if (!working || c.todo || !t.classList.contains('in')) return;
  c.stop(); c.guest = true; clearTimeout(c.back); c.tiles.forEach((x) => { gsap.killTweensOf(x); gsap.set(x, { clearProps: 'transform' }); });
  const at = c.best(t), r = c.reach(at.side, at.x, at.y, TIP.point[0] * K);
  try { await c.rest(0.12); await c.ride(r.p, r.face); await c.take('point', 0.08); await c.go({ hx: r.hx, hy: r.hy + 1, ha: r.ha }, 0.26, 'back.out(1.3)'); } catch (e) { if (e) console.error(e); }
}
function letGo(c) {
  if (!c.guest) return; clearTimeout(c.back);
  c.back = setTimeout(async () => { c.stop(); try { await c.rest(); await home(c); c.guest = false; c.pause = performance.now() + 1200; } catch { /* pointed at again */ } }, 140);
}
