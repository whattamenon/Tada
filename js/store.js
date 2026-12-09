// Tadá · state, persistence and scheduling. Everything lives on this device (localStorage).
import es from '../data/es.js';
import de from '../data/de.js';
import it from '../data/it.js';

export const DATA = { es, de, it };
export const LANGS = {
  es: { name: 'Spanish', variants: ['es-ES', 'es-419'], pattern: 'tilde' },
  de: { name: 'German', variants: ['de'], pattern: 'umlaut' },
  it: { name: 'Italian', variants: ['it'], pattern: 'grave' },
};
export const VARIANTS = {
  'es-ES': { lang: 'es', name: 'Spain', full: 'Spanish (Spain)', sub: 'Spain’s accent and words', flag: 'es', code: 'ES', dir: 'es', tags: ['es-ES', 'es'] },
  'es-419': { lang: 'es', name: 'Latin America', full: 'Spanish (Latin America)', sub: 'Latin American accent and words', flag: 'mx', code: 'ES', dir: 'es-419', tags: ['es-MX', 'es-US', 'es-419', 'es-CO', 'es-AR', 'es'] },
  de: { lang: 'de', name: 'Germany', full: 'German', sub: 'Germany', flag: 'de', code: 'DE', dir: 'de', tags: ['de-DE', 'de'] },
  it: { lang: 'it', name: 'Italy', full: 'Italian', sub: 'Italy', flag: 'it', code: 'IT', dir: 'it', tags: ['it-IT', 'it'] },
};

const KEY = 'tada-v1';
const ROUND = 20;
const DRILL = 10;
const MILESTONES = [10, 25, 50, 100, 250];

const fresh = () => ({
  v: 1, onboarded: false, active: null, langs: {},
  settings: { newPerDay: 15, sound: true, vibration: true },
  hintsLeft: 3, rounds: 0, placementDone: false, flags: [],
});

export let S = load();
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.v === 1) return { ...fresh(), ...raw, settings: { ...fresh().settings, ...raw.settings } };
  } catch (e) { /* fall through */ }
  return fresh();
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
export function resetAll() { S = fresh(); try { localStorage.removeItem(KEY); } catch (e) { /* blocked */ } }
export function replaceAll(next) { S = { ...fresh(), ...next, settings: { ...fresh().settings, ...next.settings } }; save(); }

// Local calendar day number, so "two different days" follows the person's own midnight.
export function today(d = new Date()) { return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }

export function addLanguage(lang, variant) {
  if (!S.langs[lang]) S.langs[lang] = { variant, next: 'first100', words: {}, newDay: 0, newCount: 0, rounds: 0, strongShown: 0 };
  else S.langs[lang].variant = variant;
  S.active = lang; save();
}
export const L = () => S.langs[S.active];
export const variant = () => VARIANTS[L().variant];
export function list(lang = S.active) { const d = DATA[lang]; return d.lists.find(l => l.id === S.langs[lang].next) || d.lists[0]; }
// Packs unlock one by one: the next opens once every word in the current pack has been met.
export function unlockedLists(lang = S.active) { const d = DATA[lang].lists, i = d.indexOf(list(lang)); return d.slice(0, i + 1); }
export function unlockedWords(lang = S.active) { return unlockedLists(lang).flatMap(l => l.words); }
export function nextPack(lang = S.active) { const d = DATA[lang].lists; return d[d.indexOf(list(lang)) + 1] || null; }
export function checkUnlock(lang = S.active) {
  const cur = list(lang), nx = nextPack(lang);
  if (!nx || cur.words.some(w => !S.langs[lang].words[w.id])) return null;
  S.langs[lang].next = nx.id; save(); return { from: cur, to: nx };
}
export function allWords(lang = S.active) { return DATA[lang].lists.flatMap(l => l.words); }
export function wordById(id, lang = S.active) { return allWords(lang).find(w => w.id === id); }
// Variant overrides (Latin America may use another word or sentence).
export function view(w) {
  const v = L().variant === 'es-419' && w.v419 ? w.v419 : null;
  return { ...w, w: (v && v.w) || w.w, s: (v && v.s) || w.s };
}
export function ws(id) { return L().words[id]; }
export function status(id) {
  const s = ws(id); if (!s) return 'new';
  if (s.strong) return 'strong';
  return s.r && s.r.n > 0 ? 'recognised' : 'learning';
}

