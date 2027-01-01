// Hand-drawn blueprint sketches (plain SVG paths) that draw themselves line by
// line. Used for the encyclopedia pages, the faint section backgrounds and the
// dimension lines under headings. Every shape is a <path pathLength="1"> so one
// CSS animation can draw any of them.

/* ---------- tiny path helpers ---------- */
const p = (d, cls = '') => `<path class="s ${cls}" pathLength="1" d="${d}"/>`;
const line = (x1, y1, x2, y2, cls) => p(`M${x1} ${y1}L${x2} ${y2}`, cls);
const rect = (x, y, w, h, cls) => p(`M${x} ${y}h${w}v${h}h${-w}Z`, cls);
const rrect = (x, y, w, h, r, cls) => p(`M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`, cls);
const circ = (cx, cy, r, cls) => p(`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, cls);
const arc = (cx, cy, r, a0, a1, cls) => { const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1); return p(`M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`, cls); };
const poly = (pts, close, cls) => p('M' + pts.map((q) => q.join(' ')).join('L') + (close ? 'Z' : ''), cls);
const txt = (x, y, t, size = 15, anchor = 'start', rot = 0) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${t}</text>`;
const dim = (x1, x2, y, label) => line(x1, y, x2, y, 'thin') + line(x1, y - 6, x1, y + 6, 'thin') + line(x2, y - 6, x2, y + 6, 'thin') + p(`M${x1 + 8} ${y - 4}L${x1} ${y}L${x1 + 8} ${y + 4}`, 'thin') + p(`M${x2 - 8} ${y - 4}L${x2} ${y}L${x2 - 8} ${y + 4}`, 'thin') + txt((x1 + x2) / 2, y - 8, label, 14, 'middle');
const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 9; return line(x1, y1, x2, y2, 'thin') + p(`M${(x2 - h * Math.cos(a - 0.45)).toFixed(1)} ${(y2 - h * Math.sin(a - 0.45)).toFixed(1)}L${x2} ${y2}L${(x2 - h * Math.cos(a + 0.45)).toFixed(1)} ${(y2 - h * Math.sin(a + 0.45)).toFixed(1)}`, 'thin'); };
const gear = (cx, cy, r, n = 10) => { const pts = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r : r * 1.22; pts.push([(cx + rr * Math.cos(a)).toFixed(1), (cy + rr * Math.sin(a)).toFixed(1)]); } return poly(pts, true) + circ(cx, cy, r * 0.35); };
const wave = (x, y, w, amp, n) => { let d = `M${x} ${y}`; for (let i = 1; i <= n; i++) d += `Q${x + (w / n) * (i - 0.5)} ${y + (i % 2 ? -amp : amp)} ${x + (w / n) * i} ${y}`; return p(d); };

