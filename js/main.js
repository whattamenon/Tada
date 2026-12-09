// Tadá · app shell: splash, first run, Play / Words / Me tabs, settings, backup.
import { S, save, L, LANGS, VARIANTS, DATA, addLanguage, list, allWords, wordById, view, status, ws, playState,
  strongCount, recognisedCount, milestoneHit, markKnown, hideWord, flagWord, backupBlob, restoreFrom, resetAll, parseBackup, seenCount, buildRound, knownPick, upcomingNew, today, nextDue, newLeft, unlockedLists, unlockedWords, nextPack, checkUnlock, weekDays } from './store.js';
import { startRound, COLORS, ORDER, pattern } from './session.js';
import { fx, say, canSay, clipFor, CAN_VIBRATE, IS_IOS, unlockAudio, stopSpeech } from './media.js';
import { $, $$, esc, icon, flag, toast, openSheet, closeSheet, sheetOpen, RM, vbadge, VWORD } from './ui.js';
import { WORDMARK } from './wordmark.js';

const APP_VERSION = '0.6.0';
const app = $('#app');
const screen = id => { let s = $('#' + id); if (!s) { s = document.createElement('section'); s.id = id; s.className = 'screen'; s.hidden = true; app.insertBefore(s, $('#toast')); } return s; };
function show(id, html, { cls = '', focus = true } = {}) {
  const s = screen(id);
  if (html != null) s.innerHTML = html;
  s.className = 'screen ' + cls;
  $$('.screen').forEach(x => { if (x !== s) x.hidden = true; });
  s.hidden = false; s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter');
  if (focus) { const h = $('h1', s); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  return s;
}
const flagOf = v => flag(VARIANTS[v].flag, 32);
const langLabel = lang => LANGS[lang].name;

/* ---------- splash A: letters pop, spark lands, tomato flood ---------- */
function splash(next) {
  const sp = document.createElement('div'); sp.id = 'splash'; sp.setAttribute('aria-hidden', 'true');
  sp.innerHTML = WORDMARK + '<div class="sflood"></div>';
  app.append(sp);
  let gone = false;
  const go = () => { if (gone) return; gone = true; next(); sp.classList.add('out'); setTimeout(() => sp.remove(), 300); };
  sp.addEventListener('pointerdown', go);
  setTimeout(go, RM() ? 700 : 1500);
}

/* ---------- first run ---------- */
function welcome() {
  const s = show('welcome', `
    <div class="hero">${WORDMARK}<h1 class="t-title">Words that pop. Two minutes at a time.</h1></div>
    <div class="foot"><button class="btn btn-primary" data-go>Show me</button><button class="link" data-restore>Been here before? Restore a backup</button></div>`, { cls: 'welcome' });
  $('[data-go]', s).onclick = () => { unlockAudio(); pickLanguage(false); };
  $('[data-restore]', s).onclick = restorePick;
}
function pickLanguage(adding) {
  const langs = Object.keys(LANGS).filter(l => !adding || !S.langs[l]);
  const s = show('lang', `
    ${adding ? `<div class="topbar"><button class="icon-btn" data-back aria-label="Back">${icon('back')}</button></div>` : ''}
    <div class="onb-h"${adding ? ' style="padding-top:0"' : ''}><h1 class="t-title">${adding ? 'Add a language' : 'What are we learning?'}</h1></div>
    <div class="scroll stack">${langs.map(l => `<button class="tile" data-l="${l}">${flag(VARIANTS[LANGS[l].variants[0]].flag)}<span class="txt"><b>${langLabel(l)}</b><small>${l === 'es' ? 'Spain or Latin America' : VARIANTS[LANGS[l].variants[0]].name}</small></span>${icon('chev')}</button>`).join('')}</div>
    <p class="onb-foot">You can add another one any time.</p>`);
  s.onclick = e => {
    if (e.target.closest('[data-back]')) return route();
    const b = e.target.closest('[data-l]'); if (!b) return;
    fx('tap');
    const l = b.dataset.l;
    if (LANGS[l].variants.length > 1) pickVariant(l, adding ? 'add' : 'first');
    else begin(l, LANGS[l].variants[0], adding);
  };
}
function pickVariant(lang, mode) {
  const s = show('variant', `
    <div class="topbar"><button class="icon-btn" data-back aria-label="Back">${icon('back')}</button></div>
    <div class="onb-h" style="padding-top:0"><h1 class="t-title">Which ${langLabel(lang)}?</h1></div>
    <div class="scroll stack"${mode === "settings" ? " role=\"radiogroup\" aria-label=\"Spanish variant\"" : ""}>${LANGS[lang].variants.map(v => `<button class="tile" data-v="${v}" ${mode === 'settings' ? `role="radio" aria-checked="${S.langs[lang] && S.langs[lang].variant === v}"` : ''}>${flagOf(v)}<span class="txt"><b>${VARIANTS[v].name}</b><small>${VARIANTS[v].sub}</small></span>${mode === 'settings' ? (S.langs[lang].variant === v ? icon('check') : '') : icon('chev')}</button>`).join('')}</div>
    <p class="onb-foot">Switch any time in Settings.</p>`);
  s.onclick = e => {
    if (e.target.closest('[data-back]')) return mode === 'settings' ? settings() : pickLanguage(mode === 'add');
    const b = e.target.closest('[data-v]'); if (!b) return;
    fx('tap');
    if (mode === 'settings') { S.langs[lang].variant = b.dataset.v; save(); toast(`Now using ${VARIANTS[b.dataset.v].full}`); return settings(); }
    begin(lang, b.dataset.v, mode === 'add');
  };
}
function begin(lang, v, adding) {
  addLanguage(lang, v);
  if (adding) { toast(`${langLabel(lang)} added`); return go('play'); }
  play('round', true);
}

/* ---------- rounds ---------- */
function play(kind = 'round', firstRun = false, planned) {
  show('round', '', { cls: 'round', focus: false });
  startRound({ kind, planned, onFlag: flagSheet, onExit: res => afterRound(res, firstRun) });
}
function afterRound(res, firstRun) {
  if (res.again) return play('round');
  const m = res.played ? milestoneHit() : 0;
  const next = () => {
    if (!S.onboarded) { S.onboarded = true; save(); }
    if (firstRun && !S.placementDone && res.played) return placement();
    go('play');
  };
  if (m) return milestone(m, next);
  next();
}
function milestone(n, next) {
  const s = show('milestone', `
    <div class="welcome" style="flex:1;display:flex;flex-direction:column;background:var(--sun)">
      <div class="hero"><p class="t-number">${n}</p><h1 class="t-display">words you can say. Tadá!</h1><p class="t-body">Each one said right on two different days.</p></div>
      <div class="foot"><button class="btn btn-ink" data-go>Keep going</button></div>
    </div>`);
  fx('end');
  $('[data-go]', s).onclick = next;
}
function packUnlocked({ from, to }) {
  const s = show('unlock', `
    <div class="welcome unlock" style="flex:1;display:flex;flex-direction:column;background:var(--cobalt);color:var(--paper)">
      <div class="hero"><p class="t-label">New pack unlocked</p><h1 class="t-display">${esc(to.name)}</h1><p class="t-body">You’ve met all ${from.words.length} words in ${esc(from.name)}. ${to.words.length} new words join your rounds next.</p></div>
      <div class="foot"><button class="btn btn-white" data-go>Keep going</button></div>
    </div>`);
  fx('end');
  $('[data-go]', s).onclick = () => go('play', true);
}
function placement() {
  const cand = list().words.filter(w => !ws(w.id)).slice(0, 24).map(view);
  const picked = new Set();
  const s = show('place', `
    <div class="onb-h"><h1 class="t-title">Know some already?</h1><p class="t-body soft" style="margin-top:8px">Tap any you know. They skip ahead to a quick “say it” check.</p></div>
    <div class="scroll"><div class="pick-grid" role="group" aria-label="Words you know">${cand.map(w => `<button aria-pressed="false" data-id="${esc(w.id)}" lang="${S.active}" translate="no">${esc((w.a ? w.a + ' ' : '') + w.w)}</button>`).join('')}</div></div>
    <div class="foot" style="padding:16px 24px 24px;display:flex;flex-direction:column;gap:16px"><button class="btn btn-ink" data-done disabled>Tap the words you know</button><button class="btn btn-ghost" data-skip>Not now</button></div>`);
  const btn = $('[data-done]', s);
  s.onclick = e => {
    const b = e.target.closest('[data-id]');
    if (b) {
      const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); on ? picked.add(b.dataset.id) : picked.delete(b.dataset.id); fx('tap');
      btn.disabled = !picked.size; btn.textContent = picked.size ? `Skip ${picked.size} ${picked.size === 1 ? 'word' : 'words'} ahead` : 'Tap the words you know';
      return;
    }
    if (e.target.closest('[data-done]')) { picked.forEach(markKnown); S.placementDone = true; save(); toast(`${picked.size} ${picked.size === 1 ? 'word' : 'words'} moved ahead`); go('play'); }
    if (e.target.closest('[data-skip]')) { S.placementDone = true; save(); go('play'); }
  };
}

