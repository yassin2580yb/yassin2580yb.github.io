import { sb, state, boot, loadMe, signOut, unreadCount, loadSettings } from './db.js?v=1796289273';
import { $, esc, icon, toast, openModal, go, initials, rel, fmtDay } from './ui.js?v=1796289273';
import * as P from './player.js?v=1796289273';
import * as S from './staff.js?v=1796289273';
import { landing } from './landing.js?v=1796289273';
import { login, signup, pending } from './auth.js?v=1796289273';
import { welcome } from './onboard.js?v=1796289273';
import { passkeyCardHTML, wirePasskeyCard } from './security.js?v=1796289273';
import { detect, foreground } from './push.js?v=1796289273';
import { loadPerms, can, canAny, roleOf, isStaffRole } from './perms.js?v=1796289273';
import * as T from './team.js?v=1796289273';
import * as C from './coach.js?v=1796289273';
import { playerDetail } from './records.js?v=1796289273';
import { setPasswordPage } from './auth.js?v=1796289273';

const PLAYER_NAV = [
  ['/app', 'Home', 'home'], ['/app/slots', 'Book a slot', 'calendar'], ['/app/sessions', 'My sessions', 'list'],
  ['/app/pay', 'Payments', 'money'], ['/app/progress', 'Progress', 'chart'],
  ['/app/notifications', 'Notifications', 'bell'], ['/app/profile', 'Profile', 'user'],
];
const NAV_DEF = [
  ['/staff', 'Dashboard', 'grid', null],
  ['/staff/sessions', 'Sessions', 'calendar', 'sessions.view'],
  ['/staff/bookings', 'Bookings', 'list', 'bookings.view'],
  ['/staff/players', 'Players', 'users', 'players.view'],
  ['/staff/payments', 'Payments', 'money', 'payments.view'],
  ['/staff/evaluations', 'Evaluations', 'star', 'evals.write'],
  ['/staff/plans', 'Plans', 'target', 'plans.view'],
  ['/staff/schedule', 'Coach schedule', 'clock', 'sessions.assign'],
  ['/staff/team', 'Team', 'shield', 'staff.manage'],
  ['/staff/packages', 'Packages', 'card', 'packages.manage'],
  ['/staff/courts', 'Courts', 'pin', 'sessions.manage'],
  ['/staff/announcements', 'Announcements', 'megaphone', 'announcements.manage'],
  ['/staff/audit', 'Activity log', 'list', 'audit.view'],
  ['/staff/settings', 'Settings', 'settings', 'settings.manage'],
];

const PAGES = {
  '/app': P.home, '/app/slots': P.slots, '/app/sessions': P.sessions, '/app/pay': P.pay,
  '/app/progress': P.progress, '/app/notifications': P.notifications, '/app/profile': P.profile,
  '/staff': () => (roleOf() === 'coach' ? C.coachHome() : S.dash()),
  '/staff/sessions': S.sessionsPage, '/staff/bookings': S.bookingsPage,
  '/staff/players': S.playersPage, '/staff/payments': S.paymentsPage, '/staff/evaluations': S.evalsPage,
  '/staff/packages': S.packagesPage, '/staff/courts': S.courtsPage, '/staff/announcements': S.announcePage,
  '/staff/settings': S.settingsPage, '/staff/team': T.teamPage, '/staff/schedule': T.schedulePage,
  '/staff/plans': T.plansPage, '/staff/audit': T.auditPage, '/set-password': setPasswordPage,
};
const PAGE_PERM = {
  '/staff/sessions': 'sessions.view', '/staff/bookings': 'bookings.view', '/staff/players': 'players.view',
  '/staff/payments': 'payments.view', '/staff/evaluations': 'evals.write', '/staff/packages': 'packages.manage',
  '/staff/courts': 'sessions.manage', '/staff/announcements': 'announcements.manage', '/staff/settings': 'settings.manage',
  '/staff/team': 'staff.manage', '/staff/schedule': 'sessions.assign', '/staff/plans': 'plans.view', '/staff/audit': 'audit.view',
};

let mounted = null;
let channel = null;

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
  if (state.me.status === 'suspended') {
    app.innerHTML = `<div style="min-height:100svh;display:grid;place-items:center;padding:24px;text-align:center">
      <div><div class="disp" style="font-size:44px">Account paused</div><p class="muted" style="max-width:360px;margin:12px auto 22px">Your account is suspended. Talk to the academy to sort it out.</p>
      <button class="btn ghost" id="o">Sign out</button></div></div>`;
    app.querySelector('#o').onclick = async () => { await signOut(); go('#/'); };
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

  let res;
  try { res = await page(arg); }
  catch (e) {
    if (my !== seq) return;
    console.error(e);
    app.innerHTML = `<div class="wrap" style="padding:60px 20px"><div class="empty"><b>Could not load this page</b>${esc(e.message || '')}</div></div>`;
    return;
  }
  if (my !== seq) return;
  mountShell(app, res, path);
  window.scrollTo(0, 0);
  unreadCount().then(paintBell);
}

function navFor() {
  if (state.me.role === 'player') return PLAYER_NAV;
  const items = NAV_DEF.filter(([, , , perm]) => !perm || can(perm));
  const seen = new Set(items.map(([h]) => h));
  return items.map(([h, l, i]) => [h, l, i]);
}

