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
  if (!v && pending) { clearTimeout(pending.timer); pending = null; }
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

// Ha egy késleltetett bemondás (pl. a jelzőhang után) még nem szólalt meg, amikor jön a következő,
// nem vész el: a kettő egy mondatba kerül, a helyes sorrendben.
let pending = null;

export function speak(text, delay = 0) {
  if (!enabled || !('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  let wait = Math.max(delay, 60);
  if (pending) {
    clearTimeout(pending.timer);
    text = `${pending.text} ${text}`;
    wait = Math.max(wait, pending.at - Date.now());
  }
  const go = () => {
    pending = null;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'hu-HU';
    if (huVoice) u.voice = huVoice;
    u.rate = 1.05;
    speechSynthesis.speak(u);
  };
  // Chrome-ban a cancel() utáni azonnali speak néha elnyelődik.
  pending = { text, at: Date.now() + wait, timer: setTimeout(go, wait) };
}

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

// Figyelmeztető hang (túldobás): két mély, recsegős sípolás.
// Saját jelzőhang (Panni felvétele): Sok, kiesés, Cricketben kiment szám.
let sampleData = null;
let sampleBuf = null;
try {
  fetch('sounds/jelzes.mp3').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { sampleData = b; decodeSample(); }).catch(() => {});
} catch { /* nincs fetch */ }
function decodeSample() {
  if (!ctx || !sampleData || sampleBuf || decodeSample.busy) return;
  decodeSample.busy = true;
  ctx.decodeAudioData(sampleData.slice(0), (b) => { sampleBuf = b; }, () => { decodeSample.busy = false; });
}

// Lejátssza a jelzőhangot; visszaadja, hány ms múlva szólhat a bemondás.
export function signal() {
  if (!enabled) return 0;
  if (navigator.vibrate) navigator.vibrate([120, 60, 200]);
  decodeSample();
  if (ctx && sampleBuf) {
    const src = ctx.createBufferSource();
    src.buffer = sampleBuf;
    src.connect(ctx.destination);
    src.start();
    return Math.round(sampleBuf.duration * 1000) + 150;
  }
  warning();
  return WARNING_MS;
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