/* ---------- tabs ---------- */
const TABS = [['play', 'Play', 'play'], ['words', 'Words', 'words'], ['me', 'Me', 'me']];
const tabbar = cur => `<nav class="tabbar" aria-label="Main">${TABS.map(([id, t, ic]) => `<a href="#${id}" ${id === cur ? 'aria-current="page"' : ''}>${icon(ic)}<span>${t}</span></a>`).join('')}</nav>`;
const chip = () => { const v = L().variant; return `<button class="chip press" data-langsheet aria-label="Language: ${esc(VARIANTS[v].full)}. Change">${flagOf(v)}<span>${VARIANTS[v].code}</span>${icon('down')}</button>`; };

function playTab() {
  const up = checkUnlock(); if (up) return packUnlocked(up);
  const p = playState();
  const kind = p.caughtUp ? (p.seen ? 'drill' : null) : 'round';
  const plan = kind ? buildRound(kind) : [];
  let h, btn;
  if (p.caughtUp) { h = 'All caught up'; btn = p.seen ? `<button class="btn btn-play" data-go>Shake up · ${plan.length} cards</button>` : ''; }
  else { h = p.seen ? 'Ready when you are' : 'Your first round'; btn = `<button class="btn btn-play" data-go>Play · ${plan.length} cards</button>`; }
  // What is in the round: refresh (due), new (new words and their recall), practice (shakiest fill).
  const type = c => c.isNew || c.fresh ? 'new' : (ws(c.id) && ws(c.id)[c.dir] && ws(c.id)[c.dir].due <= today()) ? 'due' : 'prac';
  const n = { due: 0, new: 0, prac: 0 }; plan.forEach(c => n[type(c)]++);
  const nNew = new Set(plan.filter(c => c.isNew).map(c => c.id)).size;
  const legend = [n.due && ['due', `${n.due} to refresh`], nNew && ['new', `${nNew} new ${nNew === 1 ? 'word' : 'words'}`], n.prac && ['prac', `${n.prac} to practise`]].filter(Boolean);
  const meta = p.caughtUp ? comeBack(p) : '';
  // Peek: the round's first new word, else a word you know well that is not in the round.
  const ni = plan.findIndex(c => c.isNew), inRound = new Set(plan.map(c => c.id));
  const soon = ni < 0 && !p.paused ? upcomingNew(inRound) : null;
  const pid = ni >= 0 ? plan[ni].id : soon || knownPick(inRound);
  const plabel = ni >= 0 ? 'New this round' : soon ? 'Coming up soon' : 'One you know';
  const pw = pid ? view(wordById(pid)) : null, pcol = ORDER[(ni >= 0 ? ni : 0) % 5], onCob = pcol === 'cobalt';
  const peek = pw ? `
      <div class="peek${onCob ? ' on-cobalt' : ''}">
        <button class="peek-flip" data-peek aria-pressed="false" aria-label="${plabel}: ${esc((pw.a ? pw.a + ' ' : '') + pw.w)}. Flip to see the meaning">
          <span class="flipper" aria-hidden="true">
            <span class="face front"><span class="t-caption soft">${plabel} · tap to peek</span><span class="pword" lang="${S.active}" translate="no">${esc((pw.a ? pw.a + ' ' : '') + pw.w)}</span></span>
            <span class="face back" style="background-color:${COLORS[pcol]};background-image:${pattern(S.active, onCob).replace(/"/g, "'")}"><span class="pword">${esc(pw.en)}</span><span class="t-label" lang="${S.active}" translate="no">${esc((pw.a ? pw.a + ' ' : '') + pw.w)}</span></span>
          </span>
        </button>
        <p class="sr" aria-live="polite" data-peek-live></p>
        ${canSay(pw, 'w') ? `<button class="spk" data-peek-say aria-label="Play the word">${icon('speaker')}</button>` : ''}
      </div>` : '';
  const l = list(), strong = l.words.filter(w => status(w.id) === 'strong').length;
  const s = show('play', `
    <div class="topbar" style="padding:0 24px">${chip()}</div>
    ${weekHTML()}
    <div class="play-main">
      ${peek}
      <h1 class="t-display">${h}</h1>
      ${meta ? `<p class="t-label soft meta">${esc(meta)}</p>` : ''}
      ${plan.length ? `<div class="preview">
        <div class="legend t-label tnum">${legend.map(([k, t]) => `<span><i class="pv-${k}"></i>${t}</span>`).join('')}</div>
        <div class="pquilt" role="img" aria-label="Next round: ${legend.map(x => x[1]).join(', ')}">${plan.map(c => `<i class="pv-${type(c)}"></i>`).join('')}</div>
      </div>` : ''}
      ${btn}
      <a class="nextup" href="#words"><span class="grow t-body">${esc(l.name)}</span><span class="t-body soft tnum">${strong} / ${l.words.length} strong</span>${icon('chev')}</a>
    </div>${tabbar('play')}`, { focus: false });
  s.onclick = e => {
    if (e.target.closest('[data-go]')) { unlockAudio(); return play(kind, false, plan); }
    const pf = e.target.closest('[data-peek]');
    if (pf) {
      const on = pf.getAttribute('aria-pressed') !== 'true'; pf.setAttribute('aria-pressed', on);
      pf.parentElement.classList.toggle('flipped', on); fx('flip');
      $('[data-peek-live]', s).textContent = on ? pw.en : '';
      return;
    }
    const sp = e.target.closest('[data-peek-say]'); if (sp) { unlockAudio(); return say(pw, 'w', sp); }
    if (e.target.closest('[data-langsheet]')) return langSheet();
  };
}
// This week: seven dots that light up on days you played. Fresh each Monday, no streak, no loss.
function weekHTML() {
  const wk = weekDays(), n = wk.filter(d => d.played).length;
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const line = n === 0 ? 'A fresh week' : n === 1 ? '1 day this week' : `${n} days this week`;
  return `<div class="week" role="img" aria-label="${line}: ${wk.filter(d => d.played).map(d => names[wk.indexOf(d)]).join(', ') || 'no rounds yet'}">
      <p class="t-label">${line}</p>
      <div class="wdots" aria-hidden="true">${wk.map((d, i) => `<span class="wd${d.played ? ' on' : ''}${d.today ? ' now' : ''}"><i></i><b class="t-caption">${names[i][0]}</b></span>`).join('')}</div>
    </div>`;
}
// Caught up: say when there is something new to do, without guilt.
function comeBack(p) {
  const t = today(), nd = nextDue(), nl = p.paused ? 0 : Math.min(S.settings.newPerDay, newLeft());
  const when = d => d === t + 1 ? 'tomorrow' : 'on ' + new Date((d) * 86400000 + new Date().getTimezoneOffset() * 60000).toLocaleDateString('en-GB', { weekday: 'long' });
  const plural = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;
  const ref = nd ? `${plural(nd.n, 'word')} to refresh` : '';
  if (p.paused) return `New words are paused. Turn them back on in Settings.${nd ? ` ${ref} ${when(nd.day)}.` : ''}`;
  if (nl && nd && nd.day === t + 1) return `Come back tomorrow for ${plural(nl, 'new word')} and ${nd.n} to refresh.`;
  if (nl) return `Come back tomorrow for ${plural(nl, 'new word')}.${nd ? ` ${ref} ${when(nd.day)}.` : ''}`;
  if (nd) return `Come back ${when(nd.day)}: ${ref}.`;
  return 'You’ve met every word in this list.';
}
function langSheet() {
  const mine = Object.keys(S.langs), more = Object.keys(LANGS).filter(l => !S.langs[l]);
  openSheet('Language', `<div class="panel" role="radiogroup" aria-label="Language">${mine.map(l => { const v = S.langs[l].variant; return `<button class="row" role="radio" aria-checked="${l === S.active}" data-l="${l}">${flagOf(v)}<span class="grow"><b class="t-body" style="font-weight:600">${langLabel(l)}</b><span class="t-label soft" style="font-weight:400">${VARIANTS[v].name} · ${strongCount(l)} strong</span></span>${l === S.active ? icon('check') : ''}</button>`; }).join('')}</div>
    ${more.length ? `<div style="margin-top:16px"><button class="btn btn-white" data-add>${icon('plus')}Add a language</button></div>` : ''}`, sh => {
    sh.onclick = e => {
      const b = e.target.closest('[data-l]');
      if (b) { S.active = b.dataset.l; save(); closeSheet(); route(); fx('tap'); }
      if (e.target.closest('[data-add]')) { closeSheet(true); pickLanguage(true); }
    };
  });
}