function mountShell(app, { title, sub, node }, path) {
  const nav = navFor();
  const me = state.me;
  const shell = document.createElement('div');
  shell.className = 'shell';
  shell.innerHTML = `
    <aside class="side">
      <a class="brand" href="#${state.me.role === 'player' ? '/app' : '/staff'}"><img src="img/logo.png" alt="Vamos"></a>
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
        <div style="min-width:0"><h1>${esc(title || '')}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>
        <div class="row" style="gap:8px">
          <button class="iconbtn bell" id="bell" aria-label="Notifications">${icon('bell', 19)}<span class="dot hidden" data-dot></span></button>
        </div>
      </div>
      <div class="content" id="page"></div>
    </div>
    <nav class="bottomnav">
      ${nav.slice(0, 4).map(([h, l, i]) => `<a href="#${h}" class="${path === h ? 'on' : ''}">${icon(i, 21)}<span>${l.split(' ')[0]}</span></a>`).join('')}
      <a href="#" id="more" class="${nav.slice(4).some(([h]) => h === path) ? 'on' : ''}">${icon('menu', 21)}<span>More</span></a>
    </nav>`;

  shell.querySelector('#page').appendChild(node);
  app.appendChild(shell);
  mounted = node;

  shell.querySelector('#out').onclick = async () => { await signOut(); go('#/'); };
  shell.querySelector('#bell').onclick = openDrawer;
  shell.querySelector('#more').onclick = (e) => {
    e.preventDefault();
    openModal({
      title: 'Menu',
      body: `<div class="list">${nav.slice(4).map(([h, l, i]) => `<a class="item" href="#${h}" data-close>${icon(i, 18)}<div class="body"><b>${l}</b></div></a>`).join('')}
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
      const mo = document.querySelector('#mo');
      if (mo) mo.onclick = async (ev) => { ev.preventDefault(); await signOut(); go('#/'); };
    }, 0);
  };
  unreadCount().then(paintBell);
}

function paintBell(n) {
  const dot = document.querySelector('[data-dot]');
  const b = document.querySelector('[data-badge]');
  const v = Number(n || 0);
  if (dot) { dot.textContent = v > 9 ? '9+' : v; dot.classList.toggle('hidden', !v); }
  if (b) { b.textContent = v ? v : ''; b.style.display = v ? '' : 'none'; }
}

async function openDrawer() {
  const { data } = await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(40);
  const list = data || [];
  const d = document.createElement('div');
  d.className = 'drawer';
  d.innerHTML = `<div class="scrim"></div><div class="panel">
    <div class="ph"><div><div class="disp" style="font-size:22px">Notifications</div><div class="tiny muted">${list.filter((n) => !n.read).length} unread</div></div>
      <div class="row" style="gap:8px"><button class="btn xs ghost" id="all">Mark all read</button><button class="iconbtn" id="x">${icon('x', 17)}</button></div></div>
    <div class="pb" id="pb"></div></div>`;
  const close = () => d.remove();
  d.querySelector('.scrim').onclick = close;
  d.querySelector('#x').onclick = close;
  d.querySelector('#all').onclick = async () => { await sb.rpc('mark_all_read'); paintBell(0); d.querySelectorAll('.note').forEach((n) => n.classList.remove('unread')); d.querySelector('#all').closest('.ph').querySelector('.tiny').textContent = '0 unread'; };
  const pb = d.querySelector('#pb');
  pb.innerHTML = list.length ? list.map((n) => `
    <div class="note ${n.read ? '' : 'unread'}" data-id="${n.id}">
      <span class="ico">${icon(n.type?.includes('payment') ? 'money' : n.type?.includes('booking') ? 'calendar' : n.type?.includes('reminder') ? 'clock' : 'bell', 17)}</span>
      <div class="grow" style="min-width:0"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><time>${rel(n.created_at)}</time></div>
    </div>`).join('') : `<div class="empty"><b>Nothing yet</b>Bookings and payments land here.</div>`;
  pb.querySelectorAll('[data-id]').forEach((c) => {
    c.onclick = async () => {
      const n = list.find((x) => x.id === c.dataset.id);
      if (n && !n.read) { await sb.from('notifications').update({ read: true }).eq('id', n.id); c.classList.remove('unread'); unreadCount().then(paintBell); }
      if (n?.deep_link) { close(); location.hash = n.deep_link.replace(/^#/, ''); }
    };
  });
  document.body.appendChild(d);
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
  if (event === 'SIGNED_IN' && session && !state.session) {
    state.session = session;
    loadMe().then(async () => { await loadPerms(true); subscribe(); ensureDetect(); route(); });
  }
});
window.addEventListener('hashchange', route);
window.addEventListener('vamos-refresh', () => route());
window.addEventListener('vamos-auth', async () => { await loadMe(); await loadPerms(true); await loadSettings(); subscribe(); ensureDetect(); route(); });
window.addEventListener('vamos-push', () => { unreadCount().then(paintBell); });

const oauthReturn = /[?&](code|error|error_description)=/.test(location.search);

function afterAuthDest() {
  if (state.me && state.me.must_change_password) return '/set-password';
  if (state.me && !state.me.onboarded_at) return '/welcome';
  return state.me && ['admin', 'operations', 'coach'].includes(state.me.role) ? '/staff' : '/app';
}

(async function start() {
  try {
    await boot();
    await loadSettings();
    if (state.session) { subscribe(); ensureDetect(); }
    if (oauthReturn) {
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
