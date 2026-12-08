// Tadá · a round of cards: colour-flood flip, swipe or buttons, misses come back once, Tadá! end.
import { S, save, L, LANGS, wordById, view, buildRound, answer, finishRound, strongCount } from './store.js';
import { fx, say, canSay, clipFor, stopSpeech, resetStreak, unlockAudio } from './media.js';
import { $, $$, esc, icon, vbadge, VWORD, RM } from './ui.js';

const COLORS = { cobalt: '#2D46F5', tomato: '#FF4D2E', sun: '#FFC21A', pink: '#FF5FA8', jade: '#12B886' };
const ORDER = ['cobalt', 'tomato', 'sun', 'pink', 'jade'];
const FLOOD_MS = 300;
const TH = 100; // swipe distance that commits

function pattern(lang, onCobalt) {
  const col = onCobalt ? '%23FAF7F2' : '%2315122B';
  const shape = LANGS[lang].pattern === 'tilde'
    ? `<path d='M10 24c4-6 8-6 12 0s8 6 12 0' fill='none' stroke='${col}' stroke-width='3' stroke-linecap='round'/>`
    : `<circle cx='17' cy='22' r='3' fill='${col}'/><circle cx='27' cy='22' r='3' fill='${col}'/>`;
  return `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><g opacity='.1'>${shape}</g></svg>")`;
}

let R = null; // the running round

export function startRound({ kind = 'round', onExit }) {
  unlockAudio(); resetStreak();
  const queue = buildRound(kind).map((c, k) => ({ ...c, color: ORDER[k % 5], slot: k }));
  const scr = $('#round');
  R = { kind, onExit, queue, total: queue.length, firsts: [], strong: [], cur: null, busy: false, scr };
  scr.innerHTML = `
    <div class="flood" aria-hidden="true"></div>
    <header class="topbar">
      <button class="icon-btn" data-quit aria-label="End round">${icon('close')}</button>
      <div class="segbar" role="progressbar" aria-label="Round progress" aria-valuemin="0" aria-valuemax="${R.total}" aria-valuenow="0">${'<i></i>'.repeat(R.total)}</div>
      <span class="counter t-label tnum" aria-hidden="true">1/${R.total}</span>
    </header>
    <div class="deck"></div>
    <div class="actions${S.rounds >= 3 ? ' icons' : ''}" role="group" aria-label="How did you do?">
      ${['l', 'u', 'r'].map(v => `<button class="act" data-v="${v}" disabled aria-keyshortcuts="${{ l: 'ArrowLeft', u: 'ArrowUp', r: 'ArrowRight' }[v]}">${vbadge(v)}<span class="lbl">${VWORD[v]}</span></button>`).join('')}
    </div>
    <p class="keys t-caption" aria-hidden="true">Space flips · ← missed · ↑ barely · → got it · S hear it · Esc ends</p>
    <p class="sr" aria-live="polite" data-live></p>`;
  $('[data-quit]', scr).onclick = quit;
  $('.actions', scr).onclick = e => { const b = e.target.closest('.act'); if (b && !b.disabled) commit(b.dataset.v); };
  document.addEventListener('keydown', onKey);
  render();
}

function stopRound() { document.removeEventListener('keydown', onKey); stopSpeech(); }

