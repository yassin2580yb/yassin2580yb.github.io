const ICONS = {
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4-4"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  wallet:'<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H19a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 17.5z"/><path d="M3 9h18"/><circle cx="16.5" cy="14" r="1.2"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  bell:'<path d="M18 8a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M17.5 20a6 6 0 0 0-2-4.5"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  megaphone:'<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 8a5 5 0 0 1 0 8"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  card:'<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19"/>',
  logout:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  check:'<path d="M4 12.5 9.5 18 20 6.5"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  pin:'<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
  instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/>',
  whatsapp:'<path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.5L3.5 20.5l1.4-4.2A8.5 8.5 0 1 1 20.5 11.7z"/><path d="M8.5 9c0 3 2.5 5.5 5.5 5.5.6 0 1.2-.6 1.2-1.2l-1.6-.8-.9.9a5 5 0 0 1-2.1-2.1l.9-.9-.8-1.6c-.6 0-1.2.6-1.2 1.2z" fill="currentColor" stroke="none"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4H6.5A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9"/>',
  trash:'<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9L17.5 7"/>',
  edit:'<path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16z"/>',
  right:'<path d="M9 5l7 7-7 7"/>',
  left:'<path d="M15 5l-7 7 7 7"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  star:'<path d="m12 3.5 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 10l6.1-.9z"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  ball:'<circle cx="12" cy="12" r="9"/><path d="M12 3c3 4 3 14 0 18M3 12c4-3 14-3 18 0"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  money:'<path d="M12 3v18M16.5 7.5A4 4 0 0 0 13 5.5h-2a3.5 3.5 0 0 0 0 7h2a3.5 3.5 0 0 1 0 7h-2a4 4 0 0 1-3.5-2"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  phone:'<path d="M6 3h4l1.5 5-2.5 1.5a12 12 0 0 0 5.5 5.5L16 12.5 21 14v4a2 2 0 0 1-2.2 2A17 17 0 0 1 4 5.2 2 2 0 0 1 6 3z"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-13.7-5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 13.7 5L20 16"/><path d="M20 20v-4h-4"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
  fire:'<path d="M12 21c4 0 6-2.5 6-5.5 0-4-4-5-3-9-3 1-4 3-4 5 0-2-2-3-2-3-1 1.5-3 3.5-3 7C6 18.5 8 21 12 21z"/>',
  sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>',
  moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  snow:'<path d="M12 2v20M4 6l16 12M20 6 4 18M12 6l-2.5-2M12 6l2.5-2M12 18l-2.5 2M12 18l2.5 2"/>'
};
export const icon = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const TZ = 'Africa/Cairo';
const d = (ts) => new Date(ts);
export const fmtDay = (ts) => d(ts).toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' });
export const fmtDayLong = (ts) => d(ts).toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
export const fmtTime = (ts) => d(ts).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
export const fmtDT = (ts) => `${fmtDay(ts)} · ${fmtTime(ts)}`;
export const dayKey = (ts) => d(ts).toLocaleDateString('en-CA', { timeZone: TZ });
export const dnum = (ts) => d(ts).toLocaleDateString('en-GB', { timeZone: TZ, day: '2-digit' });
export const dmon = (ts) => d(ts).toLocaleDateString('en-GB', { timeZone: TZ, month: 'short' });
export const dow = (ts) => d(ts).toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'short' });
export const money = (n) => (Math.round(Number(n || 0) * 100) / 100).toLocaleString('en-US');
export const initials = (n) => (String(n || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('') || '?').toUpperCase();
export function rel(ts) {
  const diff = (new Date(ts).getTime() - Date.now()) / 1000, a = Math.abs(diff);
  const f = (v, u) => `${Math.round(v)}${u}`;
  let s = a < 60 ? 'now' : a < 3600 ? f(a / 60, 'm') : a < 86400 ? f(a / 3600, 'h') : f(a / 86400, 'd');
  return s === 'now' ? s : diff > 0 ? `in ${s}` : `${s} ago`;
}
export function toast(msg, kind = '') {
  const box = $('#toasts'); if (!box) return;
  const t = el(`<div class="toast ${kind}">${esc(msg)}</div>`);
  box.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; t.style.transition = 'all .3s'; setTimeout(() => t.remove(), 320); }, 3400);
}
export function openModal({ title = '', hint = '', body = '', actions = [], wide = false }) {
  const root = $('#modal-root');
  const node = el(`<div class="modal"><div class="scrim"></div><div class="box" ${wide ? 'style="width:min(760px,100%)"' : ''}>
    <div class="between" style="align-items:flex-start"><div><h3>${esc(title)}</h3>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}</div>
    <button class="iconbtn" data-x>${icon('x', 18)}</button></div>
    <div data-body>${body}</div><div data-acts class="row" style="justify-content:flex-end;margin-top:18px;flex-wrap:wrap"></div></div></div>`);
  const close = () => node.remove();
  node.querySelector('[data-x]').onclick = close;
  node.querySelector('.scrim').onclick = close;
  const acts = node.querySelector('[data-acts]');
  if (!actions.length) acts.remove();
  actions.forEach((a) => {
    const b = el(`<button class="btn ${a.cls || ''}">${esc(a.label)}</button>`);
    b.onclick = async () => { try { const r = a.onClick ? await a.onClick(node, close) : null; if (r !== false) close(); } catch (e) { toast(e.message || 'Something went wrong', 'bad'); } };
    acts.appendChild(b);
  });
  root.appendChild(node);
  return { node, close, body: node.querySelector('[data-body]') };
}
export async function confirmBox(title, msg, label = 'Confirm', cls = 'lime') {
  return new Promise((res) => {
    const m = openModal({ title, hint: msg, actions: [
      { label: 'Cancel', cls: 'ghost', onClick: () => res(false) },
      { label, cls, onClick: () => res(true) },
    ] });
    m.node.querySelector('.scrim').addEventListener('click', () => res(false));
  });
}
export function reveal(root = document) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  $$('.reveal', root).forEach((n) => io.observe(n));
  return io;
}
export function copyText(txt) {
  const done = () => toast('Copied', 'good');
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt).then(done);
  const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch { toast('Copy failed, select it manually', 'bad'); }
  ta.remove();
}
export const go = (hash) => { location.hash = hash; };
export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

