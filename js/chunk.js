// Phrase splitting + recorded-voice file names.
// Shared by the site (speech.js) and the voice recording script
// (tools/voice/collect-lines.mjs), so both always agree on which phrase is
// which file. No browser APIs in here: it also runs in Node.

/** Split a line into short phrases (sentences; long ones at commas). */
export function chunk(text) {
  const sentences = text.match(/[^.!?…]+[.!?…]+["”’)]*|[^.!?…]+$/g) || [text];
  const out = [];
  for (let s of sentences) {
    s = s.trim(); if (!s) continue;
    const words = s.split(/\s+/).length;
    if (words > 14 && s.includes(',')) {
      let buf = '';
      for (const part of s.split(/(?<=,)\s+/)) {
        if (buf && (buf + ' ' + part).split(/\s+/).length > 12) { out.push({ text: buf, end: false }); buf = part; }
        else buf = buf ? buf + ' ' + part : part;
      }
      if (buf) out.push({ text: buf, end: true });
    } else out.push({ text: s, end: true });
  }
  return out;
}

/** What actually gets spoken: emoji and *stage directions* stay silent. */
export function spoken(text) {
  return text
    .replace(/\*burp\*/gi, 'burp')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Stable file name for a phrase (FNV-1a hash of the spoken text). */
export function voiceKey(text) {
  const t = spoken(text).toLowerCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