function cardHTML(c, peek) {
  const w = view(wordById(c.id)), lang = S.active, langName = LANGS[lang].name;
  const recall = c.dir === 'c';
  const tag = c.again ? `<span class="badge ctag again">Again</span>` : c.isNew ? `<span class="badge ctag new">New · have a guess</span>` : '';
  const art = w.a ? `${esc(w.a)} ` : '';
  const front = recall
    ? `<p class="t-label soft">Say it in ${langName}</p><p class="word">${esc(w.en)}</p>`
    : `<p class="word" lang="${lang}" translate="no">${art}${esc(w.w)}</p>`;
  const sayW = canSay(w, 'w'), sayS = canSay(w, 's'), clip = clipFor(w);
  const back = `
    ${recall ? `<p class="word" lang="${lang}" translate="no">${art}${esc(w.w)}</p><p class="t-label">${esc(w.en)}</p>` : `<p class="word">${esc(w.en)}</p><p class="t-label" lang="${lang}" translate="no">${art}${esc(w.w)}</p>`}
    ${w.n ? `<p class="t-label" style="opacity:.75" lang="${lang}" translate="no">${esc(w.n)}</p>` : ''}
    ${sayW ? `<button class="hear" data-say="w" aria-keyshortcuts="S">${icon('speaker')}Hear it</button>` : ''}
    ${clip ? `<p class="t-caption cred">Voice: ${esc(clip.credit[0])}, ${esc(clip.credit[1])} · ${esc(clip.credit[2])} · Lingua Libre</p>` : ''}
    <button class="sent t-body" data-say="s" ${sayS ? '' : 'disabled'} ${sayS ? 'aria-label="Play sentence: ' + esc(w.s) + '"' : ''}><span class="es" lang="${lang}" translate="no">${esc(w.s)}</span><span class="en">${esc(w.se)}</span></button>
    ${sayS ? '<p class="t-caption" style="opacity:.75">Tap the sentence to hear it</p>' : ''}`;
  return `<div class="card${peek ? ' peek' : ''}" data-id="${esc(c.id)}" ${peek ? 'aria-hidden="true"' : ''}>
    <div class="face front" role="button" tabindex="${peek ? -1 : 0}" aria-label="${recall ? 'Say it in ' + langName + ': ' + esc(w.en) : esc(w.a + ' ' + w.w)}. Tap to flip">${tag}${front}<p class="tapme t-label soft" aria-hidden="true">Tap to flip</p></div>
    <div class="face back" aria-live="polite">${back}</div>
    <div class="stamp r" aria-hidden="true">${vbadge('r')}Got it</div><div class="stamp l" aria-hidden="true">${vbadge('l')}Missed</div><div class="stamp u" aria-hidden="true">${vbadge('u')}Barely</div>
  </div>`;
}

function render() {
  const deck = $('.deck', R.scr);
  if (!R.queue.length) return end(false);
  deck.innerHTML = (R.queue[1] ? cardHTML(R.queue[1], true) : '') + cardHTML(R.queue[0], false);
  R.cur = deck.lastElementChild;
  const n = Math.min(R.firsts.length + 1, R.total);
  $('.counter', R.scr).textContent = `${n}/${R.total}`;
  $$('.segbar i', R.scr).forEach((s, k) => s.classList.toggle('now', k === R.firsts.length));
  if (!RM()) {
    const el = R.cur;
    el.style.transform = 'scale(.94) translateY(12px)';
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'transform 360ms cubic-bezier(.34,1.3,.64,1)'; el.style.transform = ''; }));
  }
  setActs(false);
  bind(R.cur);
  if (S.hintsLeft > 0 && !$('.hint', R.scr)) $('.deck', R.scr).insertAdjacentHTML('beforeend', `<div class="hint" aria-hidden="true"><b class="hl">← Missed</b><b class="hu">↑ Barely</b><b class="hr">Got it →</b></div>`);
  if (document.activeElement === document.body || R.scr.contains(document.activeElement)) $('.front', R.cur).focus({ preventScroll: true });
}

function setActs(on) { $$('.act', R.scr).forEach(b => b.disabled = !on); }
function flipped() { return R.cur && R.cur.classList.contains('flipped'); }