/* Cairo wall-clock <-> ISO helpers (Egypt DST aware) */
function cairoOffsetMinutes(date) {
  const s = date.toLocaleString('en-US', { timeZone: TZ, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const [mo, da, yr, hh, mi, ss] = s.split(/[\/,\s:]+/).filter(Boolean);
  const asUTC = Date.UTC(+yr, +mo - 1, +da, +hh % 24, +mi, +ss);
  return (asUTC - date.getTime()) / 60000;
}
export function cairoISO(dateStr, timeStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = (timeStr || '00:00').split(':').map(Number);
  let t = Date.UTC(y, m - 1, d, hh, mm);
  for (let i = 0; i < 2; i++) t = Date.UTC(y, m - 1, d, hh, mm) - cairoOffsetMinutes(new Date(t)) * 60000;
  return new Date(t).toISOString();
}
export const todayStr = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
export const hhmm = (ts) => new Date(ts).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
export const hhmm12 = (ts) => new Date(ts).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
export const hmparts = (ts) => {
  const s = new Date(ts).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  const m = s.match(/^(\d+:\d+)\s*([AP]M)$/i);
  return { t: m ? m[1] : s, ap: m ? m[2].toUpperCase() : '' };
};

/* theme: the app has a light mode; the public landing stays dark */
export const themeOn = () => document.documentElement.dataset.theme === 'light';
export function applyTheme(light) {
  if (light) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('vamos-theme', light ? 'light' : 'dark'); } catch {}
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', light ? '#eef2f6' : '#0b0f14');
  window.dispatchEvent(new CustomEvent('vamos-theme', { detail: { light } }));
}
export function toggleTheme() { applyTheme(!themeOn()); return themeOn(); }

/* Search over a player picker. nameKey folds case and accents so "sheh" finds "Shehata". */
export const nameKey = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

/* Turn a <select> of players into a search box plus a tap list. The select keeps the chosen
   value, so the form code that reads it does not change. */
export function searchSelect(sel, { placeholder = 'Search by name', empty = 'Nobody matches that name.' } = {}) {
  if (!sel || sel.dataset.srch) return sel;
  const opts = [...sel.options].filter((o) => o.value);
  if (opts.length < 2) return sel;
  sel.dataset.srch = '1';
  const box = document.createElement('div');
  box.innerHTML = `<input class="inp" type="search" placeholder="${esc(placeholder)}" autocomplete="off" style="margin-bottom:6px">
    <div class="slist" style="max-height:190px;overflow:auto"></div>`;
  sel.style.display = 'none';
  sel.parentNode.insertBefore(box, sel.nextSibling);
  const input = box.querySelector('input');
  const list = box.querySelector('.slist');
  const paint = () => {
    const q = nameKey(input.value);
    const hit = opts.filter((o) => !q || nameKey(o.textContent + ' ' + (o.dataset.q || '')).includes(q));
    list.innerHTML = hit.length
      ? hit.map((o) => `<button type="button" class="btn sm ${o.value === sel.value ? 'lime' : 'ghost'}" data-v="${o.value}" style="width:100%;justify-content:flex-start;margin-bottom:4px;text-align:left">${esc(o.textContent)}</button>`).join('')
      : `<p class="tiny muted" style="margin:0">${esc(empty)}</p>`;
    list.querySelectorAll('[data-v]').forEach((b) => {
      b.onclick = () => { sel.value = b.dataset.v; sel.dispatchEvent(new Event('change', { bubbles: true })); paint(); };
    });
  };
  input.oninput = paint;
  paint();
  return sel;
}

/* Same search box, over a list of rows (checkbox pickers). */
export function searchRows(input, rows, empty = 'Nobody matches that name.') {
  if (!input) return;
  const paint = () => {
    const q = nameKey(input.value);
    let n = 0;
    rows.forEach((r) => { const hit = !q || r.querySelector('input:checked') || nameKey(r.textContent).includes(q); r.style.display = hit ? '' : 'none'; if (hit) n++; });
    const note = input.parentNode.querySelector('.snote');
    if (note) note.textContent = n ? '' : empty;
  };
  input.oninput = paint;
  paint();
}
