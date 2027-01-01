// Contact fun: Korosuke watches you type, covers his eyes for your email,
// folds your message into a paper plane and launches it. Copy-email beam.
import { bus, state, $, sleep, esc } from './bus.js';
import { K, D } from './korosuke.js';

const gsap = window.gsap;
const T = D.korosuke.contact;

export function initContact() {
  const form = $('#contact-form');
  let nodded = false, peekT = 0, saidShy = false;

  form.addEventListener('focusin', (e) => {
    const f = e.target; if (!f.matches('input,textarea')) return;
    const r = f.getBoundingClientRect(); K.robot.lookAtPoint?.(r.left + r.width / 2, r.top);
    // he covers his eyes while the visitor types… then peeks once
    K.robot.coverEyes?.(true); clearTimeout(peekT);
    if (!saidShy) { saidShy = true; say(D.korosuke.funny.eyes); }
    peekT = setTimeout(() => { K.robot.coverEyes?.(false); setTimeout(() => { if (form.contains(document.activeElement)) K.robot.coverEyes?.(true); }, 600); }, 2600);
  });
  form.addEventListener('focusout', () => { clearTimeout(peekT); setTimeout(() => { if (!form.contains(document.activeElement)) { K.robot.coverEyes?.(false); K.robot.followPointer?.(); } }, 50); });
  form.addEventListener('input', (e) => {
    const f = e.target;
    if (f.name !== 'message') { const r = f.getBoundingClientRect(); K.robot.lookAtPoint?.(r.left + Math.min(r.width, f.value.length * 8), r.top + 10); }
    if (f.name === 'message' && f.value.length > 140 && !nodded) { nodded = true; K.robot.nod?.(2); say(T.longMessage); }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.message?.trim() || !data.name?.trim()) {
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      K.robot.shakeHead?.(2); say(T.empty);
      (data.name?.trim() ? form.message : form.name).focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email?.trim() || '')) {
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      K.robot.shakeHead?.(2); say(T.badEmail);
      form.email.focus();
      return;
    }
    if (data.botcheck) return;                                   // hidden field: only bots fill it in
    const btn = $('button[type=submit]', form), note = $('.form-note', form);
    btn.disabled = true; btn.firstChild.textContent = 'Sending… ';
    // the paper plane flies while the message is on its way
    const [ok] = await Promise.all([deliver(data), launchPlane(form)]);
    btn.disabled = false; btn.firstChild.textContent = 'Send ';
    if (ok) {
      note.innerHTML = `Sent! Saketh will reply to <b>${esc(data.email.trim())}</b>.`;
      note.classList.add('ok'); note.classList.remove('err');
      form.reset();
      bus.emit('contact:sent');
    } else {
      const mail = `mailto:${D.profile.email}?subject=${encodeURIComponent('Hello from ' + data.name)}&body=${encodeURIComponent(data.message)}`;
      note.innerHTML = `Hmm, that didn’t go through. Try again, or <a href="${mail}">email him directly</a>.`;
      note.classList.add('err'); note.classList.remove('ok');
      K.robot.shakeHead?.(1); say(T.failed);
    }
  });

  // copy email or phone + beam (works the same on every device; mail app / dialler only if copying is blocked)
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy-email], [data-copy-phone]'); if (!b) return;
    const phone = 'copyPhone' in b.dataset, P = D.profile;
    try { await navigator.clipboard.writeText(phone ? P.phone : P.email); } catch { location.href = phone ? P.phoneHref : `mailto:${P.email}`; return; }
    beam(b); say(T.copied); K.robot.point?.(-1); setTimeout(() => K.robot.relaxArms?.(), 900);
  });
}