function newLeftToday() {
  const l = L(), t = today();
  if (l.newDay !== t) { l.newDay = t; l.newCount = 0; }
  return Math.max(0, S.settings.newPerDay - l.newCount);
}
function dueCards() {
  const t = today(), out = [];
  for (const [id, s] of Object.entries(L().words)) {
    if (s.hidden || !wordById(id)) continue;
    for (const dir of ['r', 'c']) if (s[dir] && s[dir].due <= t) out.push({ id, dir, due: s[dir].due });
  }
  return out.sort((a, b) => a.due - b.due || (a.dir === 'c' ? -1 : 1));
}
function nextNew(n) {
  const out = [];
  for (const w of list().words) { if (out.length >= n) break; if (!L().words[w.id]) out.push(w.id); }
  return out;
}
function shakiest(n, exclude) {
  const t = today(), cand = [];
  for (const [id, s] of Object.entries(L().words)) {
    if (s.hidden || !wordById(id)) continue;
    for (const dir of ['r', 'c']) if (s[dir] && !exclude.has(id + dir)) cand.push({ id, dir, k: s[dir].ivl * 10 + (s[dir].due - t) + Math.random() });
  }
  return cand.sort((a, b) => a.k - b.k).slice(0, n).map(({ id, dir }) => ({ id, dir }));
}

// A word to peek at on Play when the next round has no new word: the best-known seen word outside the round.
export function knownPick(exclude) {
  let best = null;
  for (const [id, s] of Object.entries(L().words)) {
    if (s.hidden || !wordById(id) || exclude.has(id)) continue;
    const k = (s.c ? s.c.ivl : 0) + (s.r ? s.r.ivl : 0);
    if (!best || k > best.k) best = { id, k };
  }
  return best && best.id;
}
export const upcomingNew = exclude => list().words.find(w => !L().words[w.id] && !exclude.has(w.id))?.id;
// When there is something to do again: the next day any card falls due, and how many fall due that day.
export function nextDue() {
  let day = Infinity, n = 0;
  for (const s of Object.values(L().words)) {
    if (s.hidden) continue;
    for (const d of ['r', 'c']) if (s[d]) { if (s[d].due < day) { day = s[d].due; n = 0; } if (s[d].due === day) n++; }
  }
  return day === Infinity ? null : { day, n };
}
export const newLeft = () => list().words.filter(w => !L().words[w.id]).length;
export function playState() {
  const due = dueCards().length, left = newLeftToday(), avail = nextNew(left).length;
  const paused = S.settings.newPerDay === 0;
  return { due, fresh: Math.min(avail, left), paused, caughtUp: due === 0 && Math.min(avail, left) === 0, seen: Object.keys(L().words).length };
}

// Builds one round: overdue first, then new words (recognise now, recall a few cards later), then the shakiest.
export function buildRound(kind = 'round') {
  const size = kind === 'drill' ? DRILL : ROUND;
  const q = [];
  const taken = new Set();
  if (kind !== 'drill') {
    const due = dueCards().slice(0, size);
    const newCap = Math.min(newLeftToday(), due.length < 10 ? 10 : 5, Math.floor((size - due.length) / 2));
    const fresh = nextNew(newCap);
    const reviews = due.map(c => ({ id: c.id, dir: c.dir }));
    reviews.forEach(c => taken.add(c.id + c.dir));
    // New words: recognise now, recall two cards later (r1 r2 r3 c1 r4 c2 ...). Reviews woven in between.
    const newSeq = [];
    fresh.forEach((id, i) => { newSeq.push({ id, dir: 'r', isNew: true }); if (i >= 2) newSeq.push(strip({ id: fresh[i - 2], dir: 'c' })); });
    fresh.slice(-2).forEach(id => newSeq.push(strip({ id, dir: 'c' })));
    if (fresh.length < 2) newSeq.length = 0, fresh.forEach(id => newSeq.push({ id, dir: 'r', isNew: true }, strip({ id, dir: 'c' })));
    let ni = 0, ri = 0;
    while (ni < newSeq.length || ri < reviews.length) {
      if (ri < reviews.length) q.push(reviews[ri++]);
      for (let k = 0; k < 2 && ni < newSeq.length; k++) q.push(newSeq[ni++]);
    }
    fresh.forEach(id => { taken.add(id + 'r'); taken.add(id + 'c'); });
  }
  if (q.length < size) q.push(...shakiest(size - q.length, taken));
  return q.slice(0, size);
}
const strip = ({ id, dir }) => ({ id, dir, fresh: true });

