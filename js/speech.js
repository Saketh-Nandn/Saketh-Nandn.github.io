// Speaker — Korosuke's voice + typing.
// His voice is pre-recorded (Kokoro "am_eric", kid version): one MP3 per phrase
// in assets/voice, named by voiceKey(). Lines are split into short phrases. An
// interruption cuts the current phrase at once, so he can start the new topic
// right away. A phrase with no recording is typed into
// the bubble silently (it never falls back to a different voice).
import { bus, state, esc } from './bus.js';
import { chunk, voiceKey } from './chunk.js';

export { chunk };

const VOICE_DIR = 'assets/voice/';
let recorded = new Set();
fetch(VOICE_DIR + 'index.json').then((r) => (r.ok ? r.json() : [])).then((keys) => (recorded = new Set(keys))).catch(() => {});

let ctx = null, analyser = null, levels = null;
const player = new Audio();
player.preload = 'auto';
let playerSource = null;

/** Web Audio graph for lip-sync: player → analyser → speakers. */
function graph() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.5;
  levels = new Uint8Array(analyser.fftSize);
  try { playerSource = ctx.createMediaElementSource(player); playerSource.connect(analyser); analyser.connect(ctx.destination); }
  catch { analyser = null; }
}
function level() {
  if (!analyser) return 0.6;
  analyser.getByteTimeDomainData(levels);
  let sum = 0; for (let i = 0; i < levels.length; i++) { const v = (levels[i] - 128) / 128; sum += v * v; }
  return Math.min(1, Math.sqrt(sum / levels.length) * 4.2);
}
export const hasRecording = (text) => recorded.has(voiceKey(text));

export class Speaker {
  constructor({ bubble, text, robot }) {
    this.bubble = bubble; this.textEl = text; this.robot = robot;
    this.job = null;
    this.speaking = false;
  }

  /** Unlock audio — must be called inside a click handler. */
  unlock() {
    graph();
    ctx?.resume?.();
    player.muted = true; player.src = VOICE_DIR + (recorded.values().next().value || 'none') + '.mp3';
    player.play().catch(() => {}).finally(() => { player.pause(); player.muted = false; });
  }

  get busy() { return !!this.job; }

  /**
   * Speak a line. Resolves to 'done' | 'interrupted' | 'stopped'.
   * opts.typeInto: element to type into instead of the speech bubble (chat).
   * opts.onChunk(text, index): cue hook (tour uses it to light things up).
   */
  async say(text, opts = {}) {
    if (this.job) { await this.interrupt(); }
    const job = this.job = { cancelled: null, chunks: chunk(text) };
    const target = opts.typeInto || this.textEl;
    const bubbleMode = !opts.typeInto;
    // with voice on he just talks; the bubble is for muted visitors or unrecorded lines
    const allVoiced = state.voice && job.chunks.every((c) => hasRecording(c.text));
    if (bubbleMode) this.#showBubble(!allVoiced);
    target.innerHTML = '';
    this.speaking = true; bus.emit('speech:start');
    let shown = '';
    for (let i = 0; i < job.chunks.length; i++) {
      if (job.cancelled) break;
      const c = job.chunks[i];
      opts.onChunk?.(c.text, i);
      const prefix = bubbleMode ? (i > 0 && !job.chunks[i - 1].end ? shown : '') : shown;
      await this.#speakChunk(c.text, target, prefix, job);
      shown = (prefix ? prefix + ' ' : '') + c.text;
      if (job.cancelled === 'hard') break;
      if (!job.cancelled && c.end && i < job.chunks.length - 1) await this.#pause(bubbleMode ? 220 : 120, job);
    }
    const result = job.cancelled === 'hard' ? 'stopped' : job.cancelled ? 'interrupted' : 'done';
    target.innerHTML = esc(shown || '');
    this.robot?.setTalking(false);
    if (this.job === job) { this.job = null; this.speaking = false; bus.emit('speech:end'); }
    job.resolveInterrupt?.();
    return result;
  }

  /** Stop the current line straight away (the visitor moved on), then resolve. */
  interrupt() {
    const job = this.job; if (!job) return Promise.resolve();
    job.cancelled = job.cancelled || 'graceful';
    const done = new Promise((r) => (job.resolveInterrupt = r));
    player.pause();
    job.skip?.();
    return done;
  }

  /** Immediate (user pressed the mic, or turned voice off). */
  stop() {
    const job = this.job; if (!job) return;
    job.cancelled = 'hard';
    player.pause();
    job.skip?.();
  }

  hideBubble() { this.#showBubble(false); }

  #showBubble(on) {
    if (on) { this.bubble.hidden = false; requestAnimationFrame(() => this.bubble.classList.remove('out')); bus.emit('bubble:show'); }
    else { this.bubble.classList.add('out'); }
  }

  #pause(ms, job) { return new Promise((r) => { const t = setTimeout(r, ms); job.skip = () => { clearTimeout(t); r(); }; }); }

  #speakChunk(text, target, prefix, job) {
    return new Promise((resolve) => {
      const key = voiceKey(text);
      const useVoice = state.voice && recorded.has(key);
      const chars = text.length;
      let typeMs = useVoice ? Math.max(600, chars * 60) : chars * 26;
      const t0 = performance.now();
      let typedAll = false, voiceDone = !useVoice, holdDone = useVoice, finished = false;
      this.robot?.setTalking(true);

      const render = (n) => { target.innerHTML = (prefix ? esc(prefix) + ' ' : '') + esc(text.slice(0, n)) + (n < chars ? '<span class="caret"></span>' : ''); bus.emit('bubble:resize'); };
      const finish = () => {
        if (finished) return; finished = true;
        cancelAnimationFrame(raf); clearTimeout(hold); clearTimeout(watchdog);
        this.robot?.setAudioLevel?.(null);
        render(chars); resolve();
      };
      const check = () => { if (typedAll && voiceDone && holdDone) finish(); };

      let raf = 0, lastLv = 0;
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / typeMs);
        render(Math.round(chars * k));
        if (useVoice && !voiceDone) {
          const lv = level();
          this.robot?.setAudioLevel?.(lv);
          if (lv > 0.28 && lastLv <= 0.28) { bus.emit('speech:word'); this.robot?.pulseWord(); }   // a syllable starts
          lastLv = lv;
        }
        if (!finished && (k < 1 || (useVoice && !voiceDone))) raf = requestAnimationFrame(step);
        if (k >= 1) { typedAll = true; check(); }
      };

      let hold = 0;
      if (!useVoice) {
        hold = setTimeout(() => { holdDone = true; this.robot?.setTalking(false); check(); }, typeMs + 450);
      } else {
        graph(); ctx?.resume?.();
        player.src = VOICE_DIR + key + '.mp3';
        player.onloadedmetadata = () => { if (isFinite(player.duration)) typeMs = player.duration * 1000 * 0.95; };
        player.onended = player.onerror = () => { voiceDone = true; typedAll = true; check(); };
        player.play().catch(() => { voiceDone = true; typedAll = true; check(); });
      }
      step();
      // safety net (a stalled download must not freeze the tour)
      const watchdog = setTimeout(() => { voiceDone = holdDone = typedAll = true; check(); }, Math.max(4000, chars * 140) + 4000);
      job.skip = () => { player.pause(); voiceDone = holdDone = typedAll = true; finish(); };
    });
  }
}