/** Send the message straight to Saketh's inbox (Web3Forms: no server needed, the key is public by design). */
async function deliver(data) {
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: D.profile.formKey,
        subject: `New portfolio message from ${data.name.trim()}`,
        from_name: 'Korosuke · Portfolio',
        name: data.name.trim(),
        email: data.email.trim(),
        replyto: data.email.trim(),
        message: data.message.trim(),
      }),
    });
    const out = await res.json().catch(() => ({}));
    return res.ok && out.success !== false;
  } catch { return false; }
}

function say(text) { if (state.introDone && !state.chatOpen) bus.emit('tour:aside', text); }

async function launchPlane(form) {
  const r = form.getBoundingClientRect(), k = K.el.getBoundingClientRect();
  const plane = document.createElement('div'); plane.className = 'plane';
  plane.innerHTML = `<svg viewBox="0 0 64 64"><path d="M4 30 60 6 44 58 30 38Z" fill="#E6FBFF" stroke="#22D3EE" stroke-width="2" stroke-linejoin="round"/><path d="M30 38 60 6 22 34Z" fill="#A5F3FC"/></svg>`;
  document.body.appendChild(plane);
  if (state.reducedMotion) { plane.remove(); return; }
  // fold the card
  await gsap.to(form, { scaleY: 0.05, scaleX: 0.3, opacity: 0, duration: 0.3, ease: 'power3.out' }).then();   // reacts the instant Send is pressed
  const cx = r.left + r.width / 2 - 27, cy = r.top + r.height / 2 - 27;
  gsap.set(plane, { x: cx, y: cy, rotation: 0, scale: 0.4 });
  // to Korosuke's hand
  await gsap.to(plane, { x: k.left + k.width * 0.2, y: k.top + k.height * 0.35, scale: 1, rotation: 20, duration: 0.7, ease: 'power2.inOut' }).then();
  K.robot.jump?.(0.4);
  K.robot.wave?.(1);
  // launch off screen with a little trail
  const tl = gsap.timeline();
  tl.to(plane, { x: innerWidth * 0.55, y: -60, rotation: -30, duration: 1.1, ease: 'power2.in', onUpdate: () => trail(plane) });
  await tl.then();
  plane.remove();
  gsap.to(form, { scaleY: 1, scaleX: 1, opacity: 1, duration: 0.5, delay: 0.4, ease: 'back.out(1.6)' });
}
function trail(plane) {
  const r = plane.getBoundingClientRect(), d = document.createElement('div');
  Object.assign(d.style, { position: 'fixed', left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px', width: '6px', height: '6px', borderRadius: '50%', background: '#FBBF24', boxShadow: '0 0 10px #FBBF24', zIndex: 1499, pointerEvents: 'none' });
  document.body.appendChild(d);
  gsap.to(d, { opacity: 0, scale: 0.2, duration: 0.6, onComplete: () => d.remove() });
}
function beam(target) {
  const a = K.el.getBoundingClientRect(), b = target.getBoundingClientRect();
  const x1 = a.left + a.width * 0.42, y1 = a.top + a.height * 0.28, x2 = b.left + 30, y2 = b.top + b.height / 2;
  const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const l = document.createElement('div');
  Object.assign(l.style, { position: 'fixed', left: x1 + 'px', top: y1 + 'px', width: len + 'px', height: '3px', transformOrigin: '0 50%', transform: `rotate(${ang}deg) scaleX(0)`, background: 'linear-gradient(90deg, #22D3EE, rgba(34,211,238,.2))', boxShadow: '0 0 14px #22D3EE', zIndex: 1105, borderRadius: '3px', pointerEvents: 'none' });
  document.body.appendChild(l);
  gsap.timeline().to(l, { transform: `rotate(${ang}deg) scaleX(1)`, duration: 0.25, ease: 'power2.out' }).to(l, { opacity: 0, duration: 0.4, delay: 0.25, onComplete: () => l.remove() });
  gsap.fromTo(target, { boxShadow: '0 0 0 0 rgba(34,211,238,.8)' }, { boxShadow: '0 0 0 14px rgba(34,211,238,0)', duration: 0.7, delay: 0.2 });
}
