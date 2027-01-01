// Chat with Korosuke: messenger-style panel, speech-to-text (Web Speech API),
// replies typed in the panel AND spoken. answerQuestion() is the only "brain":
// swap it for a call to a real agent later.
import { bus, state, $, $$, sleep, esc } from './bus.js';
import { K, D } from './korosuke.js';

const C = D.korosuke.chat;
const gsap = window.gsap;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

/* ============================================================
   THE BRAIN — scripted résumé answers.
   Replace this function with a fetch() to your future agent;
   it must return { answer: string, action?: string }.
   ============================================================ */
export async function answerQuestion(text) {
  const q = ' ' + text.toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ') + ' ';
  let best = null, bestScore = 0;
  for (const item of C.qa) {
    let score = 0;
    for (const k of item.keys) {
      const key = k.toLowerCase();
      if (key.includes(' ') ? q.includes(' ' + key + ' ') || q.includes(key) : q.includes(' ' + key + ' ') || q.includes(' ' + key + 's ')) score += key.length > 3 ? 2 : 1;
    }
    if (score > bestScore) { best = item; bestScore = score; }
  }
  return bestScore > 0 ? { answer: best.answer, action: best.action } : { answer: C.fallback };
}

let rec = null, listening = false, micAsked = false, greeted = false;
// hands-free: after one tap on the mic, Korosuke listens again by himself after
// every answer (once his own voice has finished), until ~8 s of silence, a tap,
// typing, or closing the chat.
let handsFree = false, silenceT = 0;
const SILENCE_MS = 8000;
const log = () => $('#chat-log');

export function initChat() {
  const panel = $('#chat');
  $('#chat-privacy').textContent = SR ? C.privacy : '';
  $('#chat-chips').innerHTML = C.suggestions.map((s) => `<button>${esc(s)}</button>`).join('');
  $('#chat-chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { endHandsFree(); send(b.textContent); } });
  $('#chat-form').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#chat-text').value.trim(); if (v) { $('#chat-text').value = ''; endHandsFree(); send(v); } });
  $('#chat-text').addEventListener('input', () => { if (handsFree) endHandsFree(); });
  $('#chat-close').addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden && !state.modal) close(); });
  bus.on('chat:open', open);
  const mic = $('#mic');
  if (!SR) { mic.disabled = true; mic.title = C.noSpeech; }
  mic.addEventListener('click', toggleMic);
}

function open() {
  const panel = $('#chat'); if (!panel.hidden) return $('#chat-text').focus();
  state.chatOpen = true; bus.emit('chat:opened');
  K.interrupt(); K.hideBubble();
  panel.hidden = false;
  const r = K.el.getBoundingClientRect();
  if (!state.mobile()) panel.style.left = Math.max(16, r.left - panel.offsetWidth - 4) + 'px';
  // it grows out of the corner next to Korosuke (bottom right), not from its own centre
  gsap.fromTo(panel, { opacity: 0, scale: 0.85, x: 30, transformOrigin: '100% 100%' }, { opacity: 1, scale: 1, x: 0, duration: 0.45, ease: 'back.out(1.6)' });
  K.robot.lookForward?.(); K.robot.nod?.(1);
  (async () => {
    if (!greeted) { greeted = true; await bot(C.greeting); }
    if (SR && !micAsked) { micAsked = true; askMic(); }
  })();
  setTimeout(() => $('#chat-text').focus({ preventScroll: true }), 300);
}

function close() {
  const panel = $('#chat');
  endHandsFree(); K.stop();
  gsap.to(panel, { opacity: 0, scale: 0.9, x: 16, transformOrigin: '100% 100%', duration: 0.22, ease: 'power2.out', onComplete: () => { panel.hidden = true; } });   // back into his corner
  state.chatOpen = false; K.robot.followPointer?.();
  bus.emit('chat:closed');
  $('#korosuke-hit').focus({ preventScroll: true });
}

