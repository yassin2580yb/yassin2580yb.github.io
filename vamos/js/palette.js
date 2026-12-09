import { esc, icon } from './ui.js?v=1796809702';
import { can, isStaffRole } from './perms.js?v=1796809702';
import { NAV_DEF } from './nav.js?v=1796809702';

/* The page list comes from nav.js, so a page added there is searchable by its own name at once.
   WORDS only adds the words people actually type for each page, in English and Egyptian Arabic. */
const WORDS = {
  '/staff': ['dashboard', 'home', 'start', 'overview', 'الرئيسية', 'الرئيسيه', 'لوحة', 'البداية'],
  '/staff/sessions': ['sessions', 'session', 'classes', 'calendar', 'سيشن', 'سيشنات', 'حصص', 'الحصص', 'مواعيد'],
  '/staff/bookings': ['bookings', 'booking', 'booked', 'حجوزات', 'حجز', 'محجوز'],
  '/staff/attendance': ['requests', 'request', 'approve', 'approvals', 'confirmations', 'pending', 'اعتماد الطلبات', 'طلبات اللاعبين', 'طلبات', 'طلب', 'اعتماد', 'موافقة', 'موافقات', 'وافق', 'اقبل', 'تاكيدات', 'معلقة'],
  '/staff/player-attendance': ['attendance', 'who came', 'no show', 'حضور', 'غياب', 'حضر'],
  '/staff/review': ['review', 'fines', 'penalty', 'مراجعة', 'مراجعه', 'غرامة', 'غرامات', 'خصم'],
  '/staff/hours': ['working hours', 'hours', 'schedule', 'grid', 'free slots', 'availability', 'free', 'available', 'متاح', 'الفاضي', 'ساعات العمل', 'مواعيد العمل', 'الجدول', 'فاضي', 'فري', 'سلوت', 'مواعيد الكوتش', 'شغل'],
  '/staff/players': ['players', 'player', 'clients', 'members', 'لاعبين', 'لاعب', 'عملاء', 'عميل', 'اللاعبين'],
  '/staff/waiting': ['waiting list', 'waiting', 'queue', 'registration', 'قايمة الانتظار', 'قائمة الانتظار', 'انتظار', 'ليستة الانتظار', 'تسجيل', 'ريجيستريشن'],
  '/staff/options': ['request option', 'new option', 'idea', 'suggestion', 'wishlist', 'طلب جديد', 'عايز اضيف', 'فكرة', 'اقتراح', 'ناقص'],
  '/staff/payments': ['payments', 'payment', 'money', 'cash', 'instapay', 'مدفوعات', 'دفع', 'فلوس', 'تحصيل', 'كاش', 'انستاباي'],
  '/staff/player-packages': ['players and payments', 'packages', 'subscriptions', 'who paid', 'باكدج', 'باكدجات', 'اشتراكات', 'مين دفع', 'فلوس اللاعبين', 'باقات'],
  '/staff/profit': ['profit', 'net', 'revenue', 'ارباح', 'ربح', 'مكسب', 'صافي'],
  '/staff/coach-sessions': ['coach sessions', 'sessions per coach', 'سيشنات الكوتش', 'عدد سيشنات'],
  '/staff/payroll': ['payroll', 'salaries', 'coach pay', 'مرتبات', 'رواتب', 'حساب الكوتش'],
  '/staff/evaluations': ['evaluations', 'evaluation', 'assessment', 'تقييم', 'تقييمات'],
  '/staff/schedule': ['coach schedule', 'days off', 'blocked days', 'جدل الكوتش', 'جدول الكوتش', 'اجازات', 'اجازة', 'يوم راحة'],
  '/staff/team': ['team', 'staff', 'coaches', 'permissions', 'فريق', 'كوتشات', 'صلاحيات', 'الموظفين'],
  '/staff/packages': ['packages', 'prices', 'plans', 'باكدجات', 'اسعار', 'باقات', 'بلايين'],
  '/staff/courts': ['courts', 'court', 'ملاعب', 'ملعب'],
  '/staff/announcements': ['announcements', 'announcement', 'broadcast', 'اعلان', 'اعلانات', 'اشعار'],
  '/staff/audit': ['activity log', 'audit', 'history', 'سجل', 'لوج', 'التغييرات', 'تاريخ'],
  '/staff/settings': ['settings', 'prices', 'configuration', 'اعدادات', 'ضبط', 'اسعار'],
  '/staff/profile': ['my profile', 'my account', 'بروفايل', 'حسابي'],
};