function flip(x, y) {
  if (!R.cur || flipped() || R.busy) return;
  const c = R.queue[0], col = COLORS[c.color], onCobalt = c.color === 'cobalt';
  fx('flip');
  const scr = R.scr, flood = $('.flood', scr), rect = scr.getBoundingClientRect();
  flood.style.background = col; flood.style.backgroundImage = pattern(S.active, onCobalt); flood.style.backgroundSize = '44px 44px';
  scr.classList.add('flooded'); scr.classList.toggle('on-cobalt', onCobalt);
  if (RM()) {
    flood.style.transition = 'opacity 200ms ease'; flood.style.clipPath = 'none'; flood.style.opacity = '0';
    requestAnimationFrame(() => { flood.style.opacity = '1'; });
    R.cur.classList.add('flipped');
  } else {
    const cx = x - rect.left, cy = y - rect.top;
    flood.style.opacity = '1'; flood.style.transition = 'none'; flood.style.clipPath = `circle(0px at ${cx}px ${cy}px)`; void flood.offsetWidth;
    flood.style.transition = `clip-path ${FLOOD_MS}ms cubic-bezier(.3,.7,.2,1)`; flood.style.clipPath = `circle(150% at ${cx}px ${cy}px)`;
    const el = R.cur;
    el.style.transition = `transform ${FLOOD_MS}ms cubic-bezier(.34,1.56,.64,1)`; el.style.transform = 'scale(.96)';
    setTimeout(() => { el.classList.add('flipped'); el.style.transform = ''; }, FLOOD_MS * .35);
  }
  setTimeout(() => {
    setActs(true);
    const back = $('.back', R.cur); if (back && R.scr.contains(document.activeElement)) ($('.hear', back) || $('.act[data-v="r"]', R.scr)).focus({ preventScroll: true });
    const h = $('.hint', R.scr);
    if (h && S.hintsLeft > 0) { S.hintsLeft--; save(); h.classList.add('show'); setTimeout(() => { h.classList.remove('show'); if (S.hintsLeft <= 0) setTimeout(() => h.remove(), 300); }, 1800); }
  }, RM() ? 200 : FLOOD_MS * .6);
}

function unflood(tx, ty) {
  const flood = $('.flood', R.scr);
  R.scr.classList.remove('flooded', 'on-cobalt');
  if (RM()) { flood.style.transition = 'opacity 200ms ease'; flood.style.opacity = '0'; return; }
  flood.style.transition = 'clip-path 340ms cubic-bezier(.5,0,.75,0)'; flood.style.clipPath = `circle(0px at ${tx}px ${ty}px)`;
}

function commit(v) {
  if (R.busy || !flipped()) return;
  R.busy = true; stopSpeech();
  const h = $('.hint', R.scr); if (h) h.classList.remove('show');
  const c = R.queue.shift(), el = R.cur;
  fx(v);
  if (!c.again) {
    const turned = answer(c, v);
    if (turned) { R.strong.push(c.id); setTimeout(() => fx('strong'), 160); }
    const k = R.firsts.length; R.firsts.push({ id: c.id, v, color: c.color, dir: c.dir, isNew: c.isNew });
    const seg = $$('.segbar i', R.scr)[k], sr = seg.getBoundingClientRect(), pr = R.scr.getBoundingClientRect();
    unflood(sr.left - pr.left + sr.width / 2, sr.top - pr.top + sr.height / 2);
    setTimeout(() => { seg.style.background = COLORS[c.color]; seg.classList.remove('now'); seg.classList.add('pop'); setTimeout(() => seg.classList.remove('pop'), 240); }, RM() ? 0 : 300);
    $('.segbar', R.scr).setAttribute('aria-valuenow', R.firsts.length);
  } else unflood(R.scr.clientWidth / 2, 60);
  $('[data-live]', R.scr).textContent = VWORD[v];
  // A missed card comes back once, a few cards later (new words are guesses, so no penalty round).
  if (v === 'l' && !c.again && !c.isNew) R.queue.splice(Math.min(3, R.queue.length), 0, { ...c, again: true });
  $$('.stamp', el).forEach(s => s.style.opacity = s.classList.contains(v) ? 1 : 0);
  const out = { r: 'translate(140%,32px) rotate(20deg)', l: 'translate(-140%,32px) rotate(-20deg)', u: 'translate(0,-130%) rotate(-3deg)' }[v];
  if (RM()) { el.style.transition = 'opacity 200ms ease'; el.style.opacity = '0'; }
  else { el.style.transition = 'transform 320ms cubic-bezier(.2,.7,.3,1), opacity 320ms ease'; el.style.transform = out; el.style.opacity = '.9'; }
  setTimeout(() => { R.busy = false; render(); }, RM() ? 200 : 260);
}

