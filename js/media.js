// Tadá · sound (pack A, paper & marimba), haptics (map A) and pronunciation.
// Haptics sit in this one module so a native wrapper can swap in real haptics later.
import { S, VARIANTS, L } from './store.js';

/* ---------- UI sounds ---------- */
let ac = null;
const AC = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
export function unlockAudio() { AC(); }
function tone(f, at, dur, type, g, f2) {
  const a = AC(); if (!a) return;
  const t = a.currentTime + at, o = a.createOscillator(), v = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .005); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
function noise(at, dur, freq, g, type) {
  const a = AC(); if (!a) return;
  const t = a.currentTime + at, n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
  s.buffer = b; f.type = type || 'bandpass'; f.frequency.value = freq; v.gain.value = g;
  s.connect(f).connect(v).connect(a.destination); s.start(t);
}
const NT = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
let streak = 0;
const CUES = {
  flip: () => { noise(0, .05, 1700, .5); tone(196, 0, .08, 'triangle', .12); },
  tick: () => tone(1900, 0, .03, 'sine', .06),
  r: () => { const n = NT[Math.min(streak, 8)]; tone(n, 0, .32, 'sine', .32); tone(n * 4, 0, .07, 'sine', .05); },
  u: () => tone(NT[Math.min(streak, 8)] * .75, 0, .22, 'sine', .16),
  l: () => {}, // no sound on a miss, on purpose
  strong: () => { tone(NT[4], 0, .25, 'sine', .28); tone(NT[7], .09, .35, 'sine', .28); },
  end: () => { tone(392, 0, .2, 'triangle', .25); tone(523.25, .14, .2, 'triangle', .25); tone(783.99, .28, .6, 'triangle', .3); tone(1567.98, .42, .4, 'sine', .08); tone(2093, .5, .4, 'sine', .06); },
  tap: () => tone(700, 0, .06, 'sine', .05),
};

/* ---------- haptics (Android browsers only; iPhone web can't vibrate) ---------- */
export const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const CAN_VIBRATE = !IS_IOS && typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
const HAPTIC = { flip: 8, tick: 4, r: 14, u: 7, l: 0, strong: [10, 60, 18], end: [20, 90, 20, 90, 45] };
function haptic(k) {
  if (!CAN_VIBRATE || !S.settings.vibration) return;
  const p = HAPTIC[k]; if (!p) return;
  try { navigator.vibrate(p); } catch (e) { /* ignore */ }
}

export function fx(k) {
  if (k === 'r') streak += 1; else if (k === 'l' || k === 'u') streak = 0;
  haptic(k);
  if (S.settings.sound && CUES[k]) CUES[k]();
}
export function resetStreak() { streak = 0; }

/* ---------- pronunciation: human clip > phone voice > built-in synthetic clip ---------- */
let VOICES = [];
const loadVoices = () => { try { VOICES = speechSynthesis.getVoices() || []; } catch (e) { VOICES = []; } };
loadVoices();
try { speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) { /* no speech */ }
export function pickVoice() {
  const tags = VARIANTS[L().variant].tags, norm = v => (v.lang || '').replace('_', '-').toLowerCase();
  const good = /premium|enhanced|natural|neural|google/i;
  for (const t of tags) {
    const c = VOICES.filter(v => t.length === 2 ? norm(v).startsWith(t) : norm(v) === t.toLowerCase());
    if (c.length) return c.sort((a, b) => (good.test(b.name) ? 1 : 0) - (good.test(a.name) ? 1 : 0))[0];
  }
  return null;
}
const slug = w => w.toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ñ/g, 'ny')
  .normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function clipFor(w) {
  const dir = VARIANTS[L().variant].dir, a = w.au && w.au[dir];
  if (a && a.ll) return { src: `audio/ll/${dir}/${slug(w.w)}.mp3`, credit: a.ll };
  return null;
}
function ttsClip(w) { const dir = VARIANTS[L().variant].dir, a = w.au && w.au[dir]; return a && a.tts ? `audio/tts/${dir}/${slug(w.w)}.mp3` : null; }
export function canSay(w, kind) { return kind === 'w' ? !!(clipFor(w) || pickVoice() || ttsClip(w)) : !!pickVoice(); }

let clip = null;
export function stopSpeech() {
  try { if (clip) { clip.onended = null; clip.pause(); } speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  document.querySelectorAll('.playing').forEach(n => n.classList.remove('playing'));
}
export function say(w, kind, el) {
  stopSpeech();
  const done = () => el && el.classList.remove('playing');
  if (el) el.classList.add('playing');
  const playSrc = src => { clip = new Audio(src); clip.onended = done; clip.onerror = done; const p = clip.play(); if (p && p.catch) p.catch(done); };
  const c = kind === 'w' && clipFor(w);
  if (c) return playSrc(c.src);
  const v = pickVoice();
  if (v) {
    try {
      const text = kind === 'w' ? (w.a ? w.a + ' ' : '') + w.w : w.s;
      const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = .92; u.onend = done; u.onerror = done;
      speechSynthesis.speak(u); return;
    } catch (e) { /* fall through */ }
  }
  const t = kind === 'w' && ttsClip(w);
  if (t) return playSrc(t);
  done();
}