const svg = (inner, vb = '0 0 400 300') => `<svg class="sk" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;

/* ---------- project blueprints (encyclopedia, left pages) ---------- */
export const BLUEPRINTS = {
  rescue: () => svg(
    // arena grid
    rect(20, 170, 170, 110) + line(77, 170, 77, 280, 'thin') + line(133, 170, 133, 280, 'thin') + line(20, 207, 190, 207, 'thin') + line(20, 243, 190, 243, 'thin') +
    p('M40 262 L40 225 L105 225 L105 190 L170 190', 'dash') + circ(170, 190, 6) + txt(176, 186, 'victim!', 14) +
    // robot (side view)
    rrect(230, 110, 130, 60, 10) + circ(255, 185, 18) + circ(335, 185, 18) + circ(255, 185, 5) + circ(335, 185, 5) +
    rect(300, 82, 34, 28) + circ(317, 96, 8) + line(250, 110, 250, 80) + circ(250, 76, 4) +
    arrow(317, 58, 317, 80) + txt(318, 52, 'camera eye', 14, 'middle') +
    arrow(225, 140, 200, 140) + txt(196, 132, 'sockets → PC', 13, 'end') +
    dim(230, 360, 230, '≈ 30 cm') + txt(30, 160, 'arena map (top view)', 14) + txt(240, 30, 'Fig. — Rapid Rescue', 20)),
  yolo: () => svg(
    rect(20, 50, 190, 140) + p('M40 170 L80 120 L110 150 L150 95 L190 170', 'thin') + circ(170, 80, 10, 'thin') +
    rect(70, 100, 60, 55, 'hot') + txt(72, 96, 'hammer 0.99', 13) + rect(140, 70, 50, 40, 'hot') + txt(142, 66, 'tool 0.97', 13) +
    arrow(215, 120, 245, 120) +
    [0, 1, 2].map((k) => [0, 1, 2, 3].map((j) => circ(270 + k * 45, 75 + j * 30 + k * 8, 8)).join('')).join('') +
    line(278, 83, 307, 91, 'thin') + line(278, 113, 307, 121, 'thin') + line(323, 99, 352, 107, 'thin') + line(323, 129, 352, 137, 'thin') +
    txt(300, 230, 'YOLOv8 + box fusion', 15, 'middle') + dim(20, 210, 220, '640 px') + txt(20, 30, 'Fig. — Object detector', 20)),
  summarizer: () => svg(
    rect(30, 50, 120, 170) + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => line(42, 70 + k * 16, 138 - (k % 3) * 14, 70 + k * 16, 'thin')).join('') +
    arrow(160, 135, 200, 135) + rrect(205, 105, 70, 60, 10) + txt(240, 140, 'TextRank', 14, 'middle') + txt(240, 183, 'TF-IDF', 14, 'middle') +
    arrow(280, 135, 310, 135) + rect(315, 95, 70, 80) + [0, 1, 2].map((k) => line(325, 115 + k * 18, 375, 115 + k * 18, 'thin')).join('') +
    txt(90, 245, 'long text', 15, 'middle') + txt(350, 200, 'the gist ✓', 15, 'middle') + txt(30, 30, 'Fig. — Text summarizer', 20)),
  sdr: () => svg(
    rrect(30, 120, 90, 70, 8) + line(60, 120, 60, 70) + circ(60, 66, 4) + circ(95, 155, 12) + rect(40, 135, 30, 20, 'thin') +
    rrect(280, 120, 90, 70, 8) + line(340, 120, 340, 70) + circ(340, 66, 4) + circ(305, 155, 12) + rect(330, 135, 30, 20, 'thin') +
    wave(130, 150, 140, 12, 6) + rrect(180, 90, 40, 34, 6) + arc(200, 90, 12, Math.PI, Math.PI * 2) + txt(200, 140, 'AES', 13, 'middle') +
    txt(75, 215, 'board A', 14, 'middle') + txt(325, 215, 'radio B', 14, 'middle') + txt(200, 250, 'TCP/UDP · encrypted voice', 15, 'middle') + txt(30, 30, 'Fig. — Secure radio link', 20)),
  iot: () => svg(
    p('M60 230 Q60 180 90 160 Q70 150 75 125 Q100 135 95 160 Q120 150 125 125 Q140 150 110 165 Q90 180 92 230') + rect(40, 230, 80, 40) +
    line(130, 250, 170, 250, 'thin') + rect(170, 215, 100, 65) + [0, 1, 2, 3, 4].map((k) => line(180 + k * 18, 215, 180 + k * 18, 205, 'thin')).join('') + txt(220, 255, 'Arduino', 14, 'middle') +
    p('M60 120 Q55 100 60 90 Q65 100 60 120Z', 'hot') + line(60, 85, 60, 40, 'thin') + p('M40 40 h40', 'thin') + txt(84, 44, 'water drip', 13) +
    p('M300 120 L330 90 L360 110 L345 150', '') + circ(300, 120, 7) + circ(330, 90, 7) + circ(360, 110, 7) + p('M345 150 l-10 10 m10 -10 l12 8', 'thin') + txt(330, 70, 'robot arm', 14, 'middle') +
    txt(20, 30, 'Fig. — IoT automation', 20) + txt(130, 290, 'sensors → auto-water', 13, 'start')),
  analytics: () => svg(
    line(40, 220, 210, 220) + line(40, 220, 40, 60) + p('M45 190 L70 160 L95 170 L120 120 L145 135 L170 90 L200 100', '') +
    [0, 1, 2, 3, 4].map((k) => line(36, 220 - k * 35, 44, 220 - k * 35, 'thin')).join('') + txt(120, 245, 'weather over time', 14, 'middle') +
    [0, 1, 2].map((r) => [0, 1, 2].map((c) => rect(250 + c * 40, 70 + r * 40, 34, 34, 'thin')).join('')).join('') +
    txt(267, 95, '3', 22, 'middle') + txt(307, 135, '7', 22, 'middle') + txt(347, 175, '1', 22, 'middle') + txt(307, 230, 'SVC vs KNN', 15, 'middle') + txt(20, 30, 'Fig. — Data analytics', 20)),
  'ms-ai': () => svg(
    p('M150 200 Q110 200 110 160 Q90 150 100 120 Q95 90 130 85 Q140 60 175 65 Q200 50 225 68 Q260 62 270 95 Q300 105 290 140 Q300 170 265 180 Q255 205 220 200 Z') +
    [[140, 120], [180, 100], [220, 115], [250, 145], [195, 155], [160, 165]].map(([x, y]) => circ(x, y, 6)).join('') +
    line(146, 118, 174, 102, 'thin') + line(186, 102, 214, 113, 'thin') + line(225, 120, 246, 140, 'thin') + line(200, 152, 244, 146, 'thin') + line(166, 163, 190, 157, 'thin') +
    txt(200, 250, 'coming soon…', 18, 'middle') + txt(20, 30, 'Fig. — Next inventions', 20)),
};

/* ---------- faint background sketches, one per section ---------- */
export const SECTION_SKETCHES = {
  about: () => svg(gear(120, 120, 60, 12) + gear(215, 190, 38, 9) + circ(300, 90, 34) + p('M288 124 h24 M290 132 h20') + txt(300, 60, 'idea!', 18, 'middle') + dim(60, 260, 270, 'scale 1:1')),
  experience: () => svg(rect(40, 40, 110, 220) + [0, 1, 2, 3, 4].map((k) => rect(52, 55 + k * 40, 86, 28, 'thin') + circ(126, 69 + k * 40, 4, 'thin')).join('') + line(150, 90, 250, 90, 'dash') + rrect(250, 60, 110, 60, 10) + txt(305, 96, 'API', 18, 'middle') + line(305, 120, 305, 190, 'dash') + circ(305, 215, 25) + txt(305, 221, 'DB', 16, 'middle') + txt(40, 285, 'rack 01 — services', 15)),
  skills: () => svg(p('M80 80 h240 a120 120 0 0 1 -240 0 Z') + line(80, 80, 320, 80) + arrow(200, 60, 200, 10) + arrow(240, 70, 300, 20) + arrow(160, 70, 100, 20) + txt(200, 250, 'pouch — depth: ∞', 18, 'middle') + dim(80, 320, 230, 'no bottom')),
  education: () => svg(poly([[200, 60], [330, 110], [200, 160], [70, 110]], true) + p('M120 130 v50 q80 40 160 0 v-50') + line(330, 110, 330, 180, 'thin') + circ(330, 186, 6) + rect(110, 220, 180, 24) + rect(120, 244, 160, 20) + txt(200, 40, 'upgrade++', 18, 'middle')),
  projects: () => svg(rect(80, 60, 240, 170) + line(200, 60, 200, 230) + p('M90 80 q55 -14 100 0 M210 80 q55 -14 100 0', 'thin') + [0, 1, 2, 3, 4].map((k) => line(95, 100 + k * 22, 185, 100 + k * 22, 'thin') + line(215, 100 + k * 22, 305, 100 + k * 22, 'thin')).join('') + txt(200, 270, 'vol. 1 — inventions', 17, 'middle')),
  certificates: () => svg(p('M150 60 h100 v40 a50 50 0 0 1 -100 0 Z') + p('M150 70 h-30 a25 25 0 0 0 30 35 M250 70 h30 a25 25 0 0 1 -30 35') + line(200, 150, 200, 190) + rect(160, 190, 80, 20) + rect(140, 210, 120, 22) + txt(200, 40, '★ ★ ★', 18, 'middle')),
  contact: () => svg(poly([[60, 150], [330, 60], [260, 250], [200, 180]], true) + line(200, 180, 330, 60) + p('M60 150 L200 180', 'thin') + p('M40 260 Q120 200 180 240 T340 230', 'dash') + txt(320, 270, 'send →', 18, 'end')),
};

/* ---------- start drawing ---------- */
export function draw(el, delayMs = 0) {
  const parts = el.querySelectorAll('.s, text');
  let i = 0;
  parts.forEach((s) => { s.style.setProperty('--i', i++); });
  el.style.setProperty('--d0', delayMs + 'ms');
  el.classList.remove('go'); void el.getBoundingClientRect(); el.classList.add('go');
}

/** Draw section backgrounds + heading dimension lines as they scroll into view. */
export function initSketches(reduced) {
  document.querySelectorAll('.section[id]').forEach((sec) => {
    const make = SECTION_SKETCHES[sec.id]; if (!make) return;
    const holder = document.createElement('div'); holder.className = 'bg-sketch'; holder.innerHTML = make();
    sec.prepend(holder);
  });
  document.querySelectorAll('.sec-head h2[data-dim]').forEach((h) => {
    const s = document.createElement('div'); s.className = 'dimline';
    s.innerHTML = svg(dim(4, 296, 24, h.dataset.dim), '0 0 300 34');
    h.after(s);
  });
  const targets = document.querySelectorAll('.bg-sketch .sk, .dimline .sk');
  const notes = document.querySelectorAll('.note');
  if (reduced) { [...targets, ...notes].forEach((t) => t.classList.add('go', 'static')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { draw(e.target); io.unobserve(e.target); } }), { threshold: 0.25 });
  targets.forEach((t) => io.observe(t));
  // notes are clipped while unwritten (invisible to the observer), so watch their parent
  const nio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.querySelectorAll(':scope > .note').forEach((n, i) => setTimeout(() => n.classList.add('go'), 400 + i * 900)); nio.unobserve(e.target); } }), { threshold: 0.3 });
  new Set([...notes].map((n) => n.parentElement)).forEach((p) => nio.observe(p));
}