const LAST = 5;
function grade(card, v, first) {
  const g = card || { n: 0, ivl: 0, due: today() };
  if (v === 'r') { g.n += 1; g.ivl = g.n === 1 ? 1 : Math.min(180, Math.round(Math.max(1, g.ivl) * 2.5)); }
  else if (v === 'u') { g.ivl = Math.max(1, Math.round(g.ivl * 1.2)); }
  else { g.n = 0; g.ivl = 0; }
  g.due = today() + Math.max(1, g.ivl);
  if (first && v === 'l') g.due = today() + 1;
  return g;
}

// Records one answer. Returns true when this answer made the word strong.
export function answer(c, v) {
  const l = L(), t = today();
  let s = l.words[c.id];
  if (!s) {
    s = l.words[c.id] = { seen: t, hist: [], rc: [] };
    const nt = newLeftToday(); if (nt > 0) l.newCount += 1;
  }
  s.hist = [...(s.hist || []), v].slice(-LAST);
  s[c.dir] = grade(s[c.dir], v, c.isNew);
  if (c.dir === 'r' && !s.c && v !== 'l') s.c = { n: 0, ivl: 0, due: t + 1 };
  let turned = false;
  if (c.dir === 'c' && v === 'r') {
    if (!s.rc.includes(t)) s.rc = [...s.rc, t].slice(-4);
    if (!s.strong && s.rc.length >= 2) { s.strong = t; turned = true; }
  }
  if (c.dir === 'c' && v === 'l' && s.strong) { s.strong = 0; s.rc = []; }
  save();
  return turned;
}
export function finishRound(n) {
  if (n > 0) {
    S.rounds += 1; L().rounds += 1; const t = today();
    S.days = [...new Set([...(S.days || []), t])].filter(d => d > t - 60);
    const dc = S.dayCards || {}; dc[t] = (dc[t] || 0) + n;
    S.dayCards = Object.fromEntries(Object.entries(dc).filter(([d]) => +d > t - 60));
    save();
  }
}
// This week (Monday first): which days had a round and how many cards. Never counts a streak or shows a missed day as lost.
// cards is null for days played before 0.7.0, when counts were not kept.
export function weekDays() {
  const t = today(), mon = t - (new Date().getDay() + 6) % 7, played = new Set(S.days || []), dc = S.dayCards || {};
  for (const l of Object.values(S.langs)) for (const w of Object.values(l.words)) if (w.seen) played.add(w.seen);
  return Array.from({ length: 7 }, (_, i) => { const d = mon + i; return { day: d, played: played.has(d), cards: dc[d] || null, today: d === t, future: d > t }; });
}
export function strongCount(lang = S.active) { return Object.values(S.langs[lang].words).filter(s => s.strong && !s.hidden).length; }
export function recognisedCount(lang = S.active) { return Object.values(S.langs[lang].words).filter(s => !s.strong && !s.hidden && s.r && s.r.n > 0).length; }
export function milestoneHit() {
  const n = strongCount(), l = L(); const m = MILESTONES.filter(x => x <= n && x > (l.strongShown || 0)).pop();
  if (m) { l.strongShown = m; save(); } return m || 0;
}

// "Know some already?" and "I already know this": skip the recognise step, go straight to a recall card.
export function markKnown(id) {
  const t = today(), l = L();
  const s = l.words[id] || (l.words[id] = { seen: t, hist: [], rc: [] });
  s.r = { n: 1, ivl: 4, due: t + 4 }; s.c = { n: 0, ivl: 0, due: t }; save();
}
export function hideWord(id, hidden = true) { const t = today(); const s = L().words[id] || (L().words[id] = { seen: t, hist: [], rc: [] }); s.hidden = hidden; save(); }
export function flagWord(id, note) { S.flags = [...S.flags.filter(f => !(f.id === id && f.lang === S.active)), { id, lang: S.active, note, at: new Date().toISOString() }]; save(); }

export function backupBlob() {
  return new Blob([JSON.stringify({ app: 'tada', kind: 'backup', savedAt: new Date().toISOString(), state: S }, null, 1)], { type: 'application/json' });
}
export function parseBackup(text) {
  const d = JSON.parse(text);
  if (!d || d.app !== 'tada' || !d.state || d.state.v !== 1) throw new Error('not a Tadá backup');
  return d;
}
export const seenCount = st => Object.values((st || S).langs || {}).reduce((a, l) => a + Object.keys(l.words || {}).length, 0);
export function restoreFrom(text) { replaceAll(parseBackup(text).state); }