/* Things you do inside a page rather than pages of their own. */
const ACTIONS = [
  { id: 'newsession', title: 'Create a session', where: 'Sessions › New session', hash: '#/staff/sessions', icon: 'plus', perm: 'sessions.manage', click: '#new', keys: ['new session', 'create session', 'add session', 'سيشن جديد', 'ضيف سيشن', 'اعمل سيشن'] },
  { id: 'bookplayer', title: 'Book a player into a session', where: 'Working hours › tap a slot › Book a player', hash: '#/staff/hours', icon: 'plus', perm: 'bookings.manage', keys: ['book a player', 'book player', 'add player to a session', 'احجز لاعب', 'ضيف لاعب في سيشن'] },
  { id: 'findplayer', title: 'Find a player', where: 'Players › search', hash: '#/staff/players', icon: 'users', perm: 'players.view', focus: '#q', keys: ['find player', 'search player', 'look up a player', 'دور على لاعب', 'ابحث عن لاعب', 'هات لاعب', 'لاعب اسمه'] },
  { id: 'recpay', title: 'Record a payment', where: 'Payments › Record cash payment', hash: '#/staff/payments', icon: 'plus', perm: 'payments.manage', click: '#manual', keys: ['record payment', 'record a payment', 'take payment', 'add payment', 'سجل دفعة', 'سجل دفعه', 'ضيف دفعة', 'دفع كاش', 'اخد فلوس', 'قبض'] },
  { id: 'debt', title: 'Record a session he owes', where: 'Payments › Session he owes', hash: '#/staff/payments', icon: 'plus', perm: 'payments.manage', click: '#debt', keys: ['owes', 'debt', 'unpaid session', 'session he took', 'مديون', 'عليه فلوس', 'واخد سيشن', 'دين'] },
  { id: 'addwait', title: 'Add a registration', where: 'Waiting list › Add a registration', hash: '#/staff/waiting', icon: 'plus', perm: 'players.view', click: '#add', keys: ['add registration', 'new registration', 'add to waiting list', 'ضيف ريجيستريشن', 'ضيف للانتظار', 'تسجيل جديد'] },
  { id: 'newpackage', title: 'Create a package', where: 'Packages › New package', hash: '#/staff/packages', icon: 'plus', perm: 'packages.manage', click: '#new', keys: ['new package', 'create package', 'add package', 'باكدج جديد', 'ضيف باكدج', 'باقة جديدة'] },
];

const titleize = (h) => {
  const s = String(h).split('/').pop().replace(/-/g, ' ');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : h;
};

const CAT = [
  ...NAV_DEF.map(([hash, label, icon, perm]) => ({
    id: hash, title: label, where: label, hash, icon, perm,
    keys: [label].concat(WORDS[hash] || []),
  })),
  ...ACTIONS,
];

const norm = (s) => String(s || '').toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();

const bigrams = (s) => { const o = []; for (let i = 0; i < s.length - 1; i++) o.push(s.slice(i, i + 2)); return o; };
const sim = (a, b) => {
  const A = bigrams(a); const B = new Set(bigrams(b));
  if (!A.length || !B.size) return 0;
  let hit = 0; A.forEach((x) => { if (B.has(x)) hit++; });
  return (2 * hit) / (A.length + B.size);
};

const STOP = new Set(['the', 'a', 'an', 'to', 'for', 'me', 'my', 'open', 'show', 'where', 'is', 'please', 'of', 'in', 'on',
  'i', 'want', 'need', 'go', 'take', 'get',
  'الشهر', 'ده', 'دي', 'دا', 'عايز', 'عاوز', 'افتح', 'وريني', 'فين', 'ازاي', 'لو', 'سمحت', 'يا', 'علي', 'على', 'من', 'في',
  'عشان', 'انا', 'محتاج', 'عندي', 'كام', 'ايه', 'هو', 'هي']);