function bind(el) {
  let sx, sy, dx = 0, dy = 0, down = false, moved = false, armed = null, t0;
  const stamps = () => $$('.stamp', el);
  el.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.target.closest('button') || R.busy) return;
    down = true; moved = false; sx = e.clientX; sy = e.clientY; dx = dy = 0; t0 = performance.now();
    el.setPointerCapture(e.pointerId); el.style.transition = 'none';
  });
  el.addEventListener('pointermove', e => {
    if (!down) return;
    dx = e.clientX - sx; dy = e.clientY - sy;
    if (Math.hypot(dx, dy) > 8) moved = true;
    if (!moved) return;
    if (!flipped()) { el.style.transform = `translate(${dx * .1}px,${dy * .1}px)`; return; }
    const dir = (dy < -40 && -dy > Math.abs(dx)) ? 'u' : dx > 0 ? 'r' : 'l';
    const p = (dir === 'u' ? -dy : Math.abs(dx)) / TH;
    el.style.transform = `translate(${dx}px,${Math.min(dy, 40)}px) rotate(${RM() ? 0 : dx / 18}deg)`;
    stamps().forEach(s => s.style.opacity = s.classList.contains(dir) ? Math.min(1, p * .9) : 0);
    const now = p >= 1 ? dir : null;
    if (now !== armed) { if (now) fx('tick'); armed = now; }
  });
  const up = e => {
    if (!down) return; down = false;
    const dt = Math.max(1, performance.now() - t0), vx = dx / dt, vy = dy / dt;
    if (!moved) { el.style.transform = ''; if (e.type === 'pointerup') flip(e.clientX, e.clientY); return; }
    if (flipped()) {
      const fling = Math.abs(vx) > .6 || vy < -.6;
      const dir = ((dy < -40 || vy < -.6) && -dy > Math.abs(dx)) ? 'u' : dx > 0 ? 'r' : 'l';
      if (armed || (fling && Math.hypot(dx, dy) > 40)) { if (S.hintsLeft > 0) { S.hintsLeft = 0; save(); } commit(armed || dir); return; }
    }
    armed = null; stamps().forEach(s => s.style.opacity = 0);
    el.style.transition = RM() ? 'transform 150ms ease' : 'transform 420ms cubic-bezier(.34,1.56,.64,1)'; el.style.transform = '';
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-say]'); if (!b || b.disabled) return;
    e.stopPropagation(); say(view(wordById(el.dataset.id)), b.dataset.say, b);
  });
  $('.front', el).addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); centreFlip(); } });
}
function centreFlip() { const r = R.cur.getBoundingClientRect(); flip(r.left + r.width / 2, r.top + r.height / 2); }

function onKey(e) {
  if (!R || R.ended || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest('input,textarea')) return;
  if (e.key === 'Escape') { e.preventDefault(); return quit(); }
  if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); if (!flipped()) centreFlip(); return; }
  const m = { ArrowRight: 'r', ArrowLeft: 'l', ArrowUp: 'u' }[e.key];
  if (m) { e.preventDefault(); if (flipped()) commit(m); else centreFlip(); return; }
  if ((e.key === 's' || e.key === 'S') && flipped()) { const b = $('.hear', R.cur); if (b) b.click(); }
}

function quit() {
  if (!R || R.ended) return;
  if (!R.firsts.length) { stopRound(); R.ended = true; finishRound(0); return R.onExit({ played: 0, kind: R.kind }); }
  end(true);
}

