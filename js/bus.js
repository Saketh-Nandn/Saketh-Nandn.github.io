// Tiny event bus + shared state so modules stay independent.
const target = new EventTarget();

export const bus = {
  on(type, fn) { const h = (e) => fn(e.detail); target.addEventListener(type, h); return () => target.removeEventListener(type, h); },
  emit(type, detail) { target.dispatchEvent(new CustomEvent(type, { detail })); },
};

export const state = {
  voice: false,          // speak out loud?
  autoTour: true,        // auto-advance between sections
  introDone: false,
  modal: null,           // 'slides' | 'docs' | null
  chatOpen: false,
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  touch: matchMedia('(hover: none)').matches,
  mobile: () => innerWidth <= 760,
};

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