const cut = (w) => String(w).replace(/^ال/, '');

function score(q, e) {
  const nq = norm(q);
  if (!nq) return 0;
  const keys = e.keys.map(norm).concat([norm(e.title), norm(e.where)]);
  const toks = nq.split(' ').filter((t) => t && !STOP.has(t)).map(cut);
  let s = 0;
  const nqc = nq.split(' ').filter((t) => !STOP.has(t)).map(cut).join(' ');
  keys.forEach((k) => {
    const kc = k.split(' ').map(cut).join(' ');
    if (kc === nqc || k === nq) s = Math.max(s, 100);
    else if (kc.startsWith(nqc) || k.startsWith(nq)) s = Math.max(s, 70);
    else if (kc.includes(nqc) || k.includes(nq)) s = Math.max(s, 55);
  });
  toks.forEach((t) => {
    let best = 0;
    keys.forEach((k) => {
      const words = k.split(' ').map(cut);
      if (words.includes(t)) best = Math.max(best, 30);
      else if (words.some((w) => w.includes(t) || t.includes(w))) best = Math.max(best, 18);
      else if (t.length >= 3 && words.some((w) => w.startsWith(t.slice(0, 3)))) best = Math.max(best, 8);
    });
    s += best;
  });
  return s;
}

const USED = 'vamos_palette_used';
const usedMap = () => { try { return JSON.parse(localStorage.getItem(USED) || '{}'); } catch { return {}; } };
const bump = (id) => { const m = usedMap(); m[id] = (m[id] || 0) + 1; try { localStorage.setItem(USED, JSON.stringify(m)); } catch {} };
const allowed = () => CAT.filter((e) => !e.perm || can(e.perm));

function flash(el) {
  if (!el) return;
  const old = el.style.boxShadow;
  try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch {}
  el.style.transition = 'box-shadow .25s';
  el.style.boxShadow = '0 0 0 3px var(--accent)';
  setTimeout(() => { el.style.boxShadow = old; }, 1600);
}

function jump(e) {
  bump(e.id);
  const sel = e.click || e.focus;
  if (e.hash && location.hash !== e.hash) location.hash = e.hash;
  else if (e.hash) window.dispatchEvent(new CustomEvent('vamos-refresh'));
  if (!sel) return;
  let tries = 0;
  const t = setInterval(() => {
    const el = document.querySelector(sel);
    if (el) {
      clearInterval(t);
      if (e.focus) { try { el.focus({ preventScroll: true }); } catch {} flash(el); }
      if (e.click) { try { el.click(); } catch {} }
      return;
    }
    if (++tries > 30) clearInterval(t);
  }, 120);
}

let open = false;
let overlay = null;