const STATUS = { strong: ['Strong', 'strong'], recognised: ['Learning', ''], learning: ['Learning', ''], new: ['New', 'new'] };
let wordsFilter = 'all', wordsQuery = '';
function wordsTab() {
  const l = { words: unlockedWords() }, nx = nextPack(), cur = list();
  const packRow = pk => { const c = { strong: 0, recognised: 0, learning: 0, new: 0 }; pk.words.forEach(w => c[status(w.id)]++);
    return `<div class="row" style="min-height:72px"><span class="grow"><b class="t-body" style="font-weight:600">${esc(pk.name)}</b><span class="t-label soft tnum" style="font-weight:400">${c.strong} strong · ${c.recognised + c.learning} learning · ${c.new} new</span></span></div>`; };
  const toGo = cur.words.filter(w => !ws(w.id)).length;
  const lockRow = nx ? `<div class="row locked" style="min-height:72px">${icon('lock')}<span class="grow"><b class="t-body" style="font-weight:600">${esc(nx.name)}</b><span class="t-label soft tnum" style="font-weight:400">Unlocks after you meet every word in ${esc(cur.name)} · ${toGo} to go</span></span></div>` : '';
  const s = show('words', `
    <div class="topbar" style="padding:0 24px"><h1 class="t-title grow">Words</h1></div>
    <div class="scroll">
      <label class="search">${icon('search')}<span class="sr">Search words</span><input type="search" name="q" placeholder="Search ${langLabel(S.active)} or English…" value="${esc(wordsQuery)}" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
      <p class="section-h">Packs</p>
      <div class="panel">${unlockedLists().slice().reverse().map(packRow).join('')}${lockRow}</div>
      <div class="seg" role="radiogroup" aria-label="Show" style="margin-top:16px">${[['all', 'All'], ['strong', 'Strong'], ['seen', 'Learning'], ['new', 'New']].map(([k, t]) => `<button role="radio" aria-checked="${wordsFilter === k}" data-f="${k}">${t}</button>`).join('')}</div>
      <div class="panel" style="margin-top:16px" data-list></div>
      <p class="t-caption soft" style="margin-top:16px">${esc(DATA[S.active].review)}</p>
    </div>${tabbar('words')}`, { focus: false });
  const draw = () => {
    const q = wordsQuery.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const rows = l.words.map(view).filter(w => {
      const st = status(w.id);
      if (wordsFilter === 'strong' && st !== 'strong') return false;
      if (wordsFilter === 'seen' && !(st === 'recognised' || st === 'learning')) return false;
      if (wordsFilter === 'new' && st !== 'new') return false;
      return !q || norm(w.w).includes(q) || norm(w.en).includes(q);
    });
    $('[data-list]', s).innerHTML = rows.length ? rows.map(w => { const st = status(w.id), h = ws(w.id) && ws(w.id).hidden; return `<button class="row" data-id="${esc(w.id)}"><span class="grow"><span class="t-body" lang="${S.active}" translate="no" style="font-weight:600">${esc((w.a ? w.a + ' ' : '') + w.w)}</span><span class="t-label soft" style="font-weight:400">${esc(w.en)}</span></span><span class="badge ${STATUS[st][1]}">${h ? 'Hidden' : STATUS[st][0]}</span></button>`; }).join('')
      : `<p class="t-body soft" style="padding:16px">${q ? 'No match. Check the spelling, or try English.' : wordsFilter === 'strong' ? 'No strong words yet. Say a word right on two different days and it lands here.' : 'Nothing here yet. Play a round to fill this up.'}</p>`;
  };
  draw();
  $('input', s).addEventListener('input', e => { wordsQuery = e.target.value; draw(); });
  s.onclick = e => {
    const f = e.target.closest('[data-f]'); if (f) { wordsFilter = f.dataset.f; $$('[data-f]', s).forEach(b => b.setAttribute('aria-checked', b === f)); return draw(); }
    const r = e.target.closest('[data-id]'); if (r) wordSheet(r.dataset.id, () => { draw(); });
  };
}
function wordSheet(id, onChange) {
  const w = view(wordById(id)), st = ws(id) || {}, lang = S.active, clip = clipFor(w);
  const hist = (st.hist || []).map(v => `<span title="${VWORD[v]}">${vbadge(v)}<span class="sr">${VWORD[v]}</span></span>`).join('');
  const spk = kind => canSay(w, kind) ? `<button class="spk on-panel" data-say="${kind}" aria-label="Play the ${kind === 'w' ? 'word' : 'sentence'}">${icon('speaker')}</button>` : '';
  openSheet(w.en, `
    <div class="stack">
      <div class="stack-8"><p class="tw" style="justify-content:flex-start"><span class="t-title" lang="${lang}" translate="no">${esc((w.a ? w.a + ' ' : '') + w.w)}</span>${spk('w')}</p>${w.n ? `<p class="t-label soft" lang="${lang}" translate="no">${esc(w.n)}</p>` : ''}<p><span class="badge ${STATUS[status(id)][1]}">${STATUS[status(id)][0]}</span></p>${clip ? `<p class="t-caption soft">Voice: ${esc(clip.credit[0])}, ${esc(clip.credit[1])} · ${esc(clip.credit[2])} · Lingua Libre</p>` : ''}</div>
      <div class="panel" style="padding:12px 16px"><p class="tw" style="justify-content:flex-start"><span class="t-body" lang="${lang}" translate="no" style="font-weight:600">${esc(w.s)}</span>${spk('s')}</p><p class="t-label soft" style="font-weight:400">${esc(w.se)}</p></div>
      ${hist ? `<div class="stack-8"><p class="t-label soft">Last answers</p><div style="display:flex;gap:8px">${hist}</div></div>` : ''}
      <div class="panel">
        ${status(id) !== 'strong' ? `<button class="row" data-know><span class="grow t-body">I already know this</span>${icon('chev')}</button>` : ''}
        <button class="row" data-hide><span class="grow t-body">${st.hidden ? 'Show this word again' : 'Don’t show this word'}</span>${icon('chev')}</button>
        <button class="row" data-flag><span class="grow t-body">Flag a mistake</span>${icon('chev')}</button>
      </div>
      <p class="t-caption soft">Draft translation and sentence, not yet checked by a native speaker.</p>
    </div>`, sh => {
    sh.onclick = e => {
      const b = e.target.closest('[data-say]'); if (b && !b.disabled) return say(w, b.dataset.say, b);
      if (e.target.closest('[data-know]')) { markKnown(id); closeSheet(); toast('Next time it’s a quick “say it” check'); onChange(); }
      if (e.target.closest('[data-hide]')) { hideWord(id, !st.hidden); closeSheet(); toast(st.hidden ? 'Back in your rounds' : 'Hidden from your rounds'); onChange(); }
      if (e.target.closest('[data-flag]')) flagSheet(id, w);
    };
  });
}
function flagSheet(id, w) {
  openSheet('Flag a mistake', `<form class="stack" data-form>
    <p class="t-body">What looks wrong with <b lang="${S.active}" translate="no">${esc(w.w)}</b>?</p>
    <label class="sr" for="flagnote">Describe the mistake</label>
    <textarea id="flagnote" data-autofocus rows="4" style="width:100%;border:0;border-radius:16px;padding:12px 16px;background:var(--panel);font:400 16px/24px var(--font-text);resize:vertical" name="note" placeholder="For example: the plural is wrong…"></textarea>
    <button class="btn btn-ink" type="submit">Save</button>
    <p class="t-caption soft">Saved on this device and in your backups. Find it in Settings, Flagged words.</p></form>`, sh => {
    $('[data-form]', sh).onsubmit = e => { e.preventDefault(); flagWord(id, $('textarea', sh).value.trim()); closeSheet(); toast('Saved. Thanks for the sharp eye!'); };
    $('textarea', sh).addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('[data-form]', sh).requestSubmit(); });
  });
}