/* ---------- end screens ---------- */
function end(early) {
  stopRound(); R.ended = true;
  finishRound(R.firsts.length);
  const n = { r: 0, u: 0, l: 0 }; R.firsts.forEach(f => n[f.v]++);
  const strongW = R.strong.map(id => view(wordById(id)));
  const name = w => (w.a ? w.a + ' ' : '') + w.w;
  let title, lead, chips = [], gold = false;
  if (early) { title = `${R.firsts.length} ${R.firsts.length === 1 ? 'card' : 'cards'}, nicely done`; lead = 'Everything you answered is saved.'; }
  else if (strongW.length) { title = 'Tadá!'; gold = true; chips = strongW.map(name); lead = `${strongW.length} ${strongW.length === 1 ? 'word' : 'words'} turned strong`; }
  else {
    title = 'Good round';
    const close = [...new Map(R.firsts.filter(f => f.v !== 'l').map(f => [f.id, f])).values()].slice(0, 6).map(f => name(view(wordById(f.id))));
    chips = close; lead = close.length ? 'These are getting close:' : 'These words will be back soon.';
  }
  let scr = $('#end');
  if (!scr) { scr = document.createElement('section'); scr.id = 'end'; $('#app').insertBefore(scr, $('#toast')); }
  scr.className = 'screen end'; scr.hidden = true;
  const titleHTML = title === 'Tadá!' ? `<span class="tada">Tadá!</span>` : esc(title);
  scr.innerHTML = `
    <div class="scroll">
      <div class="stack-8"><h1 tabindex="-1">${titleHTML}</h1><p class="t-body">${esc(lead)}</p></div>
      ${chips.length ? `<div class="chips">${chips.map((c, k) => `<span class="pill-sun${gold ? '' : ' plain'}" style="animation-delay:${200 + k * 60}ms" lang="${S.active}" translate="no">${esc(c)}</span>`).join('')}</div>` : ''}
      <div class="tiles">${[['r', 'got it'], ['u', 'barely'], ['l', 'missed']].map(([v, t]) => `<div><b>${n[v]}</b><span class="t-label">${t}</span></div>`).join('')}</div>
      <div class="quilt" role="img" aria-label="Your ${R.total} cards as colours">${Array.from({ length: R.total }, (_, k) => { const f = R.firsts[k]; return `<i style="animation-delay:${400 + k * 20}ms;${f && f.v !== 'l' ? 'background:' + COLORS[f.color] : ''}"></i>`; }).join('')}</div>
    </div>
    <div class="foot">
      <button class="btn btn-ink" data-done>Done</button>
      ${early ? '' : '<button class="btn btn-white" data-again>One more round</button>'}
    </div>
    <p class="sr" aria-live="polite">${esc(title)}. ${esc(lead)} ${chips.map(esc).join(', ')}. ${n.r} got it, ${n.u} barely, ${n.l} missed.</p>`;
  const kind = R.kind, onExit = R.onExit, played = R.firsts.length;
  $('[data-done]', scr).onclick = () => onExit({ played, kind, early, again: false });
  const ag = $('[data-again]', scr); if (ag) ag.onclick = () => onExit({ played, kind, early, again: true });
  // Pink flood from the centre, then the end screen.
  const app = $('#app'), fl = document.createElement('div'); fl.className = 'endflood'; app.append(fl);
  const show = () => { $$('.screen').forEach(s => s.hidden = s !== scr); scr.classList.remove('enter'); void scr.offsetWidth; scr.classList.add('enter'); $('h1', scr).focus({ preventScroll: true }); fx(gold || !early ? 'end' : 'tap'); };
  if (RM()) { fl.remove(); show(); return; }
  fl.animate([{ clipPath: 'circle(0 at 50% 50%)' }, { clipPath: 'circle(150% at 50% 50%)' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' })
    .finished.then(() => { show(); fl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(() => fl.remove()); });
}
export const strongTotal = () => strongCount();