export function openPalette(prefill = '') {
  if (!isStaffRole() || open) return;
  open = true;
  overlay = document.createElement('div');
  overlay.id = 'vamos-palette';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:min(12vh,110px) 14px 14px;background:rgba(4,10,14,.62);backdrop-filter:blur(6px)';
  overlay.innerHTML = `
    <div style="width:min(620px,100%);background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5)">
      <div class="row" style="gap:10px;padding:14px 16px;border-bottom:1px solid var(--line);align-items:center">
        <span style="color:var(--accent);display:flex">${icon('spark', 19)}</span>
        <input id="pal-in" autocomplete="off" spellcheck="false" placeholder="What do you want to do? اكتب بالعربي أو بالإنجليزي"
          style="flex:1;border:0;background:transparent;outline:none;font-size:16px;padding:4px 0;color:inherit">
        <span class="tiny muted" style="white-space:nowrap">Esc</span>
      </div>
      <div id="pal-list" style="max-height:min(58vh,440px);overflow:auto;padding:6px"></div>
      <div class="tiny muted" style="padding:8px 16px 12px;border-top:1px solid var(--line)">↑ ↓ to move, Enter to open</div>
    </div>`;
  document.body.appendChild(overlay);
  const input = overlay.querySelector('#pal-in');
  const list = overlay.querySelector('#pal-list');
  let rows = [];
  let idx = 0;

  const mark = () => {
    list.querySelectorAll('[data-i]').forEach((b) => { b.style.background = Number(b.dataset.i) === idx ? 'rgba(94,169,200,.16)' : 'transparent'; });
  };

  const paint = () => {
    const q = input.value.trim();
    let out; let note = '';
    if (!q) {
      const used = usedMap();
      const top = Object.entries(used).sort((a, b) => b[1] - a[1]).map(([id]) => allowed().find((e) => e.id === id)).filter(Boolean);
      const base = ['requests', 'hours', 'recpay', 'players', 'pkgpay', 'waiting'].map((id) => allowed().find((e) => e.id === id)).filter(Boolean);
      out = top.concat(base.filter((e) => !top.some((x) => x.id === e.id))).slice(0, 6);
      note = top.length ? 'Where you usually go' : 'Start here';
    } else {
      out = allowed().map((e) => ({ e, s: score(q, e) })).filter((x) => x.s >= 20).sort((a, b) => b.s - a.s).slice(0, 8).map((x) => x.e);
      if (!out.length) {
        out = allowed().map((e) => ({ e, s: Math.max(sim(norm(q), norm(e.title)), ...e.keys.map((k) => sim(norm(q), norm(k)))) }))
          .sort((a, b) => b.s - a.s).slice(0, 3).map((x) => x.e);
        note = 'I do not know that one. Closest things:';
      }
    }
    rows = out;
    idx = 0;
    list.innerHTML = `
      ${note ? `<div class="tiny muted" style="padding:8px 10px 6px">${esc(note)}</div>` : ''}
      ${rows.length ? rows.map((e, i) => `<button data-i="${i}" style="display:flex;width:100%;gap:12px;align-items:center;text-align:left;padding:10px 12px;border:0;border-radius:12px;background:${i === idx ? 'rgba(94,169,200,.16)' : 'transparent'};color:inherit;cursor:pointer">
          <span style="color:var(--accent);display:flex">${icon(e.icon || 'right', 17)}</span>
          <span style="flex:1;min-width:0"><b style="display:block;font-size:14.5px">${esc(e.title)}</b>
            <span class="tiny muted">${esc(e.where)}</span></span>
          <span class="tiny muted">↵</span></button>`).join('') : `<div class="empty" style="padding:18px"><b>Nothing found</b>Try "سيشن", "دفع", "waiting list" or "working hours".</div>`}`;
    list.querySelectorAll('[data-i]').forEach((b) => {
      b.onclick = () => close(rows[Number(b.dataset.i)]);
      b.onmouseenter = () => { idx = Number(b.dataset.i); mark(); };
    });
  };

  const close = (pick) => {
    open = false;
    if (overlay) overlay.remove();
    overlay = null;
    if (pick) jump(pick);
  };

  input.oninput = paint;
  input.onkeydown = (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); close(null); }
    else if (ev.key === 'ArrowDown') { ev.preventDefault(); idx = Math.min(idx + 1, rows.length - 1); mark(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); idx = Math.max(idx - 1, 0); mark(); }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (rows[idx]) close(rows[idx]); }
  };
  overlay.addEventListener('mousedown', (ev) => { if (ev.target === overlay) close(null); });
  paint();
  setTimeout(() => input.focus(), 30);
  if (prefill) { input.value = prefill; paint(); }
}

export function wirePalette() {
  document.addEventListener('keydown', (ev) => {
    const k = String(ev.key || '').toLowerCase();
    if ((ev.metaKey || ev.ctrlKey) && k === 'k') { ev.preventDefault(); openPalette(); return; }
    if (k === 'escape' && open) { open = false; if (overlay) overlay.remove(); overlay = null; return; }
    const tgt = ev.target || {};
    const typing = /^(input|textarea|select)$/i.test(tgt.tagName || '') || tgt.isContentEditable;
    if (k === '/' && !typing && !open && isStaffRole()) { ev.preventDefault(); openPalette(); }
  });
}