function meTab() {
  const strong = strongCount(), rec = recognisedCount(), l = list(), total = unlockedWords().length;
  const pct = n => (100 * n / total).toFixed(1) + '%';
  const s = show('me', `
    <div class="topbar" style="padding:0 16px 0 24px"><h1 class="t-title grow">Me</h1><button class="icon-btn" data-settings aria-label="Settings">${icon('gear')}</button></div>
    <div class="scroll">
      <div class="big"><span class="t-number">${strong}</span><span class="t-body">${strong === 1 ? 'word' : 'words'} you can say in ${langLabel(S.active)}</span>${strong ? '' : '<span class="t-label soft" style="font-weight:400">Your first strong word shows up here. A word turns strong when you say it right on two different days.</span>'}</div>
      <p class="section-h">Can say vs recognise</p>
      <div class="split" role="img" aria-label="${strong} can say, ${rec} recognise, out of ${total}"><i style="width:${pct(strong)};background:var(--sun)"></i><i style="width:${pct(rec)};background:var(--cobalt)"></i></div>
      <div class="legend t-label" style="margin-top:12px"><span><i style="background:var(--sun)"></i>Can say ${strong}</span><span><i style="background:var(--cobalt)"></i>Recognise ${rec}</span><span><i style="background:var(--tint)"></i>Not yet ${total - strong - rec}</span></div>
      <p class="section-h">${esc(l.name)}</p>
      <div class="lquilt">${l.words.map(w => { const st = status(w.id); return `<button class="${st === 'strong' ? 's' : st === 'recognised' ? 'r' : ''}" data-id="${esc(w.id)}" aria-label="${esc(view(w).w)}, ${STATUS[st][0]}"></button>`; }).join('')}</div>
      ${Object.keys(S.langs).length > 1 ? `<p class="section-h">All languages</p><div class="panel">${Object.keys(S.langs).map(k => `<div class="row">${flagOf(S.langs[k].variant)}<span class="grow t-body">${langLabel(k)}</span><span class="trail t-body tnum">${strongCount(k)} strong</span></div>`).join('')}</div>` : ''}
    </div>${tabbar('me')}`, { focus: false });
  s.onclick = e => {
    if (e.target.closest('[data-settings]')) return go('me-settings');
    const q = e.target.closest('[data-id]'); if (q) wordSheet(q.dataset.id, meTab);
  };
}

