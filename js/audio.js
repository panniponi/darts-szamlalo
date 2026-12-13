// Hang: magyar szövegfelolvasás (böngésző beépített TTS) és rövid jelzőhangok.

let ctx = null;
let enabled = true;
let huVoice = null;
let wanted = '';
let onVoices = null;

// A telefonon lévő magyar hangok (iPhone-on pl. Mariska; a „továbbfejlesztett” változat jobb).
export function huVoices() {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith('hu'));
}

function pickVoice() {
  const list = huVoices();
  huVoice = list.find((v) => v.voiceURI === wanted) || list.find((v) => /enhanced|premium|továbbfejlesztett|prémium/i.test(v.name + v.voiceURI)) || list[0] || null;
}

export function setVoice(uri) { wanted = uri || ''; pickVoice(); }
export function currentVoice() { pickVoice(); return huVoice?.voiceURI || ''; }
export function onVoicesChanged(fn) { onVoices = fn; }

if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', () => { pickVoice(); onVoices?.(); });
}

export function setEnabled(v) {
  enabled = v;
  if (!v && seq) { clearTimeout(seq.timer); seq = null; }
  if (!v && 'speechSynthesis' in window) speechSynthesis.cancel();
}

export function hasHungarianVoice() {
  pickVoice();
  return !!huVoice;
}

// iOS-en a hang csak érintés után indul: az első érintéskor "felébresztjük".
export function unlock() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    decodeSample();
  } catch { /* nincs Web Audio */ }
  if ('speechSynthesis' in window && !unlock.done) {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
    unlock.done = true;
  }
}

// Bemondás-sor: szövegek és a nevetés (Panni felvétele) egymás után, pl. "Panni kiesett!" → hahaha → "Bence jön!".
// Sima bemondásnál az új bemondás félbeszakítja a régit (gyors dobásnál ne torlódjon).
// Ha a sorban nevetés van, az új bemondás nem szakítja félbe, hanem a sor végére kerül.
export const LAUGH = 'LAUGH';
let seq = null;

function utter(text, done) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'hu-HU';
  if (huVoice) u.voice = huVoice;
  u.rate = 1.05;
  let fired = false;
  const fin = () => { if (!fired) { fired = true; done(); } };
  u.onend = fin;
  u.onerror = fin;
  speechSynthesis.speak(u);
  // Ha a böngésző nem jelzi a végét, ennyi idő után biztosan továbblépünk
  setTimeout(fin, 1500 + text.length * 110);
}

function step(s) {
  if (seq !== s) return;
  const it = s.items.shift();
  if (it === undefined) { seq = null; return; }
  if (it === LAUGH) { s.timer = setTimeout(() => step(s), playLaugh()); return; }
  let text = it;
  while (typeof s.items[0] === 'string' && s.items[0] !== LAUGH) text += ` ${s.items.shift()}`;
  utter(text, () => { if (seq === s) s.timer = setTimeout(() => step(s), 40); });
}

export function speakSeq(items, delay = 0) {
  items = items.filter(Boolean);
  if (!enabled || !('speechSynthesis' in window) || !items.length) return;
  if (seq && seq.protect) { seq.items.push(...items); return; }
  let wait = Math.max(delay, 60);
  if (seq) {
    clearTimeout(seq.timer);
    // Ami még el sem kezdődött (pl. a fanfár alatt várakozik), nem vész el
    if (!seq.started) { items = [...seq.items, ...items]; wait = Math.max(wait, seq.at - Date.now()); }
  }
  speechSynthesis.cancel();
  const s = { items, protect: items.includes(LAUGH), started: false, at: Date.now() + wait };
  seq = s;
  // Chrome-ban a cancel() utáni azonnali speak néha elnyelődik.
  s.timer = setTimeout(() => { s.started = true; step(s); }, wait);
}

export function speak(text, delay = 0) { speakSeq([text], delay); }

function tone(freq, start, dur, type = 'sine', vol = 0.25) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = ctx.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Nevetés (Panni felvétele): Sok, kiesés, Cricketben kiment szám után szól.
let sampleData = null;
let sampleBuf = null;
try {
  fetch('sounds/nevetes.mp3').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { sampleData = b; decodeSample(); }).catch(() => {});
} catch { /* nincs fetch */ }
function decodeSample() {
  if (!ctx || !sampleData || sampleBuf || decodeSample.busy) return;
  decodeSample.busy = true;
  ctx.decodeAudioData(sampleData.slice(0), (b) => { sampleBuf = b; }, () => { decodeSample.busy = false; });
}

// Lejátssza a nevetést (ha még nem töltődött be, kihagyja – pittyenés nincs); visszaadja a hosszát ms-ben.
function playLaugh() {
  decodeSample();
  if (!enabled) return 0;
  if (navigator.vibrate) navigator.vibrate([120, 60, 200]);
  if (!ctx || !sampleBuf) return 0;
  if (ctx.state === 'suspended') ctx.resume();
  const src = ctx.createBufferSource();
  src.buffer = sampleBuf;
  src.connect(ctx.destination);
  src.start();
  return Math.round(sampleBuf.duration * 1000) + 100;
}

export function warning() {
  if (!enabled) return;
  tone(220, 0, 0.18, 'square', 0.2);
  tone(165, 0.22, 0.3, 'square', 0.2);
  if (navigator.vibrate) navigator.vibrate([120, 60, 200]);
}

export function click() {
  if (!enabled) return;
  tone(880, 0, 0.05, 'sine', 0.08);
}

export function fanfare() {
  if (!enabled) return;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.25, 'triangle', 0.22));
}

// A figyelmeztető hang ennyi idő alatt szól le, utána jöhet a beszéd.
export const WARNING_MS = 600;
export const FANFARE_MS = 750;
