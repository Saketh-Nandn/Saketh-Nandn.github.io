// The inventor's room at night — a living background.
//  · dust drifting through the warm lamplight
//  · gears turning in the corners (faster while you scroll)
//  · a lamp beam that follows the cursor and reveals hidden notes
//  · circuit traces along the edges with light pulses running through them
//  · a night window (moon, stars, a drifting cloud) and a little oscilloscope
//  · surprises every 12–25 s: paper plane, shooting star, sparks, wind-up toy, drone
// Pauses when the tab is hidden; calm on phones; static for reduced motion.
import { bus, state, $ } from './bus.js';

export function initLab() {
  const c = $('#lab'), g = c.getContext('2d');
  let W, H, dpr, dust = [], gears = [], scrollV = 0, lastY = scrollY, light = state.introDone ? 1 : 0.35;
  const reduced = state.reducedMotion, phone = () => innerWidth <= 760;

  let resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = phone() ? 26 : 60;
    dust = Array.from({ length: n }, () => newMote(true));
    gears = phone()
      ? [{ x: -30, y: H - 40, r: 70, n: 14, sp: 0.06, a: 0 }]
      : [{ x: -40, y: H - 60, r: 110, n: 18, sp: 0.05, a: 0 }, { x: 120, y: H + 30, r: 62, n: 11, sp: -0.09, a: 0.2 }, { x: W + 30, y: H * 0.42, r: 80, n: 14, sp: 0.07, a: 0 }];
  };
  // dust lives mostly in the lamp's light cone (top right)
  const lamp = () => ({ x: W * (phone() ? 0.78 : 0.8), y: -10 });
  function newMote(anywhere) {
    const L = lamp(), y = anywhere ? Math.random() * H : H + 10;
    const spread = 80 + y * 0.55;
    return { x: L.x + (Math.random() - 0.5) * spread * 2, y, vx: (Math.random() - 0.5) * 0.12, vy: -0.08 - Math.random() * 0.18, r: 0.6 + Math.random() * 1.6, tw: Math.random() * 6 };
  }
  // circuit traces: right-angled wires hugging the left and right edges
  let traces = [], pulses = [];
  const buildTraces = () => {
    traces = []; pulses = [];
    // only in the side margins, never behind the text column
    const sec = document.querySelector('.section'), cs = sec && getComputedStyle(sec);
    const r = sec?.getBoundingClientRect();
    const margin = r ? Math.max(0, r.left + parseFloat(cs.paddingLeft) - 24) : 0;
    if (margin < 40) return;
    const n = phone() ? 2 : 5, step = margin / 4;
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0, x0 = left ? 0 : W, pts = [[x0, H * (0.15 + Math.random() * 0.7)]];
      let x = x0, y = pts[0][1];
      for (let k = 0; k < 4; k++) {
        x = left ? x + step * (0.4 + Math.random() * 0.6) : x - step * (0.4 + Math.random() * 0.6); pts.push([x, y]);
        y += (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 110); pts.push([x, y]);
      }
      let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      traces.push({ pts, len });
    }
  };
  const pointOn = (tr, d) => {
    for (let k = 1; k < tr.pts.length; k++) {
      const [ax, ay] = tr.pts[k - 1], [bx, by] = tr.pts[k], l = Math.hypot(bx - ax, by - ay);
      if (d <= l) return [ax + (bx - ax) * (d / l), ay + (by - ay) * (d / l)];
      d -= l;
    }
    return tr.pts[tr.pts.length - 1];
  };
  const drawTraces = () => {
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(156,196,255,.13)';
    for (const tr of traces) {
      g.beginPath(); tr.pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      const [ex, ey] = tr.pts[tr.pts.length - 1];
      g.beginPath(); g.arc(ex, ey, 3.5, 0, Math.PI * 2); g.fillStyle = 'rgba(156,196,255,.25)'; g.fill();
    }
    if (!reduced && Math.random() < 0.03 && traces.length) pulses.push({ tr: traces[(Math.random() * traces.length) | 0], d: 0 });
    pulses = pulses.filter((pl) => {
      pl.d += 2.2; if (pl.d > pl.tr.len) return false;
      const [x, y] = pointOn(pl.tr, pl.d), grd = g.createRadialGradient(x, y, 0, x, y, 9);
      grd.addColorStop(0, 'rgba(255,214,150,.95)'); grd.addColorStop(1, 'rgba(255,214,150,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
      return true;
    });
  };

  // the night window (left side) with moon, stars and a drifting cloud
  const stars = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 6 }));
  let cloudX = 0;
  // both sit in the gap left of the photo, so nothing is behind the name or text
  const heroSpot = () => {
    const p = document.querySelector('.hero-portrait'), copy = document.querySelector('.hero-copy');
    if (!p || !copy) return null;
    const pr = p.getBoundingClientRect(), cr = copy.getBoundingClientRect();
    if (pr.bottom < 0) return null;                       // the hero has scrolled away
    const gap = pr.left - cr.right;
    return gap > 110 ? { pr, gap, right: pr.left - 28 } : null;
  };
  const drawWindow = (t) => {
    if (phone()) return;
    const s = heroSpot(); if (!s) return;
    const w = Math.min(150, s.gap - 50), h = w * 1.25, x = s.right - w, y = s.pr.top + 70;
    g.save(); g.globalAlpha = 0.55;
    g.beginPath(); g.roundRect(x, y, w, h, 10); g.fillStyle = '#0a1224'; g.fill();
    g.save(); g.clip();
    stars.forEach((st) => { const a = 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + st.p)); g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x + st.x * w, y + st.y * h * 0.8, 1.6, 1.6); });
    const mx = x + w * 0.68, my = y + h * 0.24, mr = w * 0.13;
    const mg = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3); mg.addColorStop(0, 'rgba(255,240,200,.35)'); mg.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = mg; g.fillRect(x, y, w, h);
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fillStyle = '#FFF1CC'; g.fill();
    g.beginPath(); g.arc(mx + mr * 0.4, my - mr * 0.15, mr * 0.9, 0, Math.PI * 2); g.fillStyle = '#0a1224'; g.fill();   // crescent
    if (!reduced) cloudX = (cloudX + 0.15) % (w + 120);
    const cx = x - 60 + cloudX, cy = y + h * 0.42;
    g.fillStyle = 'rgba(150,170,210,.35)';
    [[0, 0, 16], [18, -8, 20], [40, 0, 15], [20, 6, 16]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); g.fill(); });
    g.restore();
    g.strokeStyle = 'rgba(255,214,160,.45)'; g.lineWidth = 4; g.beginPath(); g.roundRect(x, y, w, h, 10); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * 0.5); g.lineTo(x + w, y + h * 0.5); g.stroke();
    g.restore();
  };

  // a small oscilloscope (bottom left) showing a radio wave
  const drawScope = (t) => {
    if (phone()) return;
    const s = heroSpot(); if (!s) return;
    const w = Math.min(110, s.gap - 58), h = w * 0.6, x = s.right - w - 8, y = s.pr.top + 70 + Math.min(150, s.gap - 50) * 1.25 + 40;
    g.save(); g.globalAlpha = 0.6;
    g.beginPath(); g.roundRect(x - 8, y - 8, w + 16, h + 26, 10); g.fillStyle = '#1a2133'; g.fill(); g.strokeStyle = 'rgba(156,196,255,.3)'; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.roundRect(x, y, w, h, 6); g.fillStyle = '#04140c'; g.fill();
    g.strokeStyle = 'rgba(126,224,168,.15)'; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + (w / 4) * i, y); g.lineTo(x + (w / 4) * i, y + h); g.stroke(); }
    for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x, y + (h / 3) * i); g.lineTo(x + w, y + (h / 3) * i); g.stroke(); }
    g.beginPath();
    for (let i = 0; i <= w; i++) {
      const k = i / w, tt = (reduced ? 0 : t / 400) + k * 9;
      const v = Math.sin(tt * 2.1) * 0.55 * Math.sin(tt * 0.31) + Math.sin(tt * 7.3) * 0.12;
      const yy = y + h / 2 - v * h * 0.42;
      i ? g.lineTo(x + i, yy) : g.moveTo(x + i, yy);
    }
    g.strokeStyle = '#7EE0A8'; g.lineWidth = 2; g.shadowColor = '#7EE0A8'; g.shadowBlur = 8; g.stroke(); g.shadowBlur = 0;
    [0, 1, 2].forEach((i) => { g.beginPath(); g.arc(x + 20 + i * 22, y + h + 9, 4, 0, Math.PI * 2); g.fillStyle = i === 2 ? '#FFB454' : '#3a4258'; g.fill(); });
    g.restore();
  };
  const oldResize = resize;
  resize = () => { oldResize(); buildTraces(); };
  resize(); addEventListener('resize', resize);
  addEventListener('scroll', () => { scrollV += Math.abs(scrollY - lastY); lastY = scrollY; }, { passive: true });
  bus.on('lab:lights', () => { light = 0.2; let k = 0; const fl = setInterval(() => { k++; light = k % 2 ? 0.9 : 0.3; if (k > 4) { clearInterval(fl); light = 1; } }, 90); });
  document.body.style.setProperty('--lamp', light);

  /* ---------- surprises ---------- */
  let fx = null, nextFx = performance.now() + 12000;
  const FX = ['plane', 'star', 'sparks', 'toy', 'drone', 'plane', 'star'];
  function startFx() {
    const kind = FX[(Math.random() * FX.length) | 0];
    if (kind === 'plane') { fx = { kind, t: 0, x: -60, y: H * (0.25 + Math.random() * 0.3), trail: [] }; bus.emit('lab:plane'); }
    if (kind === 'star') fx = { kind, t: 0, x: W * (0.2 + Math.random() * 0.5), y: 60 + Math.random() * 80 };
    if (kind === 'sparks') { const gr = gears[0]; fx = { kind, t: 0, parts: Array.from({ length: 26 }, () => ({ x: gr.x + gr.r * 0.9, y: gr.y - gr.r * 0.7, vx: Math.random() * 3 - 0.5, vy: -Math.random() * 3.5, life: 1 })) }; }
    if (kind === 'toy') fx = { kind, t: 0, x: -40, dir: 1, turned: false };
    if (kind === 'drone') fx = { kind, t: 0, x: W + 60, y: H * (0.2 + Math.random() * 0.25) };
  }

  /* ---------- draw ---------- */
  const drawGear = (gr) => {
    g.save(); g.translate(gr.x, gr.y); g.rotate(gr.a);
    g.beginPath();
    for (let i = 0; i < gr.n * 2; i++) { const a = (i / (gr.n * 2)) * Math.PI * 2, rr = i % 2 ? gr.r : gr.r * 1.18; g.lineTo(rr * Math.cos(a), rr * Math.sin(a)); }
    g.closePath(); g.moveTo(gr.r * 0.32, 0); g.arc(0, 0, gr.r * 0.32, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255,180,84,.22)'; g.lineWidth = 2; g.setLineDash([]); g.stroke();
    g.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.moveTo(gr.r * 0.34 * Math.cos(a), gr.r * 0.34 * Math.sin(a)); g.lineTo(gr.r * 0.85 * Math.cos(a), gr.r * 0.85 * Math.sin(a)); }
    g.strokeStyle = 'rgba(255,180,84,.12)'; g.stroke(); g.restore();
  };
  const drawPlane = (x, y, a) => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(22, 0); g.lineTo(-16, -11); g.lineTo(-9, 0); g.lineTo(-16, 11); g.closePath();
    g.fillStyle = 'rgba(243,233,214,.92)'; g.fill(); g.strokeStyle = 'rgba(80,90,120,.8)'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(22, 0); g.lineTo(-9, 0); g.stroke(); g.restore();
  };
  const drawToy = (x, y, t, dir) => {
    g.save(); g.translate(x, y); g.scale(dir, 1);
    const step = Math.sin(t * 14) * 4;
    g.fillStyle = 'rgba(243,233,214,.85)'; g.strokeStyle = 'rgba(40,50,80,.9)'; g.lineWidth = 1.5;
    g.fillRect(-9, -26, 18, 18); g.strokeRect(-9, -26, 18, 18);                        // body
    g.fillRect(-7, -38, 14, 11); g.strokeRect(-7, -38, 14, 11);                        // head
    g.fillStyle = '#5FF3FF'; g.fillRect(-4, -35, 3, 3); g.fillRect(2, -35, 3, 3);       // eyes
    g.beginPath(); g.moveTo(-4, -8); g.lineTo(-4 + step, 0); g.moveTo(4, -8); g.lineTo(4 - step, 0); g.stroke(); // legs
    g.save(); g.translate(-11, -18); g.rotate(t * 8); g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(0, -5); g.lineTo(0, 5); g.stroke(); g.restore(); // wind-up key
    g.restore();
  };

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(50, now - last) / 16.7; last = now;
    g.clearRect(0, 0, W, H);
    document.body.style.setProperty('--lamp', (light * (state.skyLamp ?? 1)).toFixed(2));
    scrollV *= 0.9;
    drawWindow(now); drawTraces(); drawScope(now);
    // gears
    gears.forEach((gr) => { if (!reduced) gr.a += (gr.sp + Math.sign(gr.sp) * Math.min(0.25, scrollV * 0.004)) * 0.05 * dt; drawGear(gr); });
    // dust in the light
    for (const m of dust) {
      if (!reduced) { m.x += m.vx * dt; m.y += m.vy * dt; m.tw += 0.03 * dt; }
      if (m.y < -10) Object.assign(m, newMote(false));
      const L = lamp(), inBeam = Math.max(0, 1 - Math.abs(m.x - L.x) / (80 + m.y * 0.55));
      const a = (0.08 + inBeam * 0.5) * (0.6 + 0.4 * Math.sin(m.tw)) * (0.4 + light * 0.6);
      g.beginPath(); g.arc(m.x, m.y, m.r, 0, Math.PI * 2); g.fillStyle = `rgba(255,214,150,${a.toFixed(3)})`; g.fill();
    }
    // surprises
    if (!reduced && state.introDone && !fx && now > nextFx && !document.hidden) startFx();
    if (fx) {
      fx.t += dt / 60;
      if (fx.kind === 'plane') {
        fx.x += 3.2 * dt; const y = fx.y + Math.sin(fx.t * 2.2) * 26, a = Math.cos(fx.t * 2.2) * 0.25;
        fx.trail.push([fx.x - 14, y]); if (fx.trail.length > 70) fx.trail.shift();
        g.setLineDash([4, 6]); g.beginPath(); fx.trail.forEach(([x, yy], i) => (i ? g.lineTo(x, yy) : g.moveTo(x, yy))); g.strokeStyle = 'rgba(243,233,214,.25)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
        drawPlane(fx.x, y, a);
        if (fx.x > W + 80) fx = null;
      } else if (fx.kind === 'star') {
        const k = Math.min(1, fx.t / 0.9), x = fx.x + k * 260, y = fx.y + k * 110;
        const grd = g.createLinearGradient(x - 90, y - 38, x, y); grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(1, `rgba(255,240,210,${0.9 * (1 - k * 0.6)})`);
        g.beginPath(); g.moveTo(x - 90, y - 38); g.lineTo(x, y); g.strokeStyle = grd; g.lineWidth = 2; g.stroke();
        if (k >= 1) fx = null;
      } else if (fx.kind === 'sparks') {
        fx.parts.forEach((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 0.12 * dt; s.life -= 0.02 * dt; if (s.life > 0) { g.beginPath(); g.arc(s.x, s.y, 1.6, 0, Math.PI * 2); g.fillStyle = `rgba(255,${180 + Math.random() * 60 | 0},90,${s.life})`; g.fill(); } });
        if (fx.parts.every((s) => s.life <= 0)) fx = null;
      } else if (fx.kind === 'drone') {
        fx.x -= 2.1 * dt; const y = fx.y + Math.sin(fx.t * 3) * 14;
        g.save(); g.translate(fx.x, y); g.rotate(Math.sin(fx.t * 2) * 0.08);
        g.fillStyle = '#2a3045'; g.strokeStyle = 'rgba(255,214,160,.8)'; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(-14, -5, 28, 10, 4); g.fill(); g.stroke();
        [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(s * 12, -4); g.lineTo(s * 22, -10); g.stroke();
          g.beginPath(); g.ellipse(s * 22, -11, 11 * Math.abs(Math.sin(fx.t * 40)), 2, 0, 0, Math.PI * 2); g.strokeStyle = 'rgba(200,210,230,.7)'; g.stroke(); g.strokeStyle = 'rgba(255,214,160,.8)'; });
        g.beginPath(); g.arc(0, 6, 2.5, 0, Math.PI * 2); g.fillStyle = Math.sin(fx.t * 12) > 0 ? '#ff5a4f' : '#5a1a1a'; g.fill();
        g.restore();
        if (fx.x < -60) fx = null;
      } else if (fx.kind === 'toy') {
        fx.x += 0.9 * fx.dir * dt;
        if (!fx.turned && fx.x > W * 0.42) { fx.turned = true; fx.dir = -1; }
        drawToy(fx.x, H - 8, fx.t, fx.dir);
        if (fx.turned && fx.x < -50) fx = null;
      }
      if (!fx) nextFx = now + 12000 + Math.random() * 13000;
    }
    if (reduced) return;                         // one static frame is enough
    if (!document.hidden) requestAnimationFrame(frame); else setTimeout(() => requestAnimationFrame(frame), 600);
  };
  requestAnimationFrame(frame);
  if (!reduced && !state.touch) lampBeam();
}

/* ---------- the cursor is a lamp: hidden notes show where it shines ---------- */
function lampBeam() {
  const glow = $('#cursor-glow'), secrets = $('#secrets');
  let x = -999, y = -999, tx = x, ty = y;
  addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  const loop = () => {
    x += (tx - x) * 0.09; y += (ty - y) * 0.09;
    glow.style.transform = `translate3d(${x}px,${y}px,0)`;
    secrets.style.setProperty('--mx', x + 'px'); secrets.style.setProperty('--my', y + 'px');
    requestAnimationFrame(loop);
  };
  loop();
}
