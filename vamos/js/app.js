import { sb, state, boot, loadMe, signOut, unreadCount, loadSettings } from './db.js?v=1796858904';
import { $, esc, icon, toast, openModal, go, initials, rel, fmtDay, themeOn, toggleTheme } from './ui.js?v=1796858904';
import * as P from './player.js?v=1796858904';
import * as S from './staff.js?v=1796858904';
import * as NS from './notifysettings.js?v=1796858904';
import { landing } from './landing.js?v=1796858904';
import { login, signup, pending } from './auth.js?v=1796858904';
import { welcome } from './onboard.js?v=1796858904';
import { passkeyCardHTML, wirePasskeyCard } from './security.js?v=1796858904';
import { detect, foreground } from './push.js?v=1796858904';
import { loadPerms, can, canAny, roleOf, isStaffRole } from './perms.js?v=1796858904';
import * as T from './team.js?v=1796858904';
import * as C from './coach.js?v=1796858904';
import { playerDetail } from './records.js?v=1796858904';
import { setPasswordPage } from './auth.js?v=1796858904';
import { hoursPage } from './hours.js?v=1796858904';
import { waitingPage } from './waiting.js?v=1796858904';
import { openPalette, wirePalette } from './palette.js?v=1796858904';
import { NAV_DEF } from './nav.js?v=1796858904';
import { optionsPage } from './options.js?v=1796858904';
import { gateScreen, gateUnlocked } from './gate.js?v=1796858904';
import { WAITLIST_GATE, INSTALL_STEP } from './config.js?v=1796858904';
import { introStep, installScreen, notifyScreen } from './intro.js?v=1796858904';

const PLAYER_NAV = [
  ['/app', 'Home', 'home'], ['/app/slots', 'Book a slot', 'calendar'], ['/app/sessions', 'My sessions', 'list'],
  ['/app/pay', 'Payments', 'money'], ['/app/progress', 'Progress', 'chart'],
  ['/app/notifications', 'Notifications', 'bell'], ['/app/profile', 'Profile', 'user'],
];

const PAGES = {
  '/app': P.home, '/app/slots': P.slots, '/app/sessions': P.sessions, '/app/pay': P.pay,
  '/app/progress': P.progress, '/app/notifications': P.notifications, '/app/profile': P.profile,
  '/staff': () => (roleOf() === 'coach' ? C.coachHome() : S.dash()),
  '/staff/sessions': S.sessionsPage, '/staff/bookings': S.bookingsPage, '/staff/attendance': S.attendancePage, '/staff/player-attendance': S.playerAttendancePage,
  '/staff/players': S.playersPage, '/staff/payments': S.paymentsPage, '/staff/payroll': S.payrollPage, '/staff/review': S.reviewPage, '/staff/player-packages': S.playerPackagesPage, '/staff/profit': S.profitPage, '/staff/coach-sessions': S.coachSessionsPage, '/staff/evaluations': S.evalsPage,
  '/staff/packages': S.packagesPage, '/staff/courts': S.courtsPage, '/staff/announcements': S.announcePage,
  '/staff/settings': S.settingsPage, '/staff/notify-settings': NS.notifySettingsPage, '/staff/team': T.teamPage, '/staff/schedule': T.schedulePage,
  '/staff/audit': T.auditPage, '/staff/hours': hoursPage, '/staff/waiting': waitingPage, '/staff/options': optionsPage, '/set-password': setPasswordPage,
  '/staff/notifications': P.notifications, '/staff/profile': C.profilePage,
};
const PAGE_PERM = {
  '/staff/sessions': 'sessions.view', '/staff/bookings': 'bookings.view', '/staff/attendance': 'bookings.manage', '/staff/player-attendance': 'bookings.manage', '/staff/players': 'players.view',
  '/staff/payments': 'payments.view', '/staff/review': 'payments.view', '/staff/payroll': 'payments.view', '/staff/player-packages': 'payments.view', '/staff/profit': 'payments.view', '/staff/coach-sessions': 'payments.view', '/staff/evaluations': 'evals.write', '/staff/packages': 'packages.manage',
  '/staff/courts': 'sessions.manage', '/staff/announcements': 'announcements.manage', '/staff/settings': 'settings.manage', '/staff/notify-settings': 'settings.manage',
  '/staff/team': 'staff.manage', '/staff/schedule': 'sessions.assign', '/staff/audit': 'audit.view',
  '/staff/hours': 'bookings.manage', '/staff/waiting': 'players.view', '/staff/options': 'settings.manage',
};
// headers painted the instant a tab is tapped, before its data arrives
const TITLES = {
  '/app': 'Home', '/app/slots': 'Free slots', '/app/sessions': 'My sessions', '/app/pay': 'Payments',
  '/app/progress': 'My progress', '/app/notifications': 'Notifications', '/app/profile': 'Profile',
  '/staff': 'Dashboard', '/staff/sessions': 'Sessions', '/staff/bookings': 'Bookings', '/staff/attendance': 'Requests', '/staff/player-attendance': 'Attendance by player', '/staff/players': 'Players',
  '/staff/payments': 'Payments', '/staff/review': 'Review', '/staff/payroll': 'Payroll', '/staff/player-packages': 'Players & payments', '/staff/profit': 'Profit', '/staff/coach-sessions': 'Coach sessions', '/staff/evaluations': 'Evaluations', '/staff/plans': 'Training plans',
  '/staff/schedule': 'Coach schedule', '/staff/team': 'Team', '/staff/packages': 'Packages', '/staff/courts': 'Courts',
  '/staff/announcements': 'Announcements', '/staff/audit': 'Activity log', '/staff/settings': 'Settings', '/staff/notify-settings': 'Notification settings',
  '/staff/hours': 'Working hours', '/staff/waiting': 'Waiting list', '/staff/options': 'Request new option',
  '/staff/notifications': 'Notifications',
};