/* ---------- settings ---------- */
function settings() {
  const st = S.settings, hasEs = !!S.langs.es;
  const s = show('settings', `
    <div class="topbar"><button class="icon-btn" data-back aria-label="Back">${icon('back')}</button><h1 class="t-title grow">Settings</h1></div>
    <div class="scroll">
      <p class="section-h" id="nw">New words a day</p>
      <div class="seg" role="radiogroup" aria-labelledby="nw">${[[5, '5'], [10, '10'], [15, '15'], [20, '20'], [0, 'Pause']].map(([v, t]) => `<button role="radio" aria-checked="${st.newPerDay === v}" data-new="${v}">${t}</button>`).join('')}</div>
      <p class="section-h">Sound and feel</p>
      <div class="panel">
        <div class="row"><span class="grow t-body" id="snd">Sounds</span><button class="toggle" role="switch" aria-checked="${st.sound}" aria-labelledby="snd" data-t="sound"></button></div>
        ${CAN_VIBRATE ? `<div class="row"><span class="grow t-body" id="vib">Vibration</span><button class="toggle" role="switch" aria-checked="${st.vibration}" aria-labelledby="vib" data-t="vibration"></button></div>` : ''}
        <button class="row" data-hints><span class="grow t-body">Show how it works again</span>${icon('chev')}</button>
      </div>
      <p class="section-h">Learning</p>
      <div class="panel">
        ${hasEs ? `<button class="row" data-variant><span class="grow t-body">Spanish variant</span><span class="trail t-body">${VARIANTS[S.langs.es.variant].name}${icon('chev')}</span></button>` : ''}
        <button class="row" data-flags><span class="grow t-body">Flagged words</span><span class="trail t-body tnum">${S.flags.length}${icon('chev')}</span></button>
      </div>
      <p class="section-h">Your data</p>
      <div class="panel">
        <button class="row" data-save><span class="grow t-body">Save a backup</span>${icon('chev')}</button>
        <button class="row" data-restore><span class="grow t-body">Restore a backup</span>${icon('chev')}</button>
        <button class="row" data-reset><span class="grow t-body">Reset Tadá</span>${icon('chev')}</button>
      </div>
      <p class="t-caption soft" style="margin-top:8px">No account. Your progress lives in this browser. Save a backup now and then, and before switching phones.</p>
      <p class="section-h">Tadá</p>
      <div class="panel">
        <button class="row" data-install><span class="grow t-body">Install Tadá</span>${icon('chev')}</button>
        <button class="row" data-about><span class="grow t-body">About and open data credits</span>${icon('chev')}</button>
      </div>
    </div>`);
  s.onclick = e => {
    if (e.target.closest('[data-back]')) return go('me');
    const n = e.target.closest('[data-new]'); if (n) { st.newPerDay = +n.dataset.new; save(); $$('[data-new]', s).forEach(b => b.setAttribute('aria-checked', b === n)); return fx('tap'); }
    const t = e.target.closest('[data-t]'); if (t) { st[t.dataset.t] = !st[t.dataset.t]; save(); t.setAttribute('aria-checked', st[t.dataset.t]); return fx('tap'); }
    if (e.target.closest('[data-hints]')) { S.hintsLeft = 3; S.introSeen = false; save(); return toast('You’ll see how it works on your next round'); }
    if (e.target.closest('[data-variant]')) return pickVariant('es', 'settings');
    if (e.target.closest('[data-flags]')) return flagsSheet();
    if (e.target.closest('[data-save]')) return saveBackup();
    if (e.target.closest('[data-restore]')) return restorePick();
    if (e.target.closest('[data-reset]')) return resetSheet();
    if (e.target.closest('[data-install]')) return installSheet();
    if (e.target.closest('[data-about]')) return aboutSheet();
  };
}
function flagsSheet() {
  openSheet('Flagged words', S.flags.length ? `<div class="panel">${S.flags.map(f => { const w = wordById(f.id, f.lang); return `<div class="row"><span class="grow"><span class="t-body" style="font-weight:600" lang="${f.lang}" translate="no">${esc(w ? w.w : f.id)}</span><span class="t-label soft" style="font-weight:400">${esc(f.note || 'No note')}</span></span></div>`; }).join('')}</div>` : '<p class="t-body soft">Nothing flagged. Open any word in Words to flag a mistake.</p>');
}
function saveBackup() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(backupBlob());
  a.download = `tada-backup-${new Date().toISOString().slice(0, 10)}.json`; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Backup saved to your downloads');
}
function resetSheet() {
  const n = seenCount();
  openSheet('Reset Tadá?', `<div class="stack">
    <p class="t-body">This clears ${n ? `all ${n} words you’ve seen, ` : ''}your rounds, flagged words and settings on this browser, for every language. You’ll start again from the welcome screen.</p>
    <p class="t-body">It can’t be undone. Save a backup first if you might want your progress back.</p>
    <button class="btn btn-white" data-rsave data-autofocus>Save a backup first</button>
    <button class="btn btn-danger" data-rgo>Reset everything</button>
  </div>`, sh => {
    $('[data-rsave]', sh).onclick = saveBackup;
    $('[data-rgo]', sh).onclick = () => { stopSpeech(); resetAll(); history.replaceState(null, '', location.pathname + location.search); location.reload(); };
  });
}
function restorePick() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    let d;
    try { d = parseBackup(await f.text()); }
    catch (err) { return toast('That file isn’t a Tadá backup. Pick the .json file you saved from Settings.'); }
    const apply = () => { closeSheet(true); restoreFrom(JSON.stringify(d)); S.onboarded = true; save(); toast('Welcome back. Everything’s restored'); go('play', true); };
    const now = seenCount();
    if (!now) return apply();
    const when = d.savedAt ? new Date(d.savedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'an earlier day';
    openSheet('Replace your progress?', `<div class="stack">
      <p class="t-body">This backup is from ${esc(when)} and has ${seenCount(d.state)} words. It replaces the ${now} words on this browser now.</p>
      <button class="btn btn-ink" data-rgo>Restore backup</button>
      <button class="btn btn-white" data-autofocus data-close>Keep what’s here</button>
    </div>`, sh => { $('[data-rgo]', sh).onclick = apply; });
  };
  inp.click();
}
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
function installSheet() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const body = standalone ? '<p class="t-body">Tadá is already on your home screen. Nice.</p>'
    : IS_IOS ? `<ol class="t-body stack" style="padding-left:24px;margin:0"><li>Tap the Share button in Safari.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li></ol><p class="t-label soft" style="font-weight:400">On iPhone, an installed Tadá also keeps your progress safer.</p>`
    : deferredInstall ? '<button class="btn btn-ink" data-inst>Install Tadá</button>'
    : '<p class="t-body">Open your browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>';
  openSheet('Install Tadá', `<div class="stack">${body}</div>`, sh => {
    const b = $('[data-inst]', sh); if (b) b.onclick = async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; closeSheet(); };
  });
}
async function aboutSheet() {
  let ll = [];
  try { ll = await (await fetch('content/ll-credits.json')).json(); } catch (e) { /* offline */ }
  const used = new Set(Object.keys(LANGS).flatMap(l => allWords(l)).map(w => w.w));
  const rows = ll.filter(c => used.has(c.word) && c.variant !== 'es-other');
  openSheet('About Tadá', `<div class="stack">
    <p class="t-body">Tadá is a small flashcard app for the words you’ll actually use. Two minutes at a time, no backlog, no guilt.</p>
    <div class="draft-note"><p class="t-label">Early version</p><p class="t-label soft" style="font-weight:400">Translations and example sentences are drafts written with AI help and are still waiting for a native speaker’s check. Spot something off? Flag it from the word.</p></div>
    <p class="section-h" style="margin:8px 0 0">Open data credits</p>
    <p class="t-body"><b>Word choice:</b> word frequencies from <a href="https://github.com/rspeer/wordfreq">wordfreq</a> by Robyn Speer, CC BY-SA 4.0, built on SUBTLEX, Google Books Ngrams and other sources.</p>
    <p class="t-body"><b>Real voices:</b> recordings from <a href="https://lingualibre.org">Lingua Libre</a> via Wikimedia Commons. Thank you to these speakers:</p>
    <div class="panel">${rows.map(c => `<a class="row" href="${esc(c.commons_url)}" target="_blank" rel="noopener"><span class="grow"><span class="t-body" lang="${c.variant.slice(0, 2)}" translate="no" style="font-weight:600">${esc(c.word)}</span><span class="t-label soft" style="font-weight:400">${esc(c.author)}, ${esc(c.speaker_place)} · ${esc(c.licence)}</span></span></a>`).join('')}</div>
    <p class="t-body"><b>Other voices:</b> your device’s own voice, or Piper voices (carlfm, public domain; Thorsten, CC0).</p>
    <p class="t-body"><b>Fonts:</b> Unbounded and Inter, SIL Open Font License.</p>
    <p class="t-caption soft">Version ${APP_VERSION}</p>
  </div>`);
}

/* ---------- router ---------- */
const ROUTES = { play: playTab, words: wordsTab, me: meTab, 'me-settings': settings };
function go(r, replace) { if (location.hash !== '#' + r) history[replace ? 'replaceState' : 'pushState'](null, '', '#' + r); route(); }
function route() {
  if (sheetOpen()) closeSheet(true);
  if (!S.onboarded || !S.active || !S.langs[S.active]) return welcome();
  const r = (location.hash || '#play').slice(1);
  (ROUTES[r] || playTab)();
}
window.addEventListener('hashchange', () => { const vis = $('.screen:not([hidden])'); if (vis && vis.id === 'round') return; route(); });

splash(route);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