/* ---------- messages ---------- */
function user(text, { interim = false, el = null } = {}) {
  const m = el || document.createElement('div');
  m.className = 'msg user' + (interim ? ' interim' : ''); m.textContent = text;
  if (!el) log().appendChild(m);
  log().scrollTop = log().scrollHeight;
  return m;
}
async function bot(text, { speak = true } = {}) {
  const typing = document.createElement('div'); typing.className = 'msg bot typing'; typing.innerHTML = '<i></i><i></i><i></i>';
  log().appendChild(typing); log().scrollTop = log().scrollHeight;
  $('#chat-status').textContent = 'TYPING…';
  await sleep(500 + Math.min(700, text.length * 6));
  typing.className = 'msg bot'; typing.innerHTML = '';
  $('#chat-status').textContent = 'ONLINE';
  const ro = new ResizeObserver(() => (log().scrollTop = log().scrollHeight)); ro.observe(typing);
  if (speak) { K.robot.tilt?.(false); const r = await K.say(text, { typeInto: typing }); if (r !== 'done') typing.textContent = text; }
  else typing.textContent = text;
  ro.disconnect();
  log().scrollTop = log().scrollHeight;
}

async function send(text) {
  user(text);
  K.stop();
  const { answer, action } = await answerQuestion(text);
  await bot(answer);
  if (action === 'open-resume') bus.emit('docs:open', 'resume');
  if (action === 'open-achievements') bus.emit('slides:open', { set: 'achievements' });
  if (action === 'goto-contact') { $('#contact').scrollIntoView({ behavior: 'smooth' }); }
  if (action === 'easter-egg') K.robot.celebrate?.();
}

/* ---------- microphone ---------- */
async function askMic() {
  await bot(C.micPrimer, { speak: false });
  if (!navigator.mediaDevices?.getUserMedia) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    $('#mic').classList.add('ready');
    bot(C.micReady, { speak: false });
  } catch {
    $('#mic').disabled = true;
    bot(C.micDenied, { speak: false });
  }
}
function toggleMic() {
  if (listening || handsFree) return endHandsFree();
  handsFree = true; startMic();
}
function endHandsFree() { handsFree = false; clearTimeout(silenceT); stopMic(); }
function startMic() {
  if (!SR || $('#chat').hidden) return;
  K.stop();                                // don't let Korosuke hear himself
  rec = new SR();
  rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
  let bubble = null, finalText = '', heard = false;
  rec.onstart = () => {
    listening = true; $('#mic').classList.add('listening'); $('#chat-status').textContent = 'LISTENING…';
    K.robot.tilt?.(true); K.robot.setFace?.('listen');
    clearTimeout(silenceT);
    silenceT = setTimeout(() => { if (listening && !heard) { try { rec.abort(); } catch { /* gone */ } } }, SILENCE_MS);
  };
  rec.onresult = (e) => {
    heard = true; clearTimeout(silenceT);
    let interim = ''; finalText = '';
    for (const r of e.results) (r.isFinal ? (finalText += r[0].transcript) : (interim += r[0].transcript));
    bubble = user((finalText + ' ' + interim).trim() || '…', { interim: !finalText, el: bubble });
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { bot(C.micDenied, { speak: false }); $('#mic').disabled = true; }
    else if (e.error === 'no-speech' && !handsFree) bot('I didn’t catch that. Tap the mic and try again?', { speak: false });
  };
  rec.onend = async () => {
    listening = false; clearTimeout(silenceT);
    $('#mic').classList.remove('listening'); $('#chat-status').textContent = 'ONLINE'; K.robot.tilt?.(false); K.robot.setFace?.('normal');
    const text = finalText.trim();
    if (bubble) { if (text) bubble.classList.remove('interim'); else bubble.remove(); }
    if (!text && handsFree) {                // a long quiet: stop listening, gently
      handsFree = false;
      if (!$('#chat').hidden) await bot(C.listenBye);
      return;
    }
    if (text) {
      K.stop();
      const { answer, action } = await answerQuestion(text);
      await bot(answer);
      if (action === 'open-resume') bus.emit('docs:open', 'resume');
      if (action === 'open-achievements') bus.emit('slides:open', { set: 'achievements' });
      if (action === 'goto-contact') $('#contact').scrollIntoView({ behavior: 'smooth' });
      if (action === 'easter-egg') K.robot.celebrate?.();
      // bot() returns once his voice has finished: now listen for the next question
      if (handsFree && !$('#chat').hidden && !state.modal) { await sleep(350); if (handsFree && !listening) startMic(); }
      else handsFree = false;
    }
  };
  try { rec.start(); } catch { /* already started */ }
}
function stopMic() { if (rec && listening) rec.stop(); }