let mounted = null;
let channel = null;
let lastRaw = null;

function cleanup() {
  if (mounted && mounted._cleanup) { try { mounted._cleanup(); } catch {} }
  mounted = null;
}

let seq = 0;
async function route() {
  const my = ++seq;
  const raw = location.hash.slice(1) || '/';
  if (raw && !raw.startsWith('/')) {
    const target = document.getElementById(raw.replace(/^#/, ''));
    if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  }
  const [path, qs = ''] = raw.split('?');
  const params = new URLSearchParams(qs);
  const app = $('#app');
  if (raw !== lastRaw) { closeDrawer(); lastRaw = raw; }

  // the waiting-list gate sits in front of everything until the switch is turned off.
  // once it is up, a refresh must not repaint it: that would wipe what the visitor typed.
  const gateOn = WAITLIST_GATE && !gateUnlocked();
  document.documentElement.classList.toggle('gate-on', gateOn);
  if (gateOn) {
    const step = INSTALL_STEP ? introStep() : null;
    const kind = step || 'gate';
    if (mounted && mounted._gateKind === kind) { return; }
    cleanup();
    app.innerHTML = '';
    mounted = step === 'install' ? installScreen() : step === 'notify' ? notifyScreen() : gateScreen();
    mounted._gateKind = kind;
    app.appendChild(mounted);
    window.scrollTo(0, 0);
    return;
  }

  cleanup();
  app.innerHTML = '';

  if (path === '/' || path === '') {
    const node = await landing();
    if (my !== seq) return;
    mounted = node; app.appendChild(node); window.scrollTo(0, 0); return;
  }
  if (path === '/login') { mounted = login(params); app.appendChild(mounted); window.scrollTo(0, 0); return; }
  if (path === '/signup') { mounted = signup(); app.appendChild(mounted); window.scrollTo(0, 0); return; }

  if (!state.session) { location.replace('#/login?next=' + encodeURIComponent(raw)); return; }
  if (!state.me) await loadMe();
  if (!state.me) { location.replace('#/login'); return; }
  await loadPerms();
  if (path === '/set-password') { mounted = setPasswordPage(); app.appendChild(mounted); window.scrollTo(0, 0); return; }
  if (state.me.must_change_password && path !== '/set-password' && !path.startsWith('/app/profile')) { location.replace('#/set-password'); return; }

  const isStaffRoute = path.startsWith('/staff');
  const role = state.me.role;
  const staffish = isStaffRole();

  if (state.me.status === 'pending' && role !== 'admin') { mounted = pending(); app.appendChild(mounted); return; }
  if (state.me.archived_at) {
    app.innerHTML = `<div style="min-height:100svh;display:grid;place-items:center;padding:24px;text-align:center">
      <div><div class="disp" style="font-size:44px">Membership ended</div><p class="muted" style="max-width:360px;margin:12px auto 22px">Your account is no longer active with the academy and your upcoming sessions were cancelled. If you come back, the academy can restore your account. Your sessions are not held for you, so check My sessions after you return.</p>
      <button class="btn ghost" id="o">Sign out</button></div></div>`;
    app.querySelector('#o').onclick = async () => { await signOut(); go('#/'); };
    return;
  }
  if (state.me.status === 'suspended') {
    app.innerHTML = `<div style="min-height:100svh;display:grid;place-items:center;padding:24px;text-align:center">
      <div><div class="disp" style="font-size:44px">Account paused</div><p class="muted" style="max-width:360px;margin:12px auto 22px">Your account is suspended. Talk to the academy to sort it out.</p>
      <button class="btn ghost" id="o">Sign out</button></div></div>`;
    app.querySelector('#o').onclick = async () => { await signOut(); go('#/'); };
    return;
  }
  if (state.me.status === 'frozen' && !['/app/profile', '/app/notifications'].includes(path)) {
    app.innerHTML = `<div style="min-height:100svh;display:grid;place-items:center;padding:24px;text-align:center">
      <div><div class="disp" style="font-size:44px">Frozen</div>
      <p class="muted" style="max-width:380px;margin:12px auto 8px">Your account is frozen, so you are off the schedule. Your sessions and your balance stay in your account, exactly as they were. Come back whenever you want and they are waiting for you.</p>
      <p class="tiny muted" style="max-width:380px;margin:0 auto 20px">If you would rather have your money back instead of sessions, ask the academy for a refund.</p>
      <div class="row" style="gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn lime" id="back">I want to come back</button><a class="btn ghost" href="#/app/profile">My account</a></div></div></div>`;
    const b = app.querySelector('#back');
    b.onclick = async () => {
      b.disabled = true;
      try { await sb.rpc('request_return'); b.textContent = 'Request sent'; toast('The academy knows you want to come back.', 'good'); }
      catch (e) { toast(e.message, 'bad'); b.disabled = false; }
    };
    return;
  }
  if (path === '/welcome') { mounted = welcome(); app.appendChild(mounted); window.scrollTo(0, 0); return; }
  if (!state.me.onboarded_at && (path.startsWith('/app') || path.startsWith('/staff'))) { location.replace('#/welcome'); return; }
  if (isStaffRoute && !staffish) { location.replace('#/app'); return; }
  if (path === '/staff' && role === 'player') { location.replace('#/app'); return; }
  if (path.startsWith('/app') && staffish && !path.startsWith('/app/profile')) { location.replace('#/staff'); return; }

  let page = PAGES[path];
  let arg = params;
  const mS = path.match(/^\/staff\/session\/([0-9a-fA-F-]{36})$/);
  const mP = path.match(/^\/staff\/player\/([0-9a-fA-F-]{36})$/);
  if (!page && mS) { page = C.sessionDetail; arg = { id: mS[1] }; }
  if (!page && mP) { page = playerDetail; arg = { id: mP[1] }; }
  if (!page) { location.replace(staffish ? '#/staff' : '#/app'); return; }
  const need = PAGE_PERM[path];
  if (need && !can(need)) { toast('You do not have access to that', 'bad'); location.replace('#/staff'); return; }

  // paint the shell + a skeleton at once: the header never blanks out between tabs
  const skTitle = path === '/staff' ? (roleOf() === 'coach' ? 'My day' : 'Dashboard')
    : path === '/app' ? `Hey, ${(state.me.full_name || '').trim().split(/\s+/)[0] || 'there'}`
    : (TITLES[path] || '');
  const shell = mountShell(app, { title: skTitle, sub: null, node: skeleton() }, path);
  window.scrollTo(0, 0);
  let res;
  try { res = await page(arg); }
  catch (e) {
    if (my !== seq) return;
    console.error(e);
    shell.setContent(`<div class="empty"><b>Could not load this page</b>${esc(e.message || '')}</div>`);
    return;
  }
  if (my !== seq) return;
  shell.update(res);
  unreadCount().then(paintBell);
}

function navFor() {
  if (state.me.role === 'player') return PLAYER_NAV;
  const items = NAV_DEF.filter(([, , , perm, hidden]) => !hidden && (!perm || can(perm)));
  const seen = new Set(items.map(([h]) => h));
  return items.map(([h, l, i]) => [h, l, i]);
}

function mountShell(app, { title, sub, node }, path) {
  // a second shell must never stack under the first: any mount replaces the whole app area
  app.innerHTML = '';
  const nav = navFor();
  const me = state.me;
  const shell = document.createElement('div');
  shell.className = 'shell';
  shell.innerHTML = `
    <aside class="side">
      <a class="brand" href="#${state.me.role === 'player' ? '/app' : '/staff'}"><img src="img/logo.png" alt="Vamos"></a>
      ${isStaffRole() ? `<button class="nav" id="palbtn" style="width:100%;background:transparent;border:0;cursor:pointer;text-align:left">${icon('spark', 18)}<span>Search</span><span class="tiny muted" style="margin-left:auto;opacity:.6">⌘K</span></button>` : ''}
      ${nav.map(([h, l, i]) => `<a class="nav ${path === h ? 'on' : ''}" href="#${h}">${icon(i, 18)}<span>${l}</span>${h === '/app/notifications' ? '<span class="badge" data-badge style="margin-left:auto;background:var(--lime);color:#0a0d12;padding:1px 6px;font-size:10px"></span>' : ''}</a>`).join('')}
      <div class="spacer"></div>
      <a class="nav" href="#/">${icon('home', 18)}<span>Academy site</span></a>
      <div class="who">
        <span class="av">${esc(initials(me.full_name || me.email))}</span>
        <div class="grow" style="min-width:0"><div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(me.full_name || me.email)}</div>
        <div class="tiny muted" style="text-transform:capitalize">${esc(me.role)}</div></div>
        <button class="iconbtn" id="out" style="width:30px;height:30px" title="Sign out">${icon('logout', 15)}</button>
      </div>
    </aside>
    <div class="main">
      <div class="topbar">
        <div class="tb-l" id="tbl"><div style="min-width:0"><h1>${esc(title || '')}</h1><div class="sub">${sub ? esc(sub) : '&nbsp;'}</div></div></div>
        <div class="row" style="gap:8px">
          ${isStaffRole() ? `<button class="iconbtn" id="pal" aria-label="Search the admin" title="Search (⌘K)">${icon('search', 18)}</button>` : ''}
          <button class="iconbtn" id="theme" aria-label="Light or dark" title="Light or dark">${icon(themeOn() ? 'moon' : 'sun', 18)}</button>
          <button class="iconbtn bell" id="bell" aria-label="Notifications">${icon('bell', 19)}<span class="dot hidden" data-dot></span></button>
        </div>
      </div>
      <div class="content" id="page"></div>
    </div>
    <nav class="bottomnav">
      ${nav.slice(0, 4).map(([h, l, i]) => `<a href="#${h}" class="${path === h ? 'on' : ''}">${icon(i, 21)}<span>${l.split(' ')[0]}</span></a>`).join('')}
      <a href="#" id="more" class="${nav.slice(4).some(([h]) => h === path) ? 'on' : ''}">${icon('menu', 21)}<span>More</span></a>
    </nav>`;

  const pageEl = shell.querySelector('#page');
  const startNode = typeof node === 'string';
  if (startNode) pageEl.innerHTML = node; else pageEl.appendChild(node);
  app.appendChild(shell);
  mounted = startNode ? null : node;

  shell.querySelector('#out').onclick = async () => { await signOut(); go('#/'); };
  const palBtn = shell.querySelector('#palbtn'); if (palBtn) palBtn.onclick = () => openPalette();
  const palTop = shell.querySelector('#pal'); if (palTop) palTop.onclick = () => openPalette();
  shell.querySelector('#bell').onclick = openNotifications;
  const th = shell.querySelector('#theme');
  if (th) th.onclick = () => { const light = toggleTheme(); th.innerHTML = icon(light ? 'moon' : 'sun', 18); };
  shell.querySelector('#more').onclick = (e) => {
    e.preventDefault();
    openModal({
      title: 'Menu',
      body: `<div class="list">${isStaffRole() ? `<a class="item" href="#" id="msearch">${icon('search', 18)}<div class="body"><b>Search the admin</b><span class="tiny muted">Say what you want to do, Arabic or English</span></div></a>` : ''}${nav.slice(4).map(([h, l, i]) => `<a class="item" href="#${h}" data-close>${icon(i, 18)}<div class="body"><b>${l}</b></div></a>`).join('')}
        <a class="item" href="#" id="mpk">${icon('user', 18)}<div class="body"><b>Face ID / passkey</b></div></a>
        <a class="item" href="#/" data-close>${icon('home', 18)}<div class="body"><b>Academy site</b></div></a>
        <a class="item" href="#" id="mo">${icon('logout', 18)}<div class="body"><b>Sign out</b></div></a></div>`,
    });
    setTimeout(() => {
      document.querySelectorAll('[data-close]').forEach((a) => a.addEventListener('click', () => document.querySelector('.modal')?.remove()));
      const mpk = document.querySelector('#mpk');
      if (mpk) mpk.onclick = (ev) => {
        ev.preventDefault();
        document.querySelector('.modal')?.remove();
        openModal({ title: 'Face ID / passkey', body: passkeyCardHTML() });
        setTimeout(() => wirePasskeyCard(document), 0);
      };
      const ms = document.querySelector('#msearch');
      if (ms) ms.onclick = (ev) => { ev.preventDefault(); document.querySelector('.modal')?.remove(); openPalette(); };
      const mo = document.querySelector('#mo');      if (mo) mo.onclick = async (ev) => { ev.preventDefault(); document.querySelector('.modal')?.remove(); await signOut(); go('#/'); };
    }, 0);
  };
  unreadCount().then(paintBell);

  return {
    update({ title: t, sub: s, node: n, back: bk } = {}) {
      const h1 = shell.querySelector('.topbar h1');
      const subEl = shell.querySelector('.topbar .sub');
      if (t) h1.textContent = t;
      if (subEl) subEl.innerHTML = s ? esc(s) : '&nbsp;';
      if (bk) addBack();
      pageEl.innerHTML = '';
      if (n) { pageEl.appendChild(n); mounted = n; }
      window.scrollTo(0, 0);
    },
    setContent(html) { pageEl.innerHTML = html; mounted = null; },
  };

  function addBack() {
    const tbl = shell.querySelector('#tbl');
    if (!tbl || tbl.querySelector('#tbback')) return;
    const b = document.createElement('button');
    b.className = 'iconbtn';
    b.id = 'tbback';
    b.setAttribute('aria-label', 'Back');
    b.innerHTML = icon('left', 19);
    b.onclick = () => {
      if (history.length > 1) history.back();
      else go(state.me.role === 'player' ? '#/app' : '#/staff');
    };
    tbl.insertBefore(b, tbl.firstChild);
  }
}

function skeleton() {
  return '<div class="skel" aria-hidden="true"><div class="sk h"></div><div class="sk r"></div><div class="sk s"></div><div class="sk r"></div><div class="sk r"></div></div>';
}

function paintBell(n) {
  const dot = document.querySelector('[data-dot]');
  const b = document.querySelector('[data-badge]');
  const v = Number(n || 0);
  if (dot) { dot.textContent = v > 9 ? '9+' : v; dot.classList.toggle('hidden', !v); }
  if (b) { b.textContent = v ? v : ''; b.style.display = v ? '' : 'none'; }
}

let drawerEl = null;

function closeDrawer() {
  if (!drawerEl) return;
  drawerEl.remove();
  drawerEl = null;
  document.documentElement.classList.remove('drawer-open');
  window.removeEventListener('keydown', drawerKey);
}

function drawerKey(e) { if (e.key === 'Escape') closeDrawer(); }

// Phones get the real Notifications page (own header, back button, bottom nav);
// the slide-over stays for wide screens where it cannot trap anyone.
function openNotifications() {
  if (window.matchMedia('(max-width:880px)').matches) {
    go(state.me && state.me.role === 'player' ? '#/app/notifications' : '#/staff/notifications');
    return;
  }
  openDrawer();
}

async function rsvpPhones(list) {
  const ids = (list || []).filter((n) => String(n.type || '').includes('rsvp_') && n.related_id).map((n) => n.related_id);
  if (!ids.length) return {};
  const { data: bks } = await sb.from('bookings').select('id,player_id').in('id', ids);
  const pids = [...new Set((bks || []).map((b) => b.player_id))];
  if (!pids.length) return {};
  const { data: profs } = await sb.from('profiles').select('id,phone').in('id', pids);
  const ph = Object.fromEntries((profs || []).map((p) => [p.id, p.phone]));
  return Object.fromEntries((bks || []).map((b) => [b.id, ph[b.player_id] || '']));
}

async function openDrawer() {
  if (drawerEl) return;
  const { data } = await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(40);
  if (drawerEl) return;
  const list = data || [];
  const phones = await rsvpPhones(list);
  const callHTML = (n) => {
    if (!String(n.type || '').includes('rsvp_no')) return '';
    const raw = phones[n.related_id];
    const tel = raw ? String(raw).replace(/[^\d+]/g, '') : '';
    return tel
      ? `<a class="btn xs lime" href="tel:${esc(tel)}" onclick="event.stopPropagation()" style="align-self:center;flex:none;white-space:nowrap;height:auto">Call ${esc(raw)}</a>`
      : '<span class="tiny muted" style="align-self:center">No phone on file</span>';
  };
  const d = document.createElement('div');
  d.className = 'drawer';
  d.innerHTML = `<div class="scrim"></div><div class="panel" role="dialog" aria-label="Notifications">
    <div class="ph">
      <button class="iconbtn" id="back" aria-label="Close notifications">${icon('left', 19)}</button>
      <div class="grow"><div class="disp" style="font-size:21px;line-height:1.05">Notifications</div><div class="tiny muted" id="un">${list.filter((n) => !n.read).length} unread</div></div>
      <button class="iconbtn" id="x" aria-label="Close">${icon('x', 18)}</button>
    </div>
    <div class="pb" id="pb"></div></div>`;
  d.querySelector('.scrim').onclick = closeDrawer;
  d.querySelector('#x').onclick = closeDrawer;
  d.querySelector('#back').onclick = closeDrawer;
  const pb = d.querySelector('#pb');
  pb.innerHTML = `<div class="between" style="padding:0 2px 4px"><span class="tiny muted">Latest first</span><button class="btn xs ghost" id="all">Mark all read</button></div>`
    + (list.length ? list.map((n) => `
    <div class="note ${n.read ? '' : 'unread'}${n.type?.includes('rsvp_no') ? ' hot' : ''}" data-id="${n.id}">
      <span class="ico">${icon(n.type?.includes('rsvp_no') ? 'phone' : n.type?.includes('rsvp_yes') ? 'check' : n.type?.includes('payment') ? 'money' : n.type?.includes('booking') ? 'calendar' : n.type?.includes('reminder') ? 'clock' : 'bell', 17)}</span>
      <div class="grow" style="min-width:0"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><time>${rel(n.created_at)}</time></div>${callHTML(n)}
    </div>`).join('') : `<div class="empty"><b>Nothing yet</b>Bookings and payments land here.</div>`);
  d.querySelector('#all').onclick = async () => {
    await sb.rpc('mark_all_read');
    paintBell(0);
    d.querySelectorAll('.note').forEach((n) => n.classList.remove('unread'));
    const un = d.querySelector('#un');
    if (un) un.textContent = '0 unread';
  };
  pb.querySelectorAll('[data-id]').forEach((c) => {
    c.onclick = async () => {
      const n = list.find((x) => x.id === c.dataset.id);
      if (n && !n.read) { await sb.from('notifications').update({ read: true }).eq('id', n.id); c.classList.remove('unread'); unreadCount().then(paintBell); }
      if (n?.deep_link) { closeDrawer(); location.hash = n.deep_link.replace(/^#/, ''); }
    };
  });
  document.documentElement.classList.add('drawer-open');
  document.body.appendChild(d);
  drawerEl = d;
  window.addEventListener('keydown', drawerKey);
}

function subscribe() {
  if (channel || !state.session) return;
  const uid = state.session.user.id;
  channel = sb.channel('vamos-notify-' + uid)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` }, (payload) => {
      const n = payload.new || {};
      toast(n.title ? `${n.title}${n.body ? ' · ' + n.body : ''}` : 'New notification');
      unreadCount().then(paintBell);
      if (location.hash.includes('notifications')) window.dispatchEvent(new CustomEvent('vamos-refresh'));
    })
    .subscribe();
}

let detectStarted = false;
function ensureDetect() {
  if (detectStarted || !state.session) return;
  detectStarted = true;
  detect().then(() => foreground()).catch(() => {});
}

sb.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') { state.session = null; state.me = null; window.__vamosPaintCta?.(); return; }
  if (!session) return;
  const had = !!state.session;
  state.session = session;
  // the header is painted before auth resolves, so upgrade it the moment the session is known
  window.__vamosPaintCta?.();
  if (!had) {
    loadMe().then(async () => { await loadPerms(true); window.__vamosPaintCta?.(); subscribe(); ensureDetect(); route(); }).catch(() => {});
  }
});
window.addEventListener('hashchange', route);
window.addEventListener('vamos-refresh', () => route());
window.addEventListener('vamos-auth', async () => { await loadMe(); await loadPerms(true); await loadSettings(); subscribe(); ensureDetect(); route(); });
window.addEventListener('vamos-push', () => { unreadCount().then(paintBell); });

/* the install step needs this event caught as early as possible */
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__vamosInstall = e; });
window.addEventListener('appinstalled', () => {
  try { localStorage.setItem('vamos.install', '1'); } catch (e) {}
  window.dispatchEvent(new CustomEvent('vamos-refresh'));
});

const oauthReturn = /[?&](code|error|error_description)=/.test(location.search);

function afterAuthDest() {
  if (state.me && state.me.must_change_password) return '/set-password';
  if (state.me && !state.me.onboarded_at) return '/welcome';
  return state.me && ['admin', 'operations', 'coach'].includes(state.me.role) ? '/staff' : '/app';
}

/* keep an installed app on the current build: check on every return to the foreground,
   and reload once when a new service worker takes control (guarded so it cannot loop). */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }));
      const check = () => reg.update().catch(() => {});
      check();
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        if (sessionStorage.getItem('vamos-sw-reload') === '1') return;
        reloading = true;
        sessionStorage.setItem('vamos-sw-reload', '1');
        setTimeout(() => { try { location.reload(); } catch (e) {} }, 50);
      });
      setTimeout(() => sessionStorage.removeItem('vamos-sw-reload'), 15000);
    } catch (e) { console.warn('sw update', e && e.message); }
  });
}

// installed from the home screen: switch on the standalone layout rules
try {
  const installed = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if (installed) document.documentElement.classList.add('standalone');
} catch (e) {}

(async function start() {
  try {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    // paint the public shell first so a cold start from the home screen never shows a header-less page
    try {
      const p0 = (location.hash.slice(1) || '/').split('?')[0];
      if ((p0 === '/' || p0 === '') && !WAITLIST_GATE) {
        const node = await landing();
        document.getElementById('app').appendChild(node);
      }
    } catch (e) { console.warn('early paint', e && e.message); }
    await boot();
    await loadSettings();
    wirePalette();
    if (state.session) { subscribe(); ensureDetect(); }
    if (oauthReturn) {
      // the gate is only for collecting names: a Google sign-up becomes a pending account and a saved place
      if (state.session && WAITLIST_GATE) {
        const md = state.session.user.user_metadata || {};
        const nm = md.full_name || md.name || '';
        try { await signOut(); } catch (e) {}
        try { sessionStorage.setItem('vamos.gate.done', nm || '1'); } catch (e) {}
        history.replaceState(null, '', location.pathname + '#/');
        await route();
        return;
      }
      if (state.session) {
        if (!state.me) await loadMe();
        await loadPerms(true);
        history.replaceState(null, '', location.pathname + '#/');
        location.hash = '#' + afterAuthDest();
        return;
      }
      history.replaceState(null, '', location.pathname + '#/login');
      location.hash = '#/login';
      toast('Google sign-in did not complete. Please try again.', 'bad');
      return;
    }
    await route();
  } catch (e) {
    console.error(e);
    document.getElementById('app').innerHTML = `<div class="wrap" style="padding:80px 20px;text-align:center"><div class="disp" style="font-size:40px">Could not start</div><p class="muted">${esc(e.message || '')}</p></div>`;
  }
})();
