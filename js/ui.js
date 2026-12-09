// Tadá · small UI helpers: escaping, icons, flags, toast, sheets.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// One drawn icon set: 24px, 2px stroke, round caps.
const P = {
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  wave: '<path d="M4 14c3-5 5-5 8 0s5 5 8 0"/>',
  x: '<path d="M7 7l10 10M17 7L7 17"/>',
  play: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  words: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  flag: '<path d="M5 21V4h12l-2 4 2 4H5"/>',
};
export const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
export const VICON = { r: 'check', u: 'wave', l: 'x' };
export const VWORD = { r: 'Knew it', u: 'Almost', l: 'Not yet' };
export const vbadge = v => `<span class="vbadge ${v}">${icon(VICON[v])}</span>`;

// Our own flags, simplified (no emoji). Mexico gets its emblem so it never reads as Italy.
let fid = 0;
export function flag(code, w = 32) {
  const h = Math.round(w * 22 / 32), id = 'fc' + (fid++);
  const bands = {
    es: [['#C60B1E', 0, 5.5], ['#FFC400', 5.5, 16.5], ['#C60B1E', 16.5, 22]],
    de: [['#15122B', 0, 7.33], ['#DD0000', 7.33, 14.67], ['#FFCC00', 14.67, 22]],
  };
  const vbands = { it: ['#009246', '#FFFFFF', '#CE2B37'] };
  let body;
  if (code === 'mx') body = '<rect width="10.67" height="22" fill="#006847"/><rect x="10.67" width="10.67" height="22" fill="#fff"/><rect x="21.33" width="10.67" height="22" fill="#CE1126"/><circle cx="16" cy="10.5" r="2.6" fill="#8C5A2B"/><path d="M13.2 13.2q2.8 2 5.6 0" stroke="#3E8B3A" stroke-width="1.3" fill="none" stroke-linecap="round"/>';
  else if (vbands[code]) body = vbands[code].map((c, i) => `<rect x="${i * 10.67}" width="10.67" height="22" fill="${c}"/>`).join('');
  else body = bands[code].map(([c, a, b]) => `<rect y="${a}" width="32" height="${b - a}" fill="${c}"/>`).join('');
  return `<svg class="flag" width="${w}" height="${h}" viewBox="0 0 32 22" aria-hidden="true"><clipPath id="${id}"><rect width="32" height="22" rx="4"/></clipPath><g clip-path="url(#${id})">${body}</g></svg>`;
}

let tt;
export function toast(text) {
  const n = $('#toast'); n.textContent = text; n.classList.add('show');
  clearTimeout(tt); tt = setTimeout(() => n.classList.remove('show'), 2600);
}

// Bottom sheet with focus kept inside, Esc to close, focus returned to the opener.
let sheetState = null;
export function openSheet(title, html, onMount) {
  closeSheet(true);
  const app = $('#app'), opener = document.activeElement;
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-labelledby', 'sh-title');
  sh.innerHTML = `<div class="grab" aria-hidden="true"></div><div class="sh-top"><h2 class="t-title" id="sh-title">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div><div class="scroll">${html}</div>`;
  app.append(scrim, sh);
  $$('.screen:not([hidden])').forEach(s => s.inert = true);
  requestAnimationFrame(() => { scrim.classList.add('open'); sh.classList.add('open'); });
  const onKey = e => {
    if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); }
    if (e.key === 'Tab') {
      const f = $$('button:not([disabled]),input,textarea,a[href]', sh); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  };
  document.addEventListener('keydown', onKey, true);
  scrim.addEventListener('click', () => closeSheet());
  sh.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
  sheetState = { scrim, sh, onKey, opener };
  if (onMount) onMount(sh);
  setTimeout(() => ($('[data-autofocus]', sh) || $('[data-close]', sh)).focus({ preventScroll: true }), 50);
  return sh;
}
export function closeSheet(instant) {
  if (!sheetState) return;
  const { scrim, sh, onKey, opener } = sheetState; sheetState = null;
  document.removeEventListener('keydown', onKey, true);
  $$('.screen').forEach(s => s.inert = false);
  if (instant) { scrim.remove(); sh.remove(); return; }
  scrim.classList.remove('open'); sh.classList.remove('open');
  setTimeout(() => { scrim.remove(); sh.remove(); }, 260);
  if (opener && opener.isConnected) opener.focus({ preventScroll: true });
}
export const sheetOpen = () => !!sheetState;
