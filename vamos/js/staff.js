import { sb, state, setting, loadSettings } from './db.js?v=1796840303';
import { BUILD_ID } from './config.js?v=1796840303';
import { can, canAny } from './perms.js?v=1796840303';
import { penaltyModal } from './records.js?v=1796840303';
import { notifyCardHTML, wireNotifyCard } from './notifycard.js?v=1796840303';
import { EVAL_GROUPS } from './evaldefs.js?v=1796840303';
import { esc, icon, toast, openModal, confirmBox, fmtDay, fmtTime, fmtDayLong, dnum, dmon, dow, money, rel, dayKey, cairoISO, todayStr, hhmm, hhmm12, hmparts, searchSelect, searchRows } from './ui.js?v=1796840303';
import { openPalette } from './palette.js?v=1796840303';

const uid = () => state.session.user.id;
const isAdmin = () => can('staff.manage');
const canManage = (k) => can(k);
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));

async function pmap() {
  const { data } = await sb.from('profiles').select('id,full_name,phone,level,role,status,email,archived_at').limit(1000);
  const rows = (data || []).filter((p) => !p.archived_at);
  return { rows, map: Object.fromEntries(rows.map((p) => [p.id, p])) };
}

const NOREC = 'Coach did not record attendance';
async function pendingAttendance() {
  const nowISO = new Date().toISOString();
  const since = new Date(Date.now() - 60 * 864e5).toISOString();
  const { data: bk } = await sb.from('bookings').select('player_id,session_id,sessions!inner(id,title,starts_at,ends_at,status,coach_id)').eq('status', 'confirmed').lt('sessions.ends_at', nowISO).gte('sessions.starts_at', since).eq('sessions.status', 'scheduled');
  const rows = bk || [];
  if (!rows.length) return [];
  const ids = [...new Set(rows.map((r) => r.session_id))];
  const { data: att } = await sb.from('session_attendance').select('session_id,player_id').in('session_id', ids);
  const have = new Set((att || []).map((a) => a.session_id + ':' + a.player_id));
  const by = {};
  rows.filter((r) => !have.has(r.session_id + ':' + r.player_id)).forEach((r) => { (by[r.session_id] = by[r.session_id] || { s: r.sessions, n: 0 }).n++; });
  return Object.values(by).sort((a, b) => new Date(b.s.starts_at) - new Date(a.s.starts_at));
}
const nameOf = (pm, id) => pm[id]?.full_name || pm[id]?.email || 'Player';

function stat(label, value, unit = '', cls = '') {
  return `<div class="stat ${cls}"><div class="lb">${esc(label)}</div><div class="v">${value}${unit ? `<small>${unit}</small>` : ''}</div></div>`;
}
const statusBadge = (s) => ({
  requested: ['y', 'Requested'], confirmed: ['g', 'Confirmed'], attended: ['b', 'Attended'], cancelled: ['n', 'Cancelled'],
  late_cancelled: ['r', 'Late cancel, decide'], rejected: ['r', 'Rejected'], no_show: ['r', 'No show'],
  pending: ['y', 'Pending'], active: ['g', 'Active'], suspended: ['r', 'Suspended'], frozen: ['b', 'Frozen'],
  removed_unpaid: ['r', 'Removed, unpaid'],
}[s] || ['n', s || '']);

/* =============================================================== dashboard */
export async function dash() {
  const day = todayStr();
  const start = cairoISO(day, '00:00');
  const end = new Date(new Date(start).getTime() + 864e5).toISOString();
  const [ses, bks, pays, profs, accs] = await Promise.all([
    sb.from('v_sessions').select('*').gte('starts_at', start).lt('starts_at', end).order('starts_at'),
    sb.from('bookings').select('*, sessions(*)').eq('status', 'requested').order('created_at'),
    sb.from('payments').select('*').eq('status', 'pending'),
    pmap(),
    sb.from('v_player_account').select('*'),
  ]);
  const accounts = accs.data || [];
  const owed = accounts.reduce((a, x) => a + Math.max(Number(x.charged) - Number(x.paid), 0), 0);
  const active = profs.rows.filter((p) => p.role === 'player' && p.status === 'active').length;
  const pending = profs.rows.filter((p) => p.status === 'pending').length;
  const today = ses.data || [];
  const reqs = bks.data || [];
  const pendingPays = pays.data || [];
  const isCoach = state.me.role === 'coach';
  const earnRows = isCoach ? (((await sb.rpc('my_coach_earnings')).data) || []) : [];
  const thisMonth = cairoISO(day, '00:00').slice(0, 7);
  const eMonth = earnRows.find((r) => String(r.month).slice(0, 7) === thisMonth) || { sessions: 0, hours: 0, amount: 0 };
  const eAll = earnRows.reduce((a, r) => ({ sessions: a.sessions + Number(r.sessions || 0), hours: a.hours + Number(r.hours || 0), amount: a.amount + Number(r.amount || 0) }), { sessions: 0, hours: 0, amount: 0 });
  const eRate = earnRows.length ? Number(earnRows[0].rate) : 0;
  const earningsCard = isCoach ? `<div class="card" style="margin-top:16px">
      <div class="between" style="margin-bottom:12px;flex-wrap:wrap;gap:8px"><h3 style="margin:0">My earnings</h3>
        <span class="tiny muted">${eRate} EGP per session · set by the academy</span></div>
      <div class="grid2" style="gap:12px">
        ${stat('This month', money(eMonth.amount), 'EGP')}
        ${stat('All time', money(eAll.amount), 'EGP')}
      </div>
      <div class="grid2" style="gap:12px;margin-top:12px">
        <div class="tiny muted">${Number(eMonth.sessions)} sessions · ${Number(eMonth.hours)}h this month</div>
        <div class="tiny muted">${eAll.sessions} sessions · ${Number(eAll.hours).toFixed(1)}h all time</div>
      </div>
      <p class="tiny muted" style="margin:12px 0 0">Sessions you coached × your rate per session. The academy payroll uses these same figures.</p>
    </div>` : '';

  const waitAtt = await pendingAttendance();
  const lcSince = new Date(Date.now() - 30 * 864e5).toISOString();
  const { data: lcRows } = await sb.from('bookings').select('player_id,session_id,sessions!inner(title,starts_at)').eq('status', 'late_cancelled').gte('sessions.starts_at', lcSince);
  const lateC = lcRows || [];
  const attCard = waitAtt.length ? `<div class="card" style="margin-top:16px;border-color:rgba(255,92,92,.45)"><div class="between" style="margin-bottom:10px"><h3 style="margin:0;color:#ffb3b3">Waiting for attendance (${waitAtt.length})</h3><span class="tiny muted">${NOREC}</span></div><div class="list">${waitAtt.slice(0, 8).map((x) => `<div class="item"><div class="body"><b>${esc(x.s.title)}</b><span>${esc(fmtDay(x.s.starts_at))} · ${esc(fmtTime(x.s.starts_at))} · ${x.n} player${x.n === 1 ? '' : 's'} not marked${x.s.coach_id ? ' · ' + esc(nameOf(profs.map, x.s.coach_id)) : ''}</span></div><a class="btn xs ghost" href="#/staff/session/${x.s.id}">Mark now</a></div>`).join('')}</div></div>` : '';
  const node = document.createElement('div');
  node.innerHTML = `
    <button class="inp" id="dashfind" type="button" aria-label="Search the admin" style="display:flex;width:100%;align-items:center;gap:11px;text-align:left;margin-bottom:16px;cursor:text;padding:14px 15px;font-size:15px">
      <span style="color:var(--accent);display:flex;flex:none">${icon('search', 18)}</span>
      <span style="flex:1;min-width:0;color:var(--dim)">Search the admin — Arabic or English</span>
    </button>
    ${notifyCardHTML()}
    <div class="grid4">
      ${stat('Today on court', today.length, 'sessions')}
      ${stat('Booking requests', reqs.length, '', reqs.length ? 'acc' : '')}
      ${stat('Payments to confirm', pendingPays.length, '', pendingPays.length ? 'acc' : '')}
      ${stat('Outstanding', money(owed), 'EGP')}
    </div>
    ${earningsCard}
    ${attCard}
    ${lateC.length ? `<div class="card" style="margin-top:16px;border-color:rgba(255,190,92,.45)"><div class="between" style="margin-bottom:10px"><h3 style="margin:0;color:#ffcb85">Late cancellation, decide (${lateC.length})</h3><span class="tiny muted">Not counted as used. Apply a penalty or not.</span></div><div class="list">${lateC.slice(0, 8).map((x) => `<div class="item"><div class="body"><b>${esc(nameOf(profs.map, x.player_id))}</b><span>${esc(x.sessions.title)} · ${esc(fmtDay(x.sessions.starts_at))} · ${esc(fmtTime(x.sessions.starts_at))}</span></div><a class="btn xs ghost" href="#/staff/player-attendance?p=${x.player_id}">Review</a></div>`).join('')}</div></div>` : ''}
    <div class="grid2" style="margin-top:16px">
      <div class="card">
        <div class="between" style="margin-bottom:12px"><h3 style="margin:0">Today</h3><a class="tiny" style="color:var(--accent)" href="#/staff/sessions">Open schedule</a></div>
        <div class="list">${today.length ? today.map((s) => `
          <div class="item"><div class="date"><b>${hmparts(s.starts_at).t}</b><span>${hmparts(s.starts_at).ap}</span></div>
          <div class="body"><b>${esc(s.title)}</b><span style="display:block">${esc([s.coach_id && s.coach_id !== uid() ? (s.coach_name || 'No coach') : '', s.booked + '/' + s.capacity + ' booked', s.court_name || ''].filter(Boolean).join(' · '))}</span></div>
          <span class="badge ${s.booked >= s.capacity ? 'r' : 'g'}">${s.booked >= s.capacity ? 'Full' : s.capacity - s.booked + ' left'}</span></div>`).join('')
          : `<div class="empty"><b>No sessions today</b><a href="#/staff/sessions" style="color:var(--accent)">Add one</a></div>`}</div>
      </div>
      <div class="col" style="gap:16px">
        <div class="card">
          <div class="between" style="margin-bottom:10px"><h3 style="margin:0">Waiting for you</h3></div>
          <div class="list">
            ${can('bookings.view') ? reqs.slice(0, 4).map((b) => `<div class="item"><div class="body"><b>${esc(nameOf(profs.map, b.player_id))}</b><span>${esc(b.sessions?.title || 'Session')} · ${fmtDay(b.sessions?.starts_at || b.created_at)}</span></div><a class="btn xs lime" href="#/staff/bookings">Review</a></div>`).join('') : ''}
            ${pendingPays.slice(0, 3).map((p) => `<div class="item"><div class="body"><b>${money(p.amount)} EGP · ${esc(nameOf(profs.map, p.player_id))}</b><span>InstaPay payment to confirm</span></div><a class="btn xs ghost" href="#/staff/payments">Open</a></div>`).join('')}
            ${pending ? `<div class="item"><div class="body"><b>${pending} signup${pending > 1 ? 's' : ''} pending</b><span>Approve new players</span></div><a class="btn xs ghost" href="#/staff/players">Review</a></div>` : ''}
            ${!reqs.length && !pendingPays.length && !pending ? `<div class="empty"><b>All clear</b>Nothing needs your attention.</div>` : ''}          </div>
        </div>
        <div class="grid2" style="gap:12px">
          ${can('sessions.manage') ? `<a class="card tight" href="#/staff/sessions" style="display:flex;gap:10px;align-items:center"><span style="color:var(--accent)">${icon('calendar', 18)}</span><b style="font-size:14px">New session</b></a>` : ''}
          ${can('staff.manage') || can('sessions.assign') ? `<a class="card tight" href="#/staff/schedule" style="display:flex;gap:10px;align-items:center"><span style="color:var(--brand2)">${icon('clock', 18)}</span><b style="font-size:14px">Coach schedule</b></a>` : ''}
          ${can('announcements.manage') ? `<a class="card tight" href="#/staff/announcements" style="display:flex;gap:10px;align-items:center"><span style="color:var(--brand2)">${icon('megaphone', 18)}</span><b style="font-size:14px">Announce</b></a>` : ''}
        </div>
      </div>
    </div>`;
  wireNotifyCard(node);
  const dashFind = node.querySelector('#dashfind'); if (dashFind) dashFind.onclick = () => openPalette();
  return { title: 'Dashboard', sub: `${active} active players · ${new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long' })}`, node };
}

/* =============================================================== sessions */
export async function sessionsPage() {
  const start = cairoISO(todayStr(), '00:00');
  const [ses, profs, courts] = await Promise.all([
    sb.from('v_sessions').select('*').gte('starts_at', start).order('starts_at').limit(400),
    pmap(),
    sb.from('courts').select('*').eq('active', true).order('name'),
  ]);
  const list = (ses.data || []).filter((s) => s.status !== 'cancelled');
  const sids = list.map((s) => s.id);
  const sbks = sids.length ? await sb.from('bookings').select('session_id,player_id,status').in('session_id', sids).in('status', ['requested', 'confirmed', 'attended']) : { data: [] };
  const namesBySes = {};
  (sbks.data || []).forEach((b) => { (namesBySes[b.session_id] = namesBySes[b.session_id] || []).push(nameOf(profs.map, b.player_id)); });
  const days = [...new Set(list.map((s) => dayKey(s.starts_at)))].slice(0, 21);
  let active = days[0] || todayStr();
  const coaches = profs.rows.filter((p) => p.role === 'coach' || p.role === 'admin');
  const canManageSessions = can('sessions.manage');

  const node = document.createElement('div');
  node.innerHTML = `
    <div class="between" style="margin-bottom:14px;flex-wrap:wrap;gap:10px">
      <div class="daystrip" id="days" style="flex:1"></div>
      ${canManageSessions ? `<button class="btn lime sm" id="new">${icon('plus', 15)} New session</button>` : ''}
    </div>
    <div id="slist"></div>`;

  const draw = () => {
    node.querySelector('#days').innerHTML = days.map((d) => {
      const dt = list.find((s) => dayKey(s.starts_at) === d);
      return `<button data-d="${d}" class="${d === active ? 'on' : ''}"><span>${dow(dt.starts_at)}</span><b>${dnum(dt.starts_at)}</b><span>${dmon(dt.starts_at)}</span></button>`;
    }).join('') || `<span class="small muted">No sessions scheduled yet</span>`;
    const items = list.filter((s) => dayKey(s.starts_at) === active);
    const box = node.querySelector('#slist');
    if (!items.length) { box.innerHTML = `<div class="empty"><b>Nothing scheduled</b>${canManageSessions ? 'Tap New session to open the court.' : 'Nothing on your schedule for this day.'}</div>`; return; }
    box.innerHTML = `<div class="list">${items.map((s) => `
      <div class="item">
        <div class="date"><b>${hmparts(s.starts_at).t}</b><span>${hmparts(s.starts_at).ap}</span></div>
        <div class="body"><b>${esc(s.title)}</b><span style="display:block">${esc((namesBySes[s.id] || []).join(', ') || 'No players booked')}</span><span class="tiny muted" style="display:block">${esc([(s.coach_id && s.coach_id !== uid()) ? (s.coach_name || 'No coach') : '', s.court_name || '', s.booked + '/' + s.capacity + ' booked', s.level || ''].filter(Boolean).join(' · '))}</span><div class="tagrow" style="margin-top:6px"><span class="badge ${s.visibility === 'public' ? 'g' : 'n'}">${s.visibility === 'public' ? 'Public slot' : 'Private'}</span></div></div>
        <div class="acts">
          ${canManageSessions ? `<button class="btn xs ghost" data-edit="${s.id}">Edit</button>` : ''}
          <button class="btn xs ghost" data-bookings="${s.id}">Players</button>
          ${can('bookings.manage') && s.visibility !== 'public' ? `<button class="btn xs ghost" data-invite="${s.id}">Invite</button>` : ''}
          ${canManageSessions ? `<button class="btn xs danger" data-cancel="${s.id}">Cancel</button>` : ''}
        </div></div>`).join('')}</div>`;
    box.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => sessionModal(list.find((s) => s.id === b.dataset.edit), { coaches, courts: courts.data || [] }); });
    box.querySelectorAll('[data-cancel]').forEach((b) => {
      b.onclick = async () => {
        const s = list.find((x) => x.id === b.dataset.cancel);
        if (!(await confirmBox('Cancel this session?', `${s.title} on ${fmtDayLong(s.starts_at)}. Everyone booked gets a notification.`, 'Cancel session', 'danger'))) return;
        const { error } = await sb.from('sessions').update({ status: 'cancelled' }).eq('id', s.id);
        if (error) return toast(error.message, 'bad');
        toast('Session cancelled, players notified', 'good'); refresh();
      };
    });
    box.querySelectorAll('[data-invite]').forEach((b) => { b.onclick = () => inviteModal(list.find((s) => s.id === b.dataset.invite)); });
    box.querySelectorAll('[data-bookings]').forEach((b) => { b.onclick = () => { if (!can('bookings.manage') && can('attendance.mark')) { location.hash = '#/staff/session/' + b.dataset.bookings; return; } sessionPlayers(b.dataset.bookings, list.find((s) => s.id === b.dataset.bookings)); }; });
  };
  node.querySelector('#days').onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; active = b.dataset.d; draw(); };
  const newBtn = node.querySelector('#new');
  if (newBtn) newBtn.onclick = () => sessionModal(null, { coaches, courts: courts.data || [], day: active });
  draw();
  return { title: 'Sessions', sub: canManageSessions ? 'Schedule, edit, cancel' : 'Your schedule and attendance', node };
}

export function sessionModal(s, { coaches, courts, day, time, coachId }) {
  const plNames = {};
  const d = s ? dayKey(s.starts_at) : (day || todayStr());
  const t = s ? hhmm(s.starts_at) : (time || '19:00');
  const dur = s ? Math.round((new Date(s.ends_at) - new Date(s.starts_at)) / 60000) : 90;
  const m = openModal({
    title: s ? 'Edit session' : 'New session', hint: s ? 'Changing the time or coach notifies everyone booked.' : 'Add one session, or repeat it weekly.',
    body: `
      <div class="grid2" style="gap:12px">
        <label class="field"><span>Title</span><input class="inp" id="ti" value="${esc(s?.title || 'Group training')}"></label>
        <label class="field"><span>Type</span><select class="inp" id="ki">${['group', 'private'].map((k) => `<option ${s?.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        <label class="field"><span>Date</span><input class="inp" id="dt" type="date" value="${d}"></label>
        <label class="field"><span>Start</span><input class="inp" id="tm" type="time" value="${t}"></label>
        <label class="field"><span>Duration (min)</span><input class="inp" id="du" type="number" min="30" step="15" value="${dur}"></label>
        <label class="field"><span>Capacity</span><input class="inp" id="ca" type="number" min="1" max="20" value="${s?.capacity || 4}"></label>
        <label class="field"><span>Level</span><input class="inp" id="lv" value="${esc(s?.level || '')}" placeholder="Beginner / Intermediate / All"></label>
        <label class="field"><span>Coach</span><select class="inp" id="co"><option value="">No coach</option>${coaches.map((c) => `<option value="${c.id}" ${(s?.coach_id || coachId) === c.id ? 'selected' : ''}>${esc(c.full_name || c.email)}</option>`).join('')}</select></label>
        <label class="field"><span>Court</span><select class="inp" id="ct"><option value="">No court</option>${courts.map((c) => `<option value="${c.id}" ${s?.court_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label class="field"><span>Who sees it</span><select class="inp" id="vi"><option value="private" ${s?.visibility === 'public' ? '' : 'selected'}>Invited players only</option><option value="public" ${s?.visibility === 'public' ? 'selected' : ''}>Public free slot (anyone can book)</option></select></label>
        ${s ? '' : `<label class="field"><span>Repeat weekly</span><select class="inp" id="wk">${[1, 2, 3, 4, 6, 8, 12].map((n) => `<option value="${n}">${n === 1 ? 'Once only' : n + ' weeks'}</option>`).join('')}</select></label>`}
      </div>
      <label class="field"><span>Notes (internal)</span><input class="inp" id="no" value="${esc(s?.notes || '')}"></label>
      ${s ? '' : `<div class="field" style="margin-top:12px"><span>Players</span>
        <div id="plp" class="tiny muted" style="padding:4px 0">Loading players…</div></div>`}`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: s ? 'Save' : 'Create', cls: 'lime', onClick: async (node) => {
        const v = (id) => node.querySelector('#' + id).value;
        const starts = cairoISO(v('dt'), v('tm'));
        const ends = new Date(new Date(starts).getTime() + Number(v('du')) * 60000).toISOString();
        const base = {
          title: v('ti').trim() || 'Session', kind: v('ki'), level: v('lv').trim() || null,
          starts_at: starts, ends_at: ends, coach_id: v('co') || null, court_id: v('ct') || null,
          capacity: Number(v('ca')) || 4, notes: v('no').trim() || null, visibility: v('vi') || 'private',
        };
        if (s) {
          const { error } = await sb.from('sessions').update(base).eq('id', s.id);
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Session updated', 'good');
        } else {
          const weeks = Number(v('wk')) || 1;
          const rows = Array.from({ length: weeks }, (_, i) => ({
            ...base, created_by: uid(),
            starts_at: new Date(new Date(starts).getTime() + i * 7 * 864e5).toISOString(),
            ends_at: new Date(new Date(ends).getTime() + i * 7 * 864e5).toISOString(),
          }));
          // collisions: same coach, same court, or a picked player already booked in that time
          const picked0 = [...node.querySelectorAll('[data-pl]:checked')].map((i) => i.value);
          const { data: near } = await sb.from('sessions')
            .select('id,title,starts_at,ends_at,coach_id,court_id').eq('status', 'scheduled')
            .lt('starts_at', rows[rows.length - 1].ends_at).gt('ends_at', rows[0].starts_at);
          const hits = [];
          const overlap = (s) => rows.some((r) => new Date(r.starts_at) < new Date(s.ends_at) && new Date(r.ends_at) > new Date(s.starts_at));
          (near || []).forEach((x) => {
            if (!overlap(x)) return;
            const when = `${fmtDayLong(x.starts_at)} ${fmtTime(x.starts_at)} to ${fmtTime(x.ends_at)}`;
            const who = (coaches.find((c) => c.id === x.coach_id) || {}).full_name || 'This coach';
            const crt = (courts.find((c) => c.id === x.court_id) || {}).name || 'That court';
            if (base.coach_id && x.coach_id === base.coach_id) hits.push({ hard: true, text: `${who} already has "${x.title}" on ${when}.` });
            if (base.court_id && x.court_id === base.court_id) hits.push({ hard: false, text: `${crt} is already used by "${x.title}" on ${when}.` });
          });
          if (picked0.length && (near || []).length) {
            const { data: bks } = await sb.from('bookings').select('player_id,session_id')
              .in('session_id', near.map((x) => x.id)).in('status', ['requested', 'confirmed', 'attended']).in('player_id', picked0);
            (bks || []).forEach((b) => {
              const x = near.find((y) => y.id === b.session_id);
              if (!x || !overlap(x)) return;
              hits.push({ hard: false, text: `${plNames[b.player_id] || 'A player'} is already booked on "${x.title}" on ${fmtDayLong(x.starts_at)} at ${fmtTime(x.starts_at)}.` });
            });
          }
          const hard = hits.filter((h) => h.hard);
          if (hard.length) {
            await confirmBox('This coach is already booked', `${hard.map((h) => h.text).join(' ')} A coach cannot be in two sessions at once, so change the coach or the time.`, 'Got it', 'ghost');
            return false;
          }
          const soft = hits.filter((h) => !h.hard);
          if (soft.length) {
            const anyway = await confirmBox('This clashes with something', `${soft.map((h) => h.text).join(' ')} Create it anyway?`, 'Create anyway', 'danger');
            if (!anyway) return false;
          }
          let res = await sb.from('sessions').insert(rows).select('id');
          if (res.error && /working hours/i.test(res.error.message) && base.coach_id) {
            const nm = (coaches.find((c) => c.id === base.coach_id) || {}).full_name || 'This coach';
            const from = hhmm(starts); const to = hhmm(ends);
            const add = await confirmBox(`${nm} has no hours then`, `Add ${from} to ${to} on that day to his working hours, then create the session?`, 'Add hours and create', 'lime');
            if (add) {
              const wd = new Date(dayKey(starts) + 'T12:00:00Z').getUTCDay();
              const sh = await sb.from('coach_shifts').insert({ coach_id: base.coach_id, weekday: wd, starts: from + ':00', ends: to + ':00', created_by: uid() });
              if (sh.error) { toast(sh.error.message, 'bad'); return false; }
              res = await sb.from('sessions').insert(rows).select('id');
            }
          }
          if (res.error) { toast(res.error.message, 'bad'); return false; }
          const picked = [...node.querySelectorAll('[data-pl]:checked')].map((i) => i.value);
          let booked = 0; const failed = [];
          for (const row of (res.data || [])) {
            for (const pid of picked) {
              const r = await sb.rpc('staff_book_player', { p_session: row.id, p_player: pid });
              if (r.error) failed.push(r.error.message); else booked++;
            }
          }
          const made = weeks > 1 ? `${weeks} sessions created` : 'Session created';
          if (failed.length) toast(`${made} · ${booked} booked, ${failed.length} not: ${failed[0]}`, 'bad');
          else toast(`${made}${booked ? ` · ${booked} player${booked > 1 ? 's' : ''} booked` : ''}`, 'good');
        }
        refresh();
      },
    }],
  });

  // players can be picked right here on a new session, instead of creating it and going back in
  if (!s) {
    (async () => {
      const { data: pls } = await sb.from('profiles').select('id,full_name,email').eq('role', 'player').eq('status', 'active').order('full_name');
      const box = m.node.querySelector('#plp');
      if (!box) return;
      box.classList.remove('tiny', 'muted');
      if (!(pls || []).length) { box.innerHTML = '<p class="tiny muted" style="margin:0">No active players yet.</p>'; return; }
      (pls || []).forEach((p) => { plNames[p.id] = p.full_name || p.email; });
      box.innerHTML = `<input class="inp" type="search" id="plq" placeholder="Search by name" autocomplete="off" style="margin-bottom:6px"><div class="snote tiny muted" style="margin-bottom:4px"></div><div style="max-height:170px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:6px 8px">
        ${pls.map((p) => `<label class="row" style="gap:8px;padding:5px 0;align-items:center;cursor:pointer"><input type="checkbox" data-pl value="${p.id}" style="width:16px;height:16px;flex:none"><span style="font-size:13.5px">${esc(p.full_name || p.email)}</span></label>`).join('')}
      </div><p class="tiny muted" id="plnote" style="margin:6px 0 0">Nobody picked yet. You can also add players later from the session.</p>`;
      const note = () => {
        const n = m.node.querySelectorAll('[data-pl]:checked').length;
        const wks = Number((m.node.querySelector('#wk') || {}).value || 1);
        const el = m.node.querySelector('#plnote');
        if (!el) return;
        el.textContent = n
          ? `${n} player${n > 1 ? 's' : ''} will be booked${wks > 1 ? ` into all ${wks} weeks` : ''}.`
          : 'Nobody picked yet. You can also add players later from the session.';
      };
      box.querySelectorAll('[data-pl]').forEach((i) => { i.onchange = note; });
      searchRows(box.querySelector('#plq'), [...box.querySelectorAll('label.row')]);
      const wk = m.node.querySelector('#wk');
      if (wk) wk.onchange = note;
    })();
  }
}

async function inviteModal(s) {
  const [{ data: invs }, profs] = await Promise.all([
    sb.from('session_invites').select('player_id').eq('session_id', s.id),
    pmap(),
  ]);
  const has = new Set((invs || []).map((i) => i.player_id));
  const players = profs.rows.filter((p) => p.role === 'player' && p.status === 'active');
  const m = openModal({
    title: 'Invite players',
    hint: `${esc(s.title)} · ${fmtDayLong(s.starts_at)} · ${fmtTime(s.starts_at)}. Invited players see it in their app and can confirm; nobody else can see or book it.`,
    body: players.length ? `<div class="field" style="margin-bottom:8px"><input class="inp" type="search" id="pq" placeholder="Search by name" autocomplete="off"><div class="snote tiny muted" style="margin-top:4px"></div></div><div class="list">${players.map((p) => `
      <label class="item" style="cursor:pointer"><div class="body"><b>${esc(p.full_name || p.email || 'Player')}</b><span>${esc(p.level || 'No level set')}</span></div>
      <input type="checkbox" data-p="${p.id}" ${has.has(p.id) ? 'checked' : ''} style="width:20px;height:20px;accent-color:#58a8c8"></label>`).join('')}</div>`
      : '<div class="empty"><b>No active players</b></div>',
    actions: [{ label: 'Close', cls: 'ghost' }, {
      label: 'Save invites', cls: 'lime', onClick: async (node) => {
        const pick = [...node.querySelectorAll('[data-p]')].filter((c) => c.checked).map((c) => c.dataset.p);
        const add = pick.filter((id) => !has.has(id));
        const drop = [...has].filter((id) => !pick.includes(id));
        try {
          if (add.length) await sb.rpc('invite_players', { p_session: s.id, p_players: add });
          for (const id of drop) await sb.rpc('uninvite_player', { p_session: s.id, p_player: id });
          toast(add.length ? `${add.length} player${add.length === 1 ? '' : 's'} invited` : 'Invites updated', 'good');
          refresh();
        } catch (e) { toast(e.message, 'bad'); return false; }
      },
    }],
  });
  searchRows(m.node.querySelector('#pq'), [...m.node.querySelectorAll('.item')]);
}

async function sessionPlayers(sessionId, s) {
  const { map } = await pmap();
  const canBook = can('bookings.manage');
  let node;
  let all = [];
  let attM = {};
  const ATTL2 = { present: 'Attended', late: 'Attended late', no_show: 'No-show', excused: 'Excused' };
  const load = async () => {
    const { data } = await sb.from('bookings').select('*').eq('session_id', sessionId).order('created_at');
    all = data || [];
    const ar = await sb.from('session_attendance').select('player_id,status,marked_by').eq('session_id', sessionId);
    attM = {}; (ar.data || []).forEach((a) => { attM[a.player_id] = a; });
    const active = all.filter((b) => ['requested', 'confirmed', 'attended'].includes(b.status));
    node.querySelector('#hd').textContent = `${fmtDayLong(s.starts_at)} · ${fmtTime(s.starts_at)} · ${active.length}/${s.capacity} booked`;
    node.querySelector('#bl').innerHTML = all.length ? all.map((b) => {
      const [c, l] = statusBadge(b.status);
      const a = attM[b.player_id];
      const said = b.rsvp === 'yes' ? 'Said: coming' : b.rsvp === 'no' ? 'Said: not coming' : 'Said: no answer';
      const ended = new Date(s.ends_at || s.starts_at).getTime() < Date.now();
      const coach = a ? `Coach: ${ATTL2[a.status] || a.status}${a.marked_by ? ' (' + nameOf(map, a.marked_by) + ')' : ''}` : (ended && b.status === 'confirmed' ? `<b style="color:#ffb3b3">${NOREC}</b>` : 'Coach: not marked yet');
      const flag = a && a.status === 'no_show' && b.rsvp === 'yes' ? ' · confirmed but did not come' : '';
      return `<div class="item"><div class="body"><b>${esc(nameOf(map, b.player_id))}</b><span>${esc(map[b.player_id]?.phone || '')}</span><span class="tiny muted" style="display:block">${said} · ${coach}${flag}</span></div><span class="badge ${c}">${l}</span></div>`;
    }).join('') : `<div class="empty"><b>Nobody booked yet</b></div>`;
  };
  const html = `<div class="tiny muted" id="hd" style="margin-bottom:10px"></div>
    ${canBook ? `<div class="field"><span>Add a player</span><input class="inp" id="ps" placeholder="Search registered players by name or phone" autocomplete="off"></div><div class="list" id="pr" style="margin-bottom:12px"></div>` : ''}
    <div class="list" id="bl"></div>`;
  node = openModal({ title: s.title, hint: '', body: html, actions: [{ label: 'Close', cls: 'ghost' }] }).node;
  await load();
  if (!canBook) return;
  const accs = {};
  const { data: av } = await sb.from('v_player_account').select('player_id,full_name,phone,email,status,total_sessions,used_sessions,booked_sessions');
  (av || []).forEach((r) => { accs[r.player_id] = r; });
  const pr = node.querySelector('#pr');
  const draw = () => {
    const q = node.querySelector('#ps').value.trim().toLowerCase();
    if (!q) { pr.innerHTML = ''; return; }
    const booked = new Set(all.filter((b) => ['requested', 'confirmed', 'attended'].includes(b.status)).map((b) => b.player_id));
    const hits = (av || []).filter((r) => r.status === 'active' && `${r.full_name || ''} ${r.phone || ''} ${r.email || ''}`.toLowerCase().includes(q)).slice(0, 8);
    pr.innerHTML = hits.length ? hits.map((r) => {
      const left = Math.max(Number(r.total_sessions) - Number(r.used_sessions), 0);
      const isIn = booked.has(r.player_id);
      return `<div class="item"><div class="body"><b>${esc(r.full_name || r.email)}</b><span>${esc(r.phone || r.email || '')} · ${r.total_sessions} total, ${r.used_sessions} used, ${left} left</span></div>
        ${isIn ? '<span class="badge g">Booked</span>' : left <= 0 ? '<span class="badge r">No sessions left</span>' : `<button class="btn xs lime" data-add="${r.player_id}">Add</button>`}</div>`;
    }).join('') : `<div class="tiny muted">No registered player matches that.</div>`;
    pr.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        const { error } = await sb.rpc('staff_book_player', { p_session: sessionId, p_player: b.dataset.add });
        if (error) { toast(error.message, 'bad'); b.disabled = false; return; }
        toast('Player booked and notified', 'good');
        await load(); draw();
      };
    });
  };
  node.querySelector('#ps').addEventListener('input', draw);
}

/* =============================================================== bookings */
export async function bookingsPage() {
  const [bks, profs] = await Promise.all([
    sb.from('bookings').select('*, sessions(*)').order('created_at', { ascending: false }).limit(200),
    pmap(),
  ]);
  const all = bks.data || [];
  let tab = 'requested';
  const node = document.createElement('div');

  const act = async (id, status) => {
    const { data, error } = await sb.from('bookings').update({ status }).eq('id', id).select('id');
    if (error) return toast(error.message, 'bad');
    if (!data || !data.length) return toast('You do not have permission to change bookings', 'bad');
    toast(`Marked ${status.replace('_', ' ')}`, 'good'); refresh();
  };

  let fCoach = '', fPlayer = '', fDate = '', fPkg = '';
  const draw = () => {
    let rows = tab === 'all' ? all : all.filter((b) => b.status === tab);
    if (fCoach) rows = rows.filter((b) => (b.sessions || {}).coach_id === fCoach);
    if (fPlayer) rows = rows.filter((b) => (nameOf(profs.map, b.player_id) || '').toLowerCase().includes(fPlayer.toLowerCase()));
    if (fDate) rows = rows.filter((b) => dayKey((b.sessions || {}).starts_at || b.created_at) === fDate);
    if (fPkg) rows = rows.filter((b) => ((b.sessions || {}).title || '').toLowerCase().includes(fPkg.toLowerCase()));
    node.innerHTML = `
      <div class="row" style="gap:8px;margin-bottom:12px;flex-wrap:wrap">
        <select class="inp" id="fc" style="width:auto"><option value="">All coaches</option>${[...new Map(all.map((b) => [(b.sessions || {}).coach_id, (b.sessions || {}).coach_name]).filter(([k]) => k)).entries()].map(([id, n]) => `<option value="${id}" ${fCoach === id ? 'selected' : ''}>${esc(n || 'Coach')}</option>`).join('')}</select>
        <input class="inp" id="fp" placeholder="Player name" value="${esc(fPlayer)}" style="flex:1;min-width:120px">
        <input class="inp" id="fd" type="date" value="${fDate}" style="width:auto">
        <input class="inp" id="fk" placeholder="Package / session" value="${esc(fPkg)}" style="flex:1;min-width:110px">
        ${(fCoach || fPlayer || fDate) ? '<button class="btn xs ghost" id="fclear">Clear</button>' : ''}
      </div>
      <div class="tabs">
        ${[['requested', `Requests (${all.filter((b) => b.status === 'requested').length})`], ['confirmed', 'Confirmed'], ['all', 'All']].map(([k, l]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}
      </div>
      <div class="list">${rows.length ? rows.map((b) => {
        const [c, l] = statusBadge(b.status);
        const s = b.sessions || {};
        return `<div class="item">
          <div class="date"><b>${dnum(s.starts_at || b.created_at)}</b><span>${dmon(s.starts_at || b.created_at)}</span></div>
          <div class="body"><b>${esc(nameOf(profs.map, b.player_id))}</b><span>${esc(s.title || 'Session')} · ${fmtDay(s.starts_at || b.created_at)} ${fmtTime(s.starts_at || b.created_at)}</span>
          <div class="row" style="gap:6px;margin-top:6px"><span class="badge ${c}">${l}</span>${b.attendance_confirmed ? `<span class="badge b">Attending</span>` : ''}</div></div>
          <div class="acts">
            ${!can('bookings.manage') ? '' : b.status === 'requested' ? `<button class="btn xs lime" data-s="${b.id}:confirmed">Confirm</button><button class="btn xs ghost" data-s="${b.id}:rejected">Reject</button>` : ''}
            ${!can('bookings.manage') ? '' : b.status === 'confirmed' ? `<button class="btn xs ghost" data-s="${b.id}:attended">Attended</button><button class="btn xs ghost" data-s="${b.id}:no_show">No show</button><button class="btn xs danger" data-s="${b.id}:cancelled">Cancel</button>` : ''}
          </div></div>`;
      }).join('') : `<div class="empty"><b>Nothing here</b>New requests land in this list.</div>`}</div>`;
    node.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { tab = b.dataset.t; draw(); }; });
    const fc = node.querySelector('#fc'); if (fc) fc.onchange = () => { fCoach = fc.value; draw(); };
    const fp = node.querySelector('#fp'); if (fp) { fp.onchange = () => { fPlayer = fp.value.trim(); draw(); }; }
    const fd = node.querySelector('#fd'); if (fd) fd.onchange = () => { fDate = fd.value; draw(); };
    const fk = node.querySelector('#fk'); if (fk) fk.onchange = () => { fPkg = fk.value.trim(); draw(); };
    const fcl = node.querySelector('#fclear'); if (fcl) fcl.onclick = () => { fCoach = ''; fPlayer = ''; fDate = ''; fPkg = ''; draw(); };
    node.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { const [id, st] = b.dataset.s.split(':'); act(id, st); }; });
  };
  draw();
  return { title: 'Bookings', sub: 'Confirm or reject requests', node };
}

/* =============================================================== players */
export async function playersPage() {
  const node = document.createElement('div');
  let q = '', rows = [], total = 0, acc = {}, timer = null, coaches = [], freezes = [];

  node.innerHTML = `
    <div id="frzbox"></div>
    <div class="row" style="margin-bottom:14px;gap:10px;flex-wrap:wrap">
      <input class="inp" id="q" placeholder="Search name, email or phone" style="max-width:320px" autocomplete="off">
      <span class="small muted" id="cnt"></span>
    </div>
    <div class="list" id="lst"><div class="empty"><b>Searching…</b></div></div>`;

  const fetchRows = async () => {
    const term = q.trim().replace(/[%,()*]/g, ' ').trim();
    let query = sb.from('profiles')
      .select('id,full_name,phone,level,role,status,email,coach_id,notify_prefs,frozen_at', { count: 'exact' })
      .is('archived_at', null)
      .order('status', { ascending: true })
      .order('full_name', { ascending: true })
      .limit(60);
    if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
    const { data, count, error } = await query;
    if (error) { toast(error.message, 'bad'); rows = []; total = 0; return; }
    rows = data || [];
    total = count || 0;
    if (!coaches.length) { const { data: cs } = await sb.from('public_coaches').select('id,full_name'); coaches = cs || []; }
    const { data: fr } = await sb.from('freeze_requests').select('id,player_id,kind,reason,requested_at').eq('status', 'requested').order('requested_at');
    freezes = fr || [];
    acc = {};
    const ids = rows.map((r) => r.id);
    if (ids.length) {
      const { data: ac } = await sb.from('v_player_account').select('*').in('player_id', ids);
      acc = Object.fromEntries((ac || []).map((a) => [a.player_id, a]));
    }
  };

  const paint = () => {
    const lst = node.querySelector('#lst');
    const fz = node.querySelector('#frzbox');
    if (fz) {
      fz.innerHTML = freezes.length ? `<div class="card" style="margin-bottom:14px;border-color:rgba(94,170,202,.45)">
        <div class="between" style="align-items:flex-start;flex-wrap:wrap;gap:8px"><div><h3 style="margin:0">Freeze requests (${freezes.length})</h3>
        <p class="hint">A player asked to stop for a while. Approving takes him off the schedule and keeps his sessions and balance untouched.</p></div></div>
        <div class="list" style="margin-top:12px">${freezes.map((f) => {
          const nm = nameOf(Object.fromEntries(rows.map((r) => [r.id, r])), f.player_id);
          return `<div class="item"><div class="body"><b>${esc(nm)}</b><span>${f.kind === 'return' ? 'Wants to come back' : (f.reason ? esc(f.reason) : 'No reason given')} · asked ${rel(f.requested_at)}</span></div>
          <div class="acts"><button class="btn xs lime" data-fok="${f.id}">${f.kind === 'return' ? 'Bring back' : 'Approve'}</button><button class="btn xs ghost" data-fno="${f.id}">Decline</button></div></div>`;
        }).join('')}</div></div>` : '';
      fz.querySelectorAll('[data-fok]').forEach((b) => {
        b.onclick = async () => {
          const f = freezes.find((x) => x.id === b.dataset.fok);
          if (!f) return;
          b.disabled = true;
          try {
            if (f.kind === 'return') { const { data } = await sb.rpc('end_freeze', { p_user: f.player_id }); toast(`Back on: ${data && data.restored ? data.restored + ' booking(s) put back' : 'no bookings to put back'}`, 'good'); }
            else { await sb.rpc('decide_freeze', { p_id: f.id, p_approve: true, p_note: null }); toast('Freeze approved. He is off the schedule.', 'good'); }
            refresh();
          } catch (e) { toast(e.message, 'bad'); b.disabled = false; }
        };
      });
      fz.querySelectorAll('[data-fno]').forEach((b) => {
        b.onclick = () => {
          const f = freezes.find((x) => x.id === b.dataset.fno);
          if (!f) return;
          openModal({ title: 'Decline this request', hint: 'The player sees your note, so keep it short and clear.',
            body: `<label class="field"><span>Note (optional)</span><input class="inp" id="fn" placeholder="Talk to us about the dates"></label>`,
            actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Decline', cls: 'danger', onClick: async (n) => {
              try { await sb.rpc('decide_freeze', { p_id: f.id, p_approve: false, p_note: n.querySelector('#fn').value.trim() || null }); toast('Declined', 'good'); refresh(); }
              catch (e) { toast(e.message, 'bad'); return false; }
            } }] });
        };
      });
    }
    node.querySelector('#cnt').textContent = rows.length ? `${rows.length} of ${total} ${total === 1 ? 'person' : 'people'}` : '';
    lst.innerHTML = rows.length ? rows.map((p) => {
      const a = acc[p.id] || {};
      const owed = Math.max(Number(a.charged || 0) - Number(a.paid || 0), 0);
      const left = Math.max(Number(a.total_sessions || 0) - Number(a.used_sessions || 0), 0);
      const [c, l] = statusBadge(p.status);
      return `<div class="item">
        <div class="av" style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--brand),#2b6c88);display:grid;place-items:center;font-weight:700;color:#06121a;flex:none">${esc((p.full_name || p.email || '?').trim()[0].toUpperCase())}</div>
        <div class="body"><b>${esc(p.full_name || p.email)}</b><span>${p.role === 'coach' ? 'Coach' : p.role === 'admin' ? 'Admin' : 'Player'}${p.level ? ' · ' + esc(p.level) : ''}${p.phone ? ' · ' + esc(p.phone) : ''}${p.role === 'player' && p.coach_id ? ' · Coach ' + esc((coaches.find((c) => c.id === p.coach_id) || {}).full_name || '') : ''}</span>
        <div class="row" style="gap:6px;margin-top:6px"><span class="badge ${c}">${l}</span>${p.role === 'player' ? `<span class="badge n">${Number(a.total_sessions || 0)} total</span><span class="badge n">${Number(a.used_sessions || 0)} used</span><span class="badge ${left > 0 ? 'g' : 'r'}">${left} left</span>${owed > 0 ? `<span class="badge y">${money(owed)} EGP owed</span>` : ''}` : ''}</div></div>
        <div class="acts">
          ${p.role === 'player' ? `<a class="btn xs ghost" href="#/staff/player/${p.id}">Record</a>` : ''}
          ${p.status === 'pending' && can('players.manage') ? `<button class="btn xs lime" data-approve="${p.id}">Approve</button>` : ''}
          ${can('players.manage') && p.role === 'player' && p.status === 'active' ? `<button class="btn xs ghost" data-credits="${p.id}">Add sessions</button>` : ''}
          ${can('staff.manage') && p.role === 'player' && p.status === 'active' ? `<button class="btn xs ghost" data-coach="${p.id}">Make coach</button>` : ''}
          ${can('staff.manage') && p.role !== 'admin' ? `<button class="btn xs ghost" data-mkadmin="${p.id}">Make admin</button>` : ''}
          ${can('players.manage') && p.status === 'active' && p.role === 'player' ? `<button class="btn xs danger" data-suspend="${p.id}">Suspend</button>` : ''}
          ${can('players.manage') && p.status === 'suspended' ? `<button class="btn xs ghost" data-approve="${p.id}">Reactivate</button>` : ''}
          ${can('players.manage') && p.status === 'frozen' ? `<button class="btn xs lime" data-thaw="${p.id}">End freeze</button>` : ''}
          ${can('players.manage') && p.role === 'player' ? `<button class="btn xs ghost" data-notif="${p.id}">Notifications</button>` : ''}
        </div></div>`;
    }).join('') : `<div class="empty"><b>${q ? 'Nobody matches that' : 'No players yet'}</b>${q ? 'Try a different name, email or phone.' : 'Sign-ups show up here for approval.'}</div>`;

    const role = async (id, r, st) => {
      const patch = {};
      if (r) patch.role = r;
      if (st) patch.status = st;
      const { error } = await sb.from('profiles').update(patch).eq('id', id);
      if (error) return toast(error.message, 'bad');
      toast('Updated', 'good'); refresh();
    };
    lst.querySelectorAll('[data-approve]').forEach((b) => { b.onclick = () => role(b.dataset.approve, 'player', 'active'); });
    lst.querySelectorAll('[data-suspend]').forEach((b) => { b.onclick = () => role(b.dataset.suspend, 'player', 'suspended'); });
    lst.querySelectorAll('[data-coach]').forEach((b) => { b.onclick = async () => { if (await confirmBox('Make this player a coach?', 'They get access to the staff area: sessions, bookings and evaluations.', 'Make coach')) role(b.dataset.coach, 'coach', 'active'); }; });
    lst.querySelectorAll('[data-mkadmin]').forEach((b) => { b.onclick = async () => { const who = rows.find((r) => r.id === b.dataset.mkadmin); if (await confirmBox('Give admin access?', `${(who && (who.full_name || who.email)) || 'This account'} gets the whole staff area: money, settings, team, and the ability to make other people admin.`, 'Make admin')) role(b.dataset.mkadmin, 'admin', 'active'); }; });
    lst.querySelectorAll('[data-credits]').forEach((b) => { b.onclick = () => creditsModal(b.dataset.credits, rows.find((r) => r.id === b.dataset.credits)); });
    lst.querySelectorAll('[data-thaw]').forEach((b) => {
      b.onclick = async () => {
        if (!(await confirmBox('End this freeze?', 'The player goes back on the schedule and his earlier upcoming bookings are put back where there is room.', 'End freeze'))) return;
        b.disabled = true;
        try { const { data } = await sb.rpc('end_freeze', { p_user: b.dataset.thaw }); toast(`Active again${data && data.restored ? ', ' + data.restored + ' booking(s) put back' : ''}`, 'good'); refresh(); }
        catch (e) { toast(e.message, 'bad'); b.disabled = false; }
      };
    });
    lst.querySelectorAll('[data-notif]').forEach((b) => {
      b.onclick = () => {
        const p = rows.find((r) => r.id === b.dataset.notif); if (!p) return;
        const prefs = p.notify_prefs || {};
        const KEYS = [['bookings', 'Booking updates'], ['reminders', 'Session reminders'], ['slots', 'Open slots'], ['packages', 'Package alerts'], ['payments', 'Payment reminders'], ['announcements', 'Academy news']];
        openModal({ title: `Notifications · ${p.full_name || p.email}`, hint: 'Everything is on unless you switch it off here. This only changes what this one person receives.',
          body: `<div class="list">${KEYS.map(([k, t]) => `<div class="item" style="align-items:center"><div class="body"><b>${t}</b></div>
            <label class="switch"><input type="checkbox" data-pk="${k}" ${prefs[k] === false ? '' : 'checked'}><span></span></label></div>`).join('')}</div>`,
          actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Save', cls: 'lime', onClick: async (n) => {
            const next = { ...prefs };
            n.querySelectorAll('[data-pk]').forEach((el) => { next[el.dataset.pk] = el.checked; });
            const { error } = await sb.from('profiles').update({ notify_prefs: next }).eq('id', p.id);
            if (error) { toast(error.message, 'bad'); return false; }
            toast('Saved', 'good'); refresh();
          } }] });
      };
    });
  };

  const load = async () => {
    node.querySelector('#lst').innerHTML = `<div class="empty"><b>Searching…</b></div>`;
    await fetchRows();
    paint();
  };

  const input = node.querySelector('#q');
  input.oninput = () => {
    q = input.value;
    clearTimeout(timer);
    timer = setTimeout(load, 300);
  };

  await load();
  return { title: state.me.role === 'coach' ? 'My players' : 'Players', sub: state.me.role === 'coach' ? 'Players assigned to you or on your sessions' : 'Approvals, packages, roles', node };
}

export async function creditsModal(playerId, p) {
  const { data: packs } = await sb.from('packages').select('*').eq('active', true).order('sort');
  const m = openModal({
    title: 'Add sessions', hint: `For ${p?.full_name || 'player'}. This shows up in their account and balance. The start date is only a record. Sessions never expire by time.`,
    body: `
      <label class="field"><span>Package</span><select class="inp" id="pk"><option value="">Custom</option>${(packs || []).map((k) => `<option value="${k.id}" data-s="${k.sessions}" data-p="${k.price}" data-n="${esc(k.name)}">${esc(k.name)} · ${k.sessions} sessions · ${money(k.price)} EGP</option>`).join('')}</select></label>
      <div class="grid2" style="gap:12px">
        <label class="field"><span>Label</span><input class="inp" id="lb" value="Package"></label>
        <label class="field"><span>Sessions</span><input class="inp" id="se" type="number" min="1" value="8"></label>
        <label class="field"><span>Price (EGP)</span><input class="inp" id="pr" type="number" min="0" step="50" value="0"></label>
        <label class="field"><span>Pay by (optional)</span><input class="inp" id="du" type="date"></label>
        <label class="field"><span>Start date (record only)</span><input class="inp" id="sd" type="date" value="${todayStr()}"></label>
        <label class="field"><span>Already used before today</span><input class="inp" id="ub" type="number" min="0" value="0"></label>
      </div>
      <div class="tiny muted" id="pv" style="margin-top:6px"></div>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: 'Add', cls: 'lime', onClick: async (node) => {
        const pk = node.querySelector('#pk');
        const opt = pk.selectedOptions[0];
        const body = {
          player_id: playerId,
          package_id: pk.value || null,
          label: pk.value ? opt.dataset.n : node.querySelector('#lb').value.trim() || 'Package',
          sessions: Number(node.querySelector('#se').value) || 1,
          price: Number(node.querySelector('#pr').value) || 0,
          due_date: node.querySelector('#du').value || null,
          created_by: uid(),
        };
        const sd = node.querySelector('#sd').value || todayStr();
        const ub = Math.max(Number(node.querySelector('#ub').value) || 0, 0);
        if (ub > body.sessions) { toast('Already used cannot be more than the sessions in the package', 'bad'); return false; }
        body.starts_on = sd; body.used_before = ub;
        const { error } = await sb.from('credits').insert(body);
        if (error) { toast(error.message, 'bad'); return false; }
        toast('Sessions added, player notified', 'good'); refresh();
      },
    }],
  });
  m.node.querySelector('#pk').addEventListener('change', (e) => {
    const o = e.target.selectedOptions[0];
    if (!e.target.value) return;
    const box = e.target.closest('.box');
    box.querySelector('#lb').value = o.dataset.n; box.querySelector('#se').value = o.dataset.s; box.querySelector('#pr').value = o.dataset.p;
  });
  const bx = m.node;
  const pv = () => {
    const se = Number(bx.querySelector('#se').value) || 0, ub = Math.max(Number(bx.querySelector('#ub').value) || 0, 0), sd = bx.querySelector('#sd').value;
    if (!sd) return;
    bx.querySelector('#pv').innerHTML = `Player will see: <b style="color:var(--tx)">${se} total, ${ub} used, ${Math.max(se - ub, 0)} left</b>`;
  };
  ['#se', '#ub', '#sd', '#pk'].forEach((q) => { bx.querySelector(q).addEventListener('input', pv); bx.querySelector(q).addEventListener('change', pv); });
  pv();
}

/* =============================================================== payments */
const KINDLBL = { payment: 'Payment', session: 'Session taken', other: 'Other' };

export async function paymentsPage() {
  const [pays, profs, mv, dbts] = await Promise.all([
    sb.from('payments').select('*').order('created_at', { ascending: false }).limit(200),
    pmap(),
    can('money.report') ? sb.from('v_money').select('*').maybeSingle() : Promise.resolve({ data: null }),
    can('payments.view') ? sb.from('session_debts').select('*').order('created_at', { ascending: false }).limit(60) : Promise.resolve({ data: [] }),
  ]);
  const debts = dbts.data || [];
  const all = pays.data || [];
  const pending = all.filter((p) => p.status === 'pending');
  const m = mv.data;
  const node = document.createElement('div');

  const act = async (id, status) => {
    const { error } = await sb.from('payments').update({ status }).eq('id', id);
    if (error) return toast(error.message, 'bad');
    toast(status === 'confirmed' ? 'Payment confirmed, player notified' : 'Payment rejected', 'good'); refresh();
  };

  node.innerHTML = `
    ${m ? `<div class="grid4" style="margin-bottom:18px">
      ${stat('Collected', money(m.collected), 'EGP')}
      ${stat('Outstanding', money(m.outstanding), 'EGP', Number(m.outstanding) > 0 ? 'acc' : '')}
      ${stat('Awaiting confirmation', money(m.pending), 'EGP', m.pending_count ? 'acc' : '')}
      ${stat('This month', money(m.collected_month), 'EGP')}
    </div>` : ''}
    <div class="between" style="margin-bottom:14px;flex-wrap:wrap;gap:10px">
      <div><h3 style="margin:0;font-size:16px">Waiting for confirmation (${pending.length})</h3>
        <p class="tiny muted" style="margin:4px 0 0">Check the InstaPay transfer on WhatsApp, then confirm here. Nothing is uploaded or stored.</p></div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn ghost sm" id="manual">${icon('plus', 15)} Record cash payment</button>
        <button class="btn ghost sm" id="debt">${icon('plus', 15)} Session he owes</button>
      </div>
    </div>
    <div class="list">${pending.length ? pending.map((p) => `
      <div class="item" style="flex-wrap:wrap"><div class="body"><b>${money(p.amount)} EGP · ${esc(nameOf(profs.map, p.player_id))}</b>
      <span>${esc(p.method)}${p.reference ? ' · ref ' + esc(p.reference) : ''}${p.note ? ' · ' + esc(p.note) : ''} · ${rel(p.created_at)}</span>
      </div>
      <div class="acts"><button class="btn xs lime" data-c="${p.id}">Confirm</button><button class="btn xs ghost" data-r="${p.id}">Reject</button></div></div>`).join('')
      : `<div class="empty"><b>Nothing pending</b>Player payment reports land here.</div>`}</div>
    <div class="between" style="margin:26px 0 12px;flex-wrap:wrap;gap:10px">
      <h3 style="margin:0;font-size:15px">History</h3>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <input class="inp" id="fp" placeholder="Player name" style="flex:1;min-width:120px">
        <input class="inp" id="fd" type="date" style="width:auto">
        <select class="inp" id="fs" style="width:auto"><option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="rejected">Rejected</option></select>
      </div>
    </div>
    <div class="card tight tblwrap"><table class="tbl"><thead><tr><th>When</th><th>Player</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead><tbody id="pbody">
      ${all.filter((p) => p.status !== 'pending').slice(0, 60).map((p) => {
        const [c, l] = statusBadge(p.status);
        return `<tr><td>${fmtDay(p.created_at)}</td><td>${esc(nameOf(profs.map, p.player_id))}</td><td>${money(p.amount)}</td><td>${esc(KINDLBL[p.kind] || p.method)}${p.note ? ' · ' + esc(p.note) : ''}</td><td><span class="badge ${c}">${l}</span></td></tr>`;
      }).join('') || `<tr><td colspan="5" class="muted">No payments yet</td></tr>`}
    </tbody></table></div>
    <div class="between" style="margin:26px 0 12px;flex-wrap:wrap;gap:10px">
      <div><h3 style="margin:0;font-size:15px">Owed for sessions (${debts.length})</h3>
        <p class="tiny muted" style="margin:4px 0 0">A session a player took and has not paid for. This is not money received: it adds to what he owes.</p></div>
    </div>
    <div class="list" id="debtlist">${debts.length ? debts.map((d) => `<div class="item"><div class="body"><b>${money(d.amount)} EGP · ${esc(nameOf(profs.map, d.player_id))}</b><span>${fmtDay(d.taken_on || d.created_at)}${d.note ? ' · ' + esc(d.note) : ''}</span></div><button class="btn xs ghost" data-undebt="${d.id}">Remove</button></div>`).join('') : `<div class="empty"><b>Nothing owed</b>Use Session he owes to log one.</div>`}</div>`;

  const paintRows = () => {
    const body = node.querySelector('#pbody');
    if (!body) return;
    const fpl = (node.querySelector('#fp').value || '').toLowerCase();
    const fd = node.querySelector('#fd').value;
    const fs = node.querySelector('#fs').value;
    const rows = all.filter((p) => p.status !== 'pending')
      .filter((p) => !fpl || (nameOf(profs.map, p.player_id) || '').toLowerCase().includes(fpl))
      .filter((p) => !fd || dayKey(p.created_at) === fd)
      .filter((p) => !fs || p.status === fs)
      .slice(0, 60);
    body.innerHTML = rows.map((p) => {
      const [c, l] = statusBadge(p.status);
      return `<tr><td>${fmtDay(p.created_at)}</td><td>${esc(nameOf(profs.map, p.player_id))}</td><td>${money(p.amount)}</td><td>${esc(KINDLBL[p.kind] || p.method)}${p.note ? ' · ' + esc(p.note) : ''}</td><td><span class="badge ${c}">${l}</span></td></tr>`;
    }).join('') || `<tr><td colspan="5" class="muted">Nothing matches</td></tr>`;
  };
  ['#fp', '#fd', '#fs'].forEach((sel) => { const el = node.querySelector(sel); if (el) el.onchange = paintRows; });
  node.querySelectorAll('[data-c]').forEach((b) => {
    b.onclick = async () => {
      const pay = pending.find((x) => x.id === b.dataset.c);
      if (pay && pay.method === 'instapay' && !(await confirmBox('Confirm this InstaPay payment?', `${money(pay.amount)} EGP from ${nameOf(profs.map, pay.player_id)}${pay.reference ? ' · ref ' + pay.reference : ''}. Confirm only after you checked the transfer on WhatsApp.`, 'Confirm payment'))) return;
      act(b.dataset.c, 'confirmed');
    };
  });
  node.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => act(b.dataset.r, 'rejected'); });
  node.querySelector('#manual').onclick = () => {
    const players = profs.rows.filter((p) => p.role === 'player');
    const m = openModal({
      title: 'Record a payment', hint: 'Cash or bank transfer already received. This confirms immediately.',
      body: `<label class="field"><span>Player</span><select class="inp" id="pl">${players.map((p) => `<option value="${p.id}">${esc(p.full_name || p.email)}</option>`).join('')}</select></label>
        <div class="grid2" style="gap:12px"><label class="field"><span>Amount (EGP)</span><input class="inp" id="am" type="number" min="1" step="50" value=""></label>
        <label class="field"><span>Method</span><select class="inp" id="me"><option value="cash">Cash</option><option value="bank">Bank</option><option value="instapay">InstaPay</option><option value="other">Other</option></select></label></div>
        <label class="field"><span>What is it for</span><select class="inp" id="kd"><option value="payment">A payment he made</option><option value="session">A session he took for this amount</option><option value="other">Something else</option></select></label>
        <label class="field"><span>Note</span><input class="inp" id="nt" placeholder="optional"></label>
        <p class="tiny muted" style="margin:0">This only records the money. It does not add or deduct any session from his balance.</p>`,
      actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: 'Record', cls: 'lime', onClick: async (node) => {
          const amount = Number(node.querySelector('#am').value);
          if (!amount) { toast('Enter an amount', 'bad'); return false; }
          const { error } = await sb.from('payments').insert({ player_id: node.querySelector('#pl').value, amount, method: node.querySelector('#me').value, note: node.querySelector('#nt').value.trim() || null, kind: node.querySelector('#kd').value, status: 'confirmed', created_by: uid(), confirmed_by: uid() });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Payment recorded', 'good'); refresh();
        },
      }],
    });
    searchSelect(m.node.querySelector('#pl'));
  };
  node.querySelector('#debt').onclick = () => {
    const players = profs.rows.filter((p) => p.role === 'player');
    const m = openModal({
      title: 'Session he owes', hint: 'A session a player took and has not paid for. It adds to what he owes. It is not a payment.',
      body: `<label class="field"><span>Player</span><select class="inp" id="dpl">${players.map((p) => `<option value="${p.id}">${esc(p.full_name || p.email)}</option>`).join('')}</select></label>
        <div class="grid2" style="gap:12px"><label class="field"><span>Amount (EGP)</span><input class="inp" id="dam" type="number" min="1" step="50"></label>
        <label class="field"><span>Day he took it</span><input class="inp" id="ddt" type="date" value="${todayStr()}"></label></div>
        <label class="field"><span>What for</span><input class="inp" id="dnt" placeholder="e.g. private session with omar"></label>`,
      actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: 'Record', cls: 'lime', onClick: async (n) => {
          const amount = Number(n.querySelector('#dam').value);
          if (!amount) { toast('Enter an amount', 'bad'); return false; }
          const { error } = await sb.from('session_debts').insert({
            player_id: n.querySelector('#dpl').value, amount,
            taken_on: n.querySelector('#ddt').value || todayStr(),
            note: n.querySelector('#dnt').value.trim() || null, created_by: uid(),
          });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Logged. It shows now in what he owes.', 'good'); refresh();
        },
      }],
    });
    searchSelect(m.node.querySelector('#dpl'));
  };
  node.querySelectorAll('[data-undebt]').forEach((b) => {
    b.onclick = async () => {
      if (!(await confirmBox('Remove this?', 'It stops counting against what he owes. No money moves.', 'Remove', 'danger'))) return;
      const { error } = await sb.from('session_debts').delete().eq('id', b.dataset.undebt);
      if (error) return toast(error.message, 'bad');
      toast('Removed', 'good'); refresh();
    };
  });
  return { title: 'Payments', sub: 'Confirm InstaPay, record cash', node };
}

/* =============================================================== evaluations */
export async function evalsPage() {
  const [{ data: pls }, { data: evs }] = await Promise.all([
    sb.from('profiles').select('id,full_name,email').eq('role', 'player').eq('status', 'active').is('archived_at', null).order('full_name').limit(300),
    sb.from('evaluations').select('*').order('created_at', { ascending: false }).limit(40),
  ]);
  const players = pls || [];
  const evIds = [...new Set((evs || []).map((e) => e.player_id))];
  let nmap = {};
  if (evIds.length) {
    const { data: ns } = await sb.from('profiles').select('id,full_name,email').in('id', evIds);
    nmap = Object.fromEntries((ns || []).map((x) => [x.id, x]));
  }
  const node = document.createElement('div');
  node.innerHTML = `
    <div class="grid2" style="align-items:start">
      <div class="card">
        <h3 style="margin:0 0 4px">New evaluation</h3>
        <p class="hint">Tap a score for each shot and skill: 1 needs work, 5 strong. Skip anything you did not see today. They see it in their account straight away.</p>
        <label class="field" style="margin-top:14px"><span>Player</span><select class="inp" id="pl">${players.map((p) => `<option value="${p.id}">${esc(p.full_name || p.email)}</option>`).join('')}</select></label>
        <label class="field"><span>Overall <b id="ovl" style="color:var(--accent)">7</b>/10</span><input type="range" id="ov" min="1" max="10" value="7" style="width:100%"></label>
        ${EVAL_GROUPS.map((g) => `
          <div class="evalgrp">
            <div class="evalgrp-h">${esc(g.label)}<span class="tiny muted">${esc(g.hint)}</span></div>
            ${g.items.map(([k, l]) => `<div class="evalrow"><span class="nm">${esc(l)}</span><div class="sc" data-k="${k}">${[1, 2, 3, 4, 5].map((s) => `<button type="button" data-s="${s}" aria-label="${esc(l)} ${s}">${s}</button>`).join('')}</div></div>`).join('')}
          </div>`).join('')}
        <label class="field" style="margin-top:16px"><span>What happened</span><textarea class="inp" id="su" placeholder="Worked on the backhand return, movement improved, still late on the split step."></textarea></label>
        <label class="field"><span>Focus next</span><textarea class="inp" id="fn" placeholder="Split step before the return, 10 minutes of wall work before every session."></textarea></label>
        <label class="field"><span>Strengths</span><textarea class="inp" id="st" placeholder="Net play, first serve"></textarea></label>
        <label class="field"><span>Weaknesses</span><textarea class="inp" id="wk" placeholder="Loses height on the bandeja, slow to recover"></textarea></label>
        <label class="field"><span>Areas to improve</span><textarea class="inp" id="im" placeholder="Footwork into the backhand corner, patience in the rally"></textarea></label>
        <button class="btn lime wide" id="save">Save evaluation</button>
      </div>
      <div>
        <h3 style="margin:0 0 12px;font-size:15px">Recent</h3>
        <div class="list">${(evs || []).length ? (evs || []).map((e) => `
          <div class="item"><div class="date"><b>${e.overall}</b><span>/10</span></div>
          <div class="body"><b>${esc(nameOf(nmap, e.player_id))}</b><span>${esc((e.focus_next || e.summary || '').slice(0, 90))}</span></div>
          <span class="tiny muted">${rel(e.created_at)}</span></div>`).join('') : `<div class="empty"><b>No evaluations yet</b></div>`}</div>
      </div>
    </div>`;

  const ov = node.querySelector('#ov');
  const ovl = node.querySelector('#ovl');
  const picks = {};
  let ovTouched = false;
  ov.oninput = () => { ovTouched = true; ovl.textContent = ov.value; };
  node.querySelectorAll('.sc').forEach((box) => {
    box.onclick = (ev) => {
      const b = ev.target.closest('button[data-s]');
      if (!b) return;
      const s = Number(b.dataset.s);
      picks[box.dataset.k] = s;
      box.querySelectorAll('button').forEach((x) => {
        const n = Number(x.dataset.s);
        x.classList.toggle('on', n <= s);
        x.classList.toggle('pick', n === s);
      });
      if (!ovTouched) {
        const vals = Object.values(picks);
        if (vals.length) {
          const avg = vals.reduce((a, c) => a + c, 0) / vals.length;
          ov.value = String(Math.max(1, Math.min(10, Math.round(avg * 2))));
          ovl.textContent = ov.value;
        }
      }
    };
  });
  node.querySelector('#save').onclick = async () => {
    const btn = node.querySelector('#save'); btn.disabled = true;
    const body = {
      player_id: node.querySelector('#pl').value, coach_id: uid(),
      overall: Number(ov.value), skills: { _v: 2, ...picks },
      summary: node.querySelector('#su').value.trim() || null,
      focus_next: node.querySelector('#fn').value.trim() || null,
      strengths: node.querySelector('#st').value.trim() || null,
      weaknesses: node.querySelector('#wk').value.trim() || null,
      improvements: node.querySelector('#im').value.trim() || null,
    };
    const { error } = await sb.from('evaluations').insert(body);
    btn.disabled = false;
    if (error) return toast(error.message, 'bad');
    toast('Evaluation saved, player notified', 'good'); refresh();
  };
  searchSelect(node.querySelector('#pl'));
  return { title: 'Evaluations', sub: 'Score every shot, set the next focus', node };
}

/* =============================================================== packages */
export async function packagesPage() {
  const { data } = await sb.from('packages').select('*').order('sort');
  const list = data || [];
  const node = document.createElement('div');
  node.innerHTML = `<div class="between" style="margin-bottom:14px"><h3 style="margin:0;font-size:16px">Packages (${list.length})</h3><button class="btn lime sm" id="new">${icon('plus', 15)} New package</button></div>
    <div class="list">${list.length ? list.map((p) => `
      <div class="item"><div class="body"><b>${esc(p.name)} · ${p.sessions} sessions</b><span>${money(p.price)} EGP${p.description ? ' · ' + esc(p.description) : ''}</span></div>
      <div class="acts"><span class="badge ${p.active ? 'g' : 'n'}">${p.active ? 'Active' : 'Hidden'}</span><button class="btn xs ghost" data-e="${p.id}">Edit</button></div></div>`).join('')
      : `<div class="empty"><b>No packages yet</b>Add your first one, it appears on the site instantly.</div>`}</div>`;
  const modal = (p) => openModal({
    title: p ? 'Edit package' : 'New package',
    body: `<label class="field"><span>Name</span><input class="inp" id="n" value="${esc(p?.name || '')}" placeholder="8 sessions"></label>
      <div class="grid2" style="gap:12px"><label class="field"><span>Sessions</span><input class="inp" id="s" type="number" min="1" value="${p?.sessions || 8}"></label>
      <label class="field"><span>Price (EGP)</span><input class="inp" id="p" type="number" min="0" step="50" value="${p?.price || 0}"></label></div>
      <label class="field"><span>Description</span><input class="inp" id="d" value="${esc(p?.description || '')}" placeholder="Valid 8 weeks, group sessions"></label>
      <label class="field"><span>Visible on site</span><select class="inp" id="a"><option value="true" ${p?.active !== false ? 'selected' : ''}>Yes</option><option value="false" ${p?.active === false ? 'selected' : ''}>No</option></select></label>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: 'Save', cls: 'lime', onClick: async (node) => {
        const body = { name: node.querySelector('#n').value.trim(), sessions: Number(node.querySelector('#s').value), price: Number(node.querySelector('#p').value), description: node.querySelector('#d').value.trim() || null, active: node.querySelector('#a').value === 'true' };
        if (!body.name) { toast('Give it a name', 'bad'); return false; }
        const q = p ? sb.from('packages').update(body).eq('id', p.id).select('id') : sb.from('packages').insert(body).select('id');
        const { data, error } = await q; if (error) { toast(error.message, 'bad'); return false; }
        if (!data || !data.length) { toast('You do not have permission to edit packages and prices', 'bad'); return false; }
        toast('Saved', 'good'); refresh();
      },
    }],
  });
  node.querySelector('#new').onclick = () => modal(null);
  node.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => modal(list.find((x) => x.id === b.dataset.e)); });
  return { title: 'Packages', sub: 'Pricing shown on the site', node };
}

/* =============================================================== courts */
export async function courtsPage() {
  const { data } = await sb.from('courts').select('*').order('name');
  const list = data || [];
  const node = document.createElement('div');
  node.innerHTML = `<div class="between" style="margin-bottom:14px"><h3 style="margin:0;font-size:16px">Courts (${list.length})</h3><button class="btn lime sm" id="new">${icon('plus', 15)} Add court</button></div>
    <div class="list">${list.map((c) => `<div class="item"><div class="body"><b>${esc(c.name)}</b><span>${c.active ? 'Active' : 'Hidden'}</span></div><button class="btn xs ghost" data-t="${c.id}" data-a="${c.active}">${c.active ? 'Hide' : 'Show'}</button></div>`).join('') || `<div class="empty"><b>No courts yet</b>Add the courts you play on.</div>`}</div>`;
  node.querySelector('#new').onclick = () => openModal({
    title: 'Add court', body: `<label class="field"><span>Name</span><input class="inp" id="n" placeholder="Court 1"></label>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Add', cls: 'lime', onClick: async (node) => {
      const n = node.querySelector('#n').value.trim(); if (!n) { toast('Name it', 'bad'); return false; }
      const { error } = await sb.from('courts').insert({ name: n }); if (error) { toast(error.message, 'bad'); return false; } refresh();
    } }],
  });
  node.querySelectorAll('[data-t]').forEach((b) => { b.onclick = async () => { await sb.from('courts').update({ active: b.dataset.a !== 'true' }).eq('id', b.dataset.t); refresh(); }; });
  return { title: 'Courts', sub: 'Where you play', node };
}

/* =============================================================== announcements */
export async function announcePage() {
  const { data } = await sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(30);
  const list = data || [];
  const node = document.createElement('div');
  node.innerHTML = `
    <div class="grid2" style="align-items:start">
      <div class="card">
        <h3 style="margin:0 0 4px">Send an announcement</h3>
        <p class="hint">Everyone active gets it in their notifications, and on their phone if they enabled push.</p>
        <label class="field" style="margin-top:14px"><span>Type</span><select class="inp" id="k"><option value="announcement">Announcement</option><option value="offer">Offer</option><option value="schedule">Schedule change</option><option value="coach_court">Coach or court change</option></select></label>
        <label class="field"><span>Title</span><input class="inp" id="t" placeholder="Friday match play is on"></label>
        <label class="field"><span>Message</span><textarea class="inp" id="b" placeholder="Doors open at 6, first point at 6:30. Bring water."></textarea></label>
        <button class="btn lime wide" id="send">Send to everyone</button>
      </div>
      <div><h3 style="margin:0 0 12px;font-size:15px">Sent</h3>
      <div class="list">${list.length ? list.map((a) => `<div class="item"><div class="body"><b>${esc(a.title)}</b><span>${esc((a.body || '').slice(0, 100))}</span></div><span class="tiny muted">${rel(a.created_at)}</span></div>`).join('') : `<div class="empty"><b>Nothing sent yet</b></div>`}</div></div>
    </div>`;
  node.querySelector('#send').onclick = async () => {
    const title = node.querySelector('#t').value.trim(), body = node.querySelector('#b').value.trim();
    if (!title || !body) return toast('Title and message are required', 'bad');
    if (!(await confirmBox('Send to everyone?', `${title} goes to every active player, coach and admin.`, 'Send', 'lime'))) return;
    const { error } = await sb.from('announcements').insert({ kind: node.querySelector('#k').value, title, body, created_by: uid() });
    if (error) return toast(error.message, 'bad');
    toast('Sent', 'good'); refresh();
  };
  return { title: 'Announcements', sub: 'Talk to the whole academy', node };
}

/* =============================================================== settings */
export async function settingsPage() {
  await loadSettings();
  const FIELDS = [
    ['academy_name', 'Academy name', 'text'],
    ['location', 'Location line', 'text'],
    ['academy_phone', 'Phone number', 'tel'],
    ['whatsapp', 'WhatsApp number (with country code)', 'tel'],
    ['instapay_handle', 'InstaPay handle', 'text'],
    ['instapay_name', 'InstaPay account name', 'text'],
    ['instapay_whatsapp', 'WhatsApp number customers send transfer screenshots to', 'tel'],
    ['cancel_hours', 'Free cancellation window (hours)', 'number'],
    ['auto_confirm', 'Auto-confirm bookings', 'bool'],
    ['allow_drop_in', 'Allow drop-in when a player has no sessions left', 'bool'],
    ['drop_in_price', 'Drop-in price (EGP)', 'number'],
  ];
  const node = document.createElement('div');
  node.innerHTML = `
    <div class="grid2" style="align-items:start">
      <div class="card">
        <h3 style="margin:0 0 4px">Academy settings</h3>
        <p class="hint">These drive what players see: the InstaPay handle on the payment page, the phone number on the site, and how bookings behave.</p>
        <div style="margin-top:16px">
          ${FIELDS.map(([k, l, t]) => t === 'bool'
            ? `<label class="field"><span>${l}</span><select class="inp" data-k="${k}"><option value="true" ${setting(k) === 'true' ? 'selected' : ''}>Yes</option><option value="false" ${setting(k) !== 'true' ? 'selected' : ''}>No</option></select></label>`
            : `<label class="field"><span>${l}</span><input class="inp" data-k="${k}" type="${t}" value="${esc(setting(k))}"></label>`).join('')}
        </div>
        <button class="btn lime wide" id="save">Save settings</button>
        <p class="tiny muted" style="margin:14px 0 0">App build <b>${esc(BUILD_ID)}</b> — this is the version this phone is running.</p>
      </div>
      <div class="card">
        <h3 style="margin:0 0 4px">How it works</h3>
        <div class="col" style="gap:12px;margin-top:12px;font-size:13.5px;color:var(--dim);line-height:1.55">
          <div><b style="color:var(--txt)">Auto-confirm off</b> — a booking arrives as a request and you confirm it. Turn it on and every booking is confirmed instantly until the session is full.</div>
          <div><b style="color:var(--txt)">Sessions left</b> — total minus used. A session is used only when the coach records the player as attended, or when you apply a penalty. Booking, no-shows and late cancellations never deduct on their own.</div>
          <div><b style="color:var(--txt)">Cancellation window</b> — inside this window a cancel still counts as used. Outside it, the session goes back.</div>
          <div><b style="color:var(--txt)">Payments</b> — players report an InstaPay transfer, you confirm it in Payments. Confirming updates their balance and notifies them.</div>
        </div>
      </div>
    </div>`;
  node.querySelector('#save').onclick = async () => {
    const rows = [...node.querySelectorAll('[data-k]')].map((i) => ({ key: i.dataset.k, value: i.value }));
    const { error } = await sb.from('settings').upsert(rows);
    if (error) return toast(error.message, 'bad');
    await loadSettings();
    toast('Settings saved', 'good');
  };
  const exp = document.createElement('div');
  exp.className = 'card';
  exp.style.marginTop = '14px';
  exp.innerHTML = `<h3 style="margin:0 0 4px">Your own copy of the data</h3>
    <p class="hint">Downloads one CSV per table, straight from the database. Open them in Excel or Google Sheets. Take a copy whenever you want a backup.</p>
    <button class="btn ghost sm" id="dl" style="margin-top:12px">Download backup (CSV)</button>
    <p class="tiny muted" id="dlmsg" style="margin:8px 0 0"></p>`;
  node.appendChild(exp);
  exp.querySelector('#dl').onclick = async () => {
    const btn = exp.querySelector('#dl'); btn.disabled = true;
    const msg = exp.querySelector('#dlmsg');
    const tables = ['profiles', 'sessions', 'bookings', 'payments', 'credits', 'evaluations'];
    const stamp = new Date().toISOString().slice(0, 10);
    let total = 0;
    for (const t of tables) {
      const { data, error } = await sb.from(t).select('*').limit(5000);
      if (error) { msg.textContent = `${t}: ${error.message}`; btn.disabled = false; return; }
      const rows = data || [];
      total += rows.length;
      const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
      const cell = (v) => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)).replace(/"/g, '""');
      const csv = [cols.join(',')].concat(rows.map((r) => cols.map((c) => `"${cell(r[c])}"`).join(','))).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = `vamos-${t}-${stamp}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      await new Promise((r) => setTimeout(r, 350));
    }
    btn.disabled = false;
    msg.textContent = `Downloaded ${tables.length} files, ${total} rows.`;
    toast('Backup downloaded', 'good');
  };

  const bandsCard = document.createElement('div');
  bandsCard.className = 'card';
  bandsCard.style.marginTop = '14px';
  let bands = courtBands();
  const paintBands = () => {
    bandsCard.innerHTML = `<h3 style="margin:0 0 4px">Court price by time</h3>
      <p class="hint">What an hour on court costs you at different times of day. The profit page uses these to work out what each session cost you in court time. A session is priced at the band its start time falls in.</p>
      <div class="list" id="bl" style="margin-top:12px">${bands.length ? bands.map((b, i) => `<div class="item">
        <div class="body"><div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
          <label class="field" style="margin:0;min-width:104px"><span>From</span><input class="inp" type="time" data-bf="${i}" value="${esc(b.from)}"></label>
          <label class="field" style="margin:0;min-width:104px"><span>To</span><input class="inp" type="time" data-bt="${i}" value="${esc(b.to)}"></label>
          <label class="field" style="margin:0;min-width:120px"><span>EGP per hour</span><input class="inp" type="number" min="0" step="10" data-bp="${i}" value="${Number(b.price) || 0}"></label>
        </div></div>
        <div class="acts"><button class="btn xs danger" data-bdel="${i}">Remove</button></div></div>`).join('')
        : '<div class="empty"><b>No time bands yet</b>Add one for each price you charge, for example 4pm-7pm and 7pm-midnight.</div>'}</div>
      <div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap"><button class="btn ghost sm" id="badd">Add a time band</button><button class="btn lime sm" id="bsave">Save court prices</button></div>`;
    bandsCard.querySelector('#badd').onclick = () => { bands.push({ from: '16:00', to: '19:00', price: 0 }); paintBands(); };
    bandsCard.querySelectorAll('[data-bf]').forEach((el) => { el.onchange = () => { bands[Number(el.dataset.bf)].from = el.value; }; });
    bandsCard.querySelectorAll('[data-bt]').forEach((el) => { el.onchange = () => { bands[Number(el.dataset.bt)].to = el.value; }; });
    bandsCard.querySelectorAll('[data-bp]').forEach((el) => { el.onchange = () => { bands[Number(el.dataset.bp)].price = Number(el.value) || 0; }; });
    bandsCard.querySelectorAll('[data-bdel]').forEach((el) => { el.onclick = () => { bands.splice(Number(el.dataset.bdel), 1); paintBands(); }; });
    bandsCard.querySelector('#bsave').onclick = async (ev) => {
      const btn = ev.currentTarget; btn.disabled = true;
      const clean = bands.filter((b) => b.from && b.to).map((b) => ({ from: b.from, to: b.to, price: Number(b.price) || 0 }));
      const { error } = await sb.from('settings').upsert([{ key: 'court_rates', value: JSON.stringify(clean) }]);
      btn.disabled = false;
      if (error) return toast(error.message, 'bad');
      bands = clean;
      await loadSettings();
      toast('Court prices saved', 'good');
      paintBands();
    };
  };
  paintBands();
  node.appendChild(bandsCard);
  return { title: 'Settings', sub: 'Academy, payments, bookings', node };
}

export async function payrollPage() {
  const { data } = await sb.from('v_coach_payroll').select('*').order('month', { ascending: false });
  const all = data || [];
  const months = [...new Set(all.map((r) => r.month))];
  const cur = new Date().toISOString().slice(0, 7) + '-01';
  if (!months.includes(cur)) months.unshift(cur);
  const node = document.createElement('div');
  const paint = (month) => {
    const rows = all.filter((r) => r.month === month);
    const tot = rows.reduce((a, r) => ({ s: a.s + r.sessions, h: a.h + Number(r.hours), p: a.p + Number(r.payroll), rv: a.rv + Number(r.revenue) }), { s: 0, h: 0, p: 0, rv: 0 });
    node.innerHTML = `<div class="card" style="margin-bottom:14px">
      <div class="between" style="gap:12px;flex-wrap:wrap;align-items:center">
        <div><h3 style="margin:0 0 4px">Monthly payroll</h3><p class="tiny muted" style="margin:0">Payroll = each session coached at the rate that applied when it was coached (\u2265250 EGP default). Revenue = attended players × the player's package price per session.</p></div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <select class="inp" id="pm" style="width:auto">${months.map((m) => `<option value="${m}" ${m === month ? 'selected' : ''}>${new Date(m + 'T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</option>`).join('')}</select>
          <button class="btn ghost sm" id="csv">Export CSV</button>
        </div>
      </div></div>
      <div class="grid2" style="margin-bottom:14px">
        <div class="stat"><div class="lb">Total payroll</div><div class="v">${Math.round(tot.p)}<small>EGP</small></div></div>
        <div class="stat"><div class="lb">Revenue on court</div><div class="v">${Math.round(tot.rv)}<small>EGP</small></div></div>
      </div>
      <div class="card"><div class="list">${rows.length ? rows.map((r) => `<div class="item" style="align-items:flex-start">
        <div class="body"><b>${esc(r.full_name)}</b>
          <span style="display:block">${r.sessions} session${r.sessions === 1 ? '' : 's'} · ${Number(r.hours)}h · rate ${Math.round(r.rate)} EGP</span>
          <span class="tiny muted" style="display:block">Payroll ${Math.round(r.payroll)} EGP · revenue ${Math.round(r.revenue)} EGP (${r.attended_players} attended player${r.attended_players === 1 ? '' : 's'})</span></div>
        <b style="white-space:nowrap">${Math.round(r.payroll)} EGP</b></div>`).join('') : `<div class="empty"><b>Nothing this month yet</b>Payroll fills up as sessions are coached.</div>`}</div></div>
      <p class="tiny muted" style="margin:12px 0 0">Rule used for revenue: each attended player is valued at his package price per session (package price ÷ sessions in the package). No-shows and late cancellations count because they use a session.</p>`;
    node.querySelector('#pm').onchange = (e) => paint(e.target.value);
    node.querySelector('#csv').onclick = () => {
      const head = 'Coach,Sessions,Hours,Rate EGP,Payroll EGP,Attended players,Revenue EGP\n';
      const body = rows.map((r) => [r.full_name, r.sessions, Number(r.hours), Math.round(r.rate), Math.round(r.payroll), r.attended_players, Math.round(r.revenue)].join(',')).join('\n');
      const blob = new Blob([head + body], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `vamos-payroll-${month.slice(0, 7)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    };
  };
  paint(months[0]);
  return { title: 'Payroll', sub: 'Coach earnings and revenue by month', node };
}

/* ========================================================== requests inbox */
export async function attendancePage() {
  const start = cairoISO(todayStr(), '00:00');
  const end = new Date(new Date(start).getTime() + 14 * 864e5).toISOString();
  const [ses, profs, pays, pkgs, pvrs, crs] = await Promise.all([
    sb.from('v_sessions').select('id,title,starts_at,ends_at,coach_name,status,capacity,court_name').gte('starts_at', start).lt('starts_at', end).order('starts_at').limit(600),
    pmap(),
    can('payments.view') ? sb.from('payments').select('*').eq('status', 'pending').order('created_at', { ascending: false }).limit(80) : Promise.resolve({ data: [] }),
    can('payments.view') ? sb.from('package_requests').select('*').eq('status', 'pending').order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
    sb.from('private_requests').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
    sb.from('courts').select('id,name').eq('active', true).order('name'),
  ]);
  const list = (ses.data || []).filter((s) => s.status !== 'cancelled');
  const ids = list.map((s) => s.id);
  const bk = ids.length
    ? (await sb.from('bookings').select('id,session_id,player_id,status,rsvp,rsvp_ask_count,created_at').in('session_id', ids).in('status', ['requested', 'confirmed'])).data || []
    : [];
  const sById = {};
  list.forEach((s) => { sById[s.id] = s; });
  const nm = (id) => nameOf(profs.map, id);
  const phone = (id) => String((profs.map[id] || {}).phone || '').replace(/[^\d+]/g, '');
  const soon = Date.now() + 5 * 864e5;

  const items = [];
  bk.filter((b) => b.status === 'requested').forEach((b) => {
    const s = sById[b.session_id] || {};
    items.push({ kind: 'booking', id: b.id, who: b.player_id, at: b.created_at, title: 'asked to join', detail: `${s.title || 'Session'} · ${fmtDay(s.starts_at)} ${fmtTime(s.starts_at)}${s.coach_name ? ' · ' + s.coach_name : ''}`, b, s });
  });
  bk.filter((b) => b.status === 'confirmed' && b.rsvp !== 'yes' && new Date((sById[b.session_id] || {}).starts_at || 0).getTime() < soon)
    .forEach((b) => {
      const s = sById[b.session_id] || {};
      items.push({ kind: 'confirm', id: b.id, who: b.player_id, at: b.created_at, title: b.rsvp === 'no' ? 'said not coming' : (b.rsvp_ask_count >= 2 ? 'has not answered twice' : 'has not answered'), detail: `${s.title || 'Session'} · ${fmtDay(s.starts_at)} ${fmtTime(s.starts_at)}${s.coach_name ? ' · ' + s.coach_name : ''}`, b, s });
    });
  (pkgs.data || []).forEach((r) => { items.push({ kind: 'package', id: r.id, who: r.player_id, at: r.created_at, title: `wants ${r.package_name}`, detail: `${r.sessions} sessions · ${money(r.price)} EGP${r.note ? ' · "' + r.note + '"' : ''}`, r }); });
  (pvrs.data || []).forEach((r) => {
    const when = r.preferred_date ? `${fmtDay(r.preferred_date)}${r.preferred_time ? ' ' + String(r.preferred_time).slice(0, 5) : ''}` : 'no time picked';
    items.push({ kind: 'private', id: r.id, who: r.player_id, at: r.created_at, title: 'wants a private session', detail: `${when}${r.coach_pref ? ' · coach: ' + r.coach_pref : ''}${r.note ? ' · "' + r.note + '"' : ''}`, r });
  });
  (pays.data || []).forEach((r) => { items.push({ kind: 'payment', id: r.id, who: r.player_id, at: r.created_at, title: 'reported a payment', detail: `${money(r.amount)} EGP · ${r.method}${r.reference ? ' · ref ' + r.reference : ''}`, r }); });

  items.sort((a, b) => new Date(b.at) - new Date(a.at));
  let filt = 'all';
  let q = '';
  const node = document.createElement('div');

  const KINDS = {
    all: 'Everything', booking: 'Booking requests', confirm: 'Session confirmations',
    package: 'Package payments', private: 'Private sessions', payment: 'Payments to confirm',
  };

  const accept = async (it) => {
    if (it.kind === 'booking') {
      const { error } = await sb.from('bookings').update({ status: 'confirmed' }).eq('id', it.id);
      if (error) return toast(error.message, 'bad');
      toast('Booking accepted', 'good'); refresh(); return;
    }
    if (it.kind === 'confirm') {
      const { error } = await sb.from('bookings').update({ rsvp: 'yes', rsvp_at: new Date().toISOString() }).eq('id', it.id);
      if (error) return toast(error.message, 'bad');
      toast('Marked as coming', 'good'); refresh(); return;
    }
    if (it.kind === 'package') {
      openModal({
        title: `Accept ${it.r.package_name}?`, hint: `${nm(it.who)} · ${it.r.sessions} sessions · ${money(it.r.price)} EGP`,
        body: `<label class="field"><span>How did he pay?</span><select class="inp" id="pm"><option value="instapay">InstaPay</option><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="other">Other</option></select></label>
          <p class="tiny muted" style="margin:6px 0 0">The sessions go on his account and the amount is recorded as paid.</p>`,
        actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Accept and release', cls: 'lime', onClick: async (n) => {
          const { error } = await sb.rpc('decide_package_request', { p_id: it.id, p_accept: true, p_note: null, p_method: n.querySelector('#pm').value });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Sessions released', 'good'); refresh();
        } }],
      });
      return;
    }
    if (it.kind === 'payment') {
      const { error } = await sb.from('payments').update({ status: 'confirmed', confirmed_by: uid() }).eq('id', it.id);
      if (error) return toast(error.message, 'bad');
      toast('Payment confirmed', 'good'); refresh(); return;
    }
    if (it.kind === 'private') {
      const r = it.r;
      const day = r.preferred_date || todayStr();
      const time = r.preferred_time ? String(r.preferred_time).slice(0, 5) : '18:00';
      const coaches = Object.values(profs.map).filter((p) => ['coach', 'admin'].includes(p.role) && p.status === 'active');
      openModal({
        title: 'Book the private session', hint: `${nm(it.who)}${r.coach_pref ? ' · prefers a ' + r.coach_pref.toLowerCase() + ' coach' : ''}`,
        body: `<div class="grid2" style="gap:10px">
            <label class="field"><span>Coach</span><select class="inp" id="pc">${coaches.map((c) => `<option value="${c.id}">${esc(c.full_name || c.email)}</option>`).join('')}</select></label>
            <label class="field"><span>Court</span><select class="inp" id="pt"><option value="">No court</option>${(crs.data || []).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
            <label class="field"><span>Day</span><input class="inp" id="pd" type="date" value="${esc(day)}"></label>
            <label class="field"><span>Time</span><input class="inp" id="ph" type="time" value="${esc(time)}"></label>
            <label class="field"><span>Minutes</span><select class="inp" id="pn"><option>60</option><option>90</option><option>120</option></select></label>
          </div>`,
        actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Book it', cls: 'lime', onClick: async (n) => {
          const { error } = await sb.rpc('approve_private_request', {
            p_id: it.id, p_coach: n.querySelector('#pc').value, p_court: n.querySelector('#pt').value || null,
            p_starts: cairoISO(n.querySelector('#pd').value, n.querySelector('#ph').value), p_minutes: Number(n.querySelector('#pn').value),
          });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Private session booked', 'good'); refresh();
        } }],
      });
    }
  };

  const reject = async (it) => {
    if (it.kind === 'booking') {
      if (!(await confirmBox('Reject this request?', `${nm(it.who)} is told it was not accepted.`, 'Reject', 'danger'))) return;
      const { error } = await sb.from('bookings').update({ status: 'rejected' }).eq('id', it.id);
      if (error) return toast(error.message, 'bad');
      toast('Rejected', 'good'); refresh(); return;
    }
    if (it.kind === 'confirm') {
      if (!(await confirmBox('Free this spot?', `${nm(it.who)} comes off this session and the place opens for someone else. Nothing is deducted automatically.`, 'Free the spot', 'danger'))) return;
      const { error } = await sb.rpc('cancel_booking_with_reason', { p_booking: it.id, p_reason: 'Removed by the academy' });
      if (error) return toast(error.message, 'bad');
      toast('Spot freed', 'good'); refresh(); return;
    }
    if (it.kind === 'package') {
      if (!(await confirmBox('Decline this package?', `${nm(it.who)} is told it was not accepted. Nothing is added.`, 'Decline', 'danger'))) return;
      const { error } = await sb.rpc('decide_package_request', { p_id: it.id, p_accept: false, p_note: null });
      if (error) return toast(error.message, 'bad');
      toast('Declined', 'good'); refresh(); return;
    }
    if (it.kind === 'payment') {
      const { error } = await sb.from('payments').update({ status: 'rejected' }).eq('id', it.id);
      if (error) return toast(error.message, 'bad');
      toast('Rejected', 'good'); refresh(); return;
    }
    if (it.kind === 'private') {
      if (!(await confirmBox('Decline this request?', `${nm(it.who)} is told it was not booked.`, 'Decline', 'danger'))) return;
      const { error } = await sb.rpc('decline_private_request', { p_id: it.id, p_note: null });
      if (error) return toast(error.message, 'bad');
      toast('Declined', 'good'); refresh();
    }
  };

  const card = (it) => {
    const t = phone(it.who);
    return `<div class="item" style="align-items:flex-start;flex-wrap:wrap">
      <div class="body" style="min-width:0">
        <b>${esc(nm(it.who))} ${esc(it.title)}</b>
        <span>${esc(it.detail)}</span>
        <div class="tagrow" style="margin-top:6px"><span class="badge ${it.kind === 'confirm' ? 'y' : 'n'}">${esc(KINDS[it.kind])}</span>
          <span class="badge n">${esc(rel(it.at))}</span>${t ? `<a class="badge n" href="tel:${esc(t)}">Call</a>` : ''}</div>
      </div>
      <div class="acts" style="flex-wrap:wrap">
        <button class="btn xs lime" data-ok="${it.kind}:${it.id}">${it.kind === 'confirm' ? 'Coming' : it.kind === 'payment' ? 'Confirm' : it.kind === 'private' ? 'Book it' : 'Accept'}</button>
        <button class="btn xs ghost" data-no="${it.kind}:${it.id}">${it.kind === 'confirm' ? 'Free the spot' : it.kind === 'payment' ? 'Reject' : 'Decline'}</button>
      </div></div>`;
  };

  const paint = () => {
    const counts = { all: items.length };
    Object.keys(KINDS).forEach((k) => { if (k !== 'all') counts[k] = items.filter((x) => x.kind === k).length; });
    const shown = items.filter((x) => filt === 'all' || x.kind === filt)
      .filter((x) => !q || nm(x.who).toLowerCase().includes(q));
    node.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="between" style="gap:10px;flex-wrap:wrap">
          <div><span class="kicker">Everything waiting on you</span><h2 style="margin:6px 0 2px">Requests</h2>
            <p class="tiny muted" style="margin:0">Session confirmations, booking requests, package payments, private sessions and payments to confirm. Accept or reject from here.</p></div>
          <span class="badge ${items.length ? 'y' : 'g'}">${items.length} open</span>
        </div>
        <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap">
          ${Object.entries(KINDS).map(([k, l]) => `<button class="btn sm ${k === filt ? 'lime' : 'ghost'}" data-k="${k}">${esc(l)}${counts[k] ? ' · ' + counts[k] : ''}</button>`).join('')}
        </div>
        <input class="inp" id="q" placeholder="Search a player" value="${esc(q)}" style="margin-top:10px">
      </div>
      <div class="list">${shown.length ? shown.map(card).join('') : `<div class="empty"><b>Nothing here</b>${items.length ? 'Nothing under this filter.' : 'No request is waiting for you.'}</div>`}</div>`;
    node.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { filt = b.dataset.k; paint(); }; });
    node.querySelector('#q').oninput = (e) => { q = e.target.value.trim().toLowerCase(); paint(); };
    node.querySelectorAll('[data-ok]').forEach((b) => {
      b.onclick = () => { const [k, id] = b.dataset.ok.split(':'); accept(items.find((x) => x.kind === k && x.id === id)); };
    });
    node.querySelectorAll('[data-no]').forEach((b) => {
      b.onclick = () => { const [k, id] = b.dataset.no.split(':'); reject(items.find((x) => x.kind === k && x.id === id)); };
    });
  };
  paint();
  return { title: 'Requests', sub: 'Everything waiting on your answer', node };
}


/* ============================================================ attendance by player */
export async function playerAttendancePage() {
  const { map } = await pmap();
  const { data: av } = await sb.from('v_player_account').select('player_id,full_name,phone,email,status,total_sessions,used_sessions,booked_sessions');
  const players = (av || []).slice().sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''));
  const node = document.createElement('div');
  let sel = (location.hash.split('?')[1] || '').match(/p=([0-9a-f-]+)/)?.[1] || '';
  let from = '', to = '';
  const LBL = { attended: ['Attended', 'g'], no_show: ['No-show', 'r'], late_cancelled: ['Late cancellation, decide', 'y'], cancelled: ['Cancelled / excused', 'n'], rejected: ['Rejected', 'n'], requested: ['Requested', 'n'], confirmed: ['Booked', 'n'] };
  const shell = () => {
    node.innerHTML = `<div class="card"><label class="field"><span>Search (optional)</span><input class="inp" id="q" placeholder="Type a name or phone to narrow the list" autocomplete="off"></label>
      <div class="tiny muted" id="cnt" style="margin-top:8px"></div>
      <div class="list" id="hits" style="margin-top:10px"></div></div><div id="out"></div>`;
    node.querySelector('#q').addEventListener('input', hits);
  };
  const hits = () => {
    const q = node.querySelector('#q').value.trim().toLowerCase();
    const h = node.querySelector('#hits');
    const all = players.filter((p) => !q || `${p.full_name || ''} ${p.phone || ''} ${p.email || ''}`.toLowerCase().includes(q));
    const r = all.slice(0, 80);
    const cnt = node.querySelector('#cnt');
    if (cnt) cnt.textContent = `${all.length} player${all.length === 1 ? '' : 's'}${q ? ' matching' : ''}`;
    h.innerHTML = r.length ? r.map((p) => {
      const left = Math.max(Number(p.total_sessions || 0) - Number(p.used_sessions || 0), 0);
      return `<div class="item" data-pick="${p.player_id}" style="cursor:pointer"><div class="body"><b>${esc(p.full_name || p.email)}</b><span>${esc(p.phone || p.email || '')}</span></div><span class="badge ${left > 0 ? 'g' : 'n'}">${left} left</span></div>`;
    }).join('') : '<div class="tiny muted">No player matches that.</div>';
    h.querySelectorAll('[data-pick]').forEach((e) => { e.onclick = () => { sel = e.dataset.pick; show(); }; });
  };
  const show = async () => {
    const out = node.querySelector('#out');
    if (!sel) { out.innerHTML = ''; return; }
    const p = players.find((x) => x.player_id === sel) || {};
    node.querySelector('#hits').innerHTML = ''; node.querySelector('#q').value = p.full_name || '';
    const [bq, aq] = await Promise.all([
      sb.from('bookings').select('id,status,session_id,rsvp,sessions(title,starts_at,coach_id)').eq('player_id', sel),
      sb.from('session_attendance').select('session_id,status,marked_by').eq('player_id', sel),
    ]);
    const attBy = {}; (aq.data || []).forEach((a) => { attBy[a.session_id] = a; });
    const now = Date.now();
    let rows = (bq.data || []).filter((b) => b.sessions).map((b) => {
      const a = attBy[b.session_id];
      const past = new Date(b.sessions.starts_at).getTime() < now;
      // the coach's record wins; without one, fall back to the booking status
      let st = b.status;
      if (a && (a.status === 'present' || a.status === 'late')) st = 'attended';
      else if (a && a.status === 'no_show') st = 'no_show';
      else if (a && a.status === 'excused') st = 'cancelled';
      return { ...b, st, a, past, day: dayKey(b.sessions.starts_at) };
    });
    if (from) rows = rows.filter((r) => r.day >= from);
    if (to) rows = rows.filter((r) => r.day <= to);
    rows.sort((a, b) => new Date(b.sessions.starts_at) - new Date(a.sessions.starts_at));
    const n = (st) => rows.filter((r) => r.st === st).length;
    const unmarked = rows.filter((r) => r.st === 'confirmed' && r.past && !r.a).length;
    const upcoming = rows.filter((r) => ['confirmed', 'requested'].includes(r.st) && !r.past).length;
    const ghost = rows.filter((r) => r.rsvp === 'yes' && r.st === 'no_show').length;
    const left = Math.max(Number(p.total_sessions || 0) - Number(p.used_sessions || 0), 0);
    const tile = (l, v, cls = '') => `<div class="stat ${cls}"><div class="lb">${l}</div><div class="v">${v}</div></div>`;
    out.innerHTML = `
      <div class="card" style="margin-top:14px">
        <div class="between" style="flex-wrap:wrap;gap:10px"><div><h3 style="margin:0">${esc(p.full_name || p.email || 'Player')}</h3><div class="tiny muted">${esc(p.phone || '')}</div></div>
          <a class="btn xs ghost" href="#/staff/player/${sel}">Player record</a></div>
        <div class="tiny" style="margin-top:10px">Balance: <b style="color:var(--tx)">${p.total_sessions || 0} total, ${p.used_sessions || 0} used, ${left} left</b></div>
        <div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap;align-items:flex-end">
          <label class="field" style="margin:0"><span>From</span><input class="inp" type="date" id="pf" value="${from}"></label>
          <label class="field" style="margin:0"><span>To</span><input class="inp" type="date" id="pt" value="${to}"></label>
          <button class="btn xs ghost" id="pall">All time</button><button class="btn xs ghost" id="pmo">This month</button>
        </div>
        <div class="tiny muted" style="margin-top:8px">${from || to ? `Period: ${from || 'start'} to ${to || 'today'}` : 'Period: all time'} · ${rows.length} booking${rows.length === 1 ? '' : 's'}</div>
        <div class="grid4" style="margin-top:12px">
          ${tile('Attended', n('attended'))}${tile('No-shows', n('no_show'))}${tile('Cancelled / excused', n('cancelled'))}${tile('Late cancellations', n('late_cancelled'))}
        </div>
        <div class="tiny muted" style="margin-top:8px">Counts come from the coach's attendance record, penalties are applied only by you (the player's yes/no answer is shown per session but never counted). Also in this period: ${ghost} said coming but did not come, ${upcoming} upcoming, ${unmarked} past without a coach record (they do NOT count as used until attendance is recorded), ${n('rejected')} rejected.</div>
      </div>
      <div class="card" style="margin-top:14px"><h3 style="margin:0 0 10px">Sessions</h3><div class="list">${rows.length ? rows.map((r) => {
        const [l, c] = r.st === 'confirmed' && r.past && !r.a ? ['No coach record', 'r'] : (LBL[r.st] || [r.st, 'n']);
        const said = r.rsvp === 'yes' ? 'said coming' : r.rsvp === 'no' ? 'said not coming' : 'no answer';
        const by = r.a && r.a.marked_by ? ' by ' + esc(nameOf(map, r.a.marked_by)) : '';
        return `<div class="item"><div class="body"><b>${esc(r.sessions.title || 'Session')}</b><span>${esc(fmtDay(r.sessions.starts_at))} · ${esc(fmtTime(r.sessions.starts_at))}</span><span class="tiny muted" style="display:block">Player ${said} · Coach record: ${r.a ? esc(({ present: 'attended', late: 'attended late', no_show: 'no-show', excused: 'excused' })[r.a.status] || r.a.status) + by : 'none'}</span></div><span class="badge ${c}">${l}</span></div>`;
      }).join('') : '<div class="empty"><b>No sessions in this period</b></div>'}</div></div>`;
    out.querySelector('#pf').onchange = (e) => { from = e.target.value; show(); };
    out.querySelector('#pt').onchange = (e) => { to = e.target.value; show(); };
    out.querySelector('#pall').onclick = () => { from = ''; to = ''; show(); };
    out.querySelector('#pmo').onclick = () => { const t = todayStr(); from = t.slice(0, 8) + '01'; to = t; show(); };
  };
  shell(); hits(); show();
  return { title: 'Attendance by player', sub: 'Everyone listed, pick a player to see attended, no-shows and cancellations', node };
}

/* ========================================================== court prices + month helpers */
function courtBands() {
  try {
    const v = JSON.parse(setting('court_rates') || '[]');
    if (!Array.isArray(v)) return [];
    return v.filter((b) => b && b.from && b.to).map((b) => ({ from: String(b.from).slice(0, 5), to: String(b.to).slice(0, 5), price: Number(b.price) || 0 }));
  } catch { return []; }
}
const bmins = (v) => { const [h, m] = String(v).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
function cairoMinutes(iso) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(iso));
  const h = Number((parts.find((x) => x.type === 'hour') || {}).value || 0);
  const m = Number((parts.find((x) => x.type === 'minute') || {}).value || 0);
  return h * 60 + m;
}
function courtRateAt(iso) {
  const t = cairoMinutes(iso);
  for (const b of courtBands()) {
    const f = bmins(b.from);
    const to = bmins(b.to) || 1440;
    if (t >= f && t < to) return Number(b.price) || 0;
  }
  return Number(setting('court_hour_price') || 0) || 0;
}
function courtBandAt(iso) {
  const t = cairoMinutes(iso);
  for (const b of courtBands()) {
    const f = bmins(b.from);
    const to = bmins(b.to) || 1440;
    if (t >= f && t < to) return b;
  }
  return null;
}
const mKey = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }).slice(0, 7);
const mLabel = (mk) => new Date(mk + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/* ========================================================== players & payments (owner view) */
export async function playerPackagesPage() {
  const [accR, credsR, reqR, profR] = await Promise.all([
    sb.from('v_player_account').select('*'),
    sb.from('credits').select('player_id,label,sessions,price,created_at,expires_on,starts_on').order('created_at', { ascending: false }),
    sb.from('package_requests').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
    sb.from('profiles').select('id,full_name,email'),
  ]);
  const acc = accR.data || [];
  const creds = credsR.data || [];
  const reqs = reqR.data || [];
  const nm = {};
  (profR.data || []).forEach((p) => { nm[p.id] = p.full_name || p.email || 'Player'; });
  const latest = {};
  creds.forEach((c) => { if (!latest[c.player_id]) latest[c.player_id] = c; });
  const owed = (r) => Math.max(Number(r.charged || 0) - Number(r.paid || 0), 0);
  const leftOf = (r) => Math.max(Number(r.total_sessions || 0) - Number(r.used_sessions || 0), 0);
  let filt = 'all';
  let q = '';
  const node = document.createElement('div');

  const rowsAll = acc.filter((r) => r.status !== 'archived');
  const totalOwed = rowsAll.reduce((t, r) => t + owed(r), 0);
  const totalPaid = rowsAll.reduce((t, r) => t + Number(r.paid || 0), 0);

  const decide = (req, accept) => {
    const who = nm[req.player_id] || 'Player';
    if (!accept) {
      confirmBox('Decline this request?', `${who} asked for ${req.package_name}. He is told it was not accepted. Nothing is added.`, 'Decline', 'danger').then(async (ok) => {
        if (!ok) return;
        const { error } = await sb.rpc('decide_package_request', { p_id: req.id, p_accept: false, p_note: null });
        if (error) return toast(error.message, 'bad');
        toast('Declined', 'good'); refresh();
      });
      return;
    }
    openModal({
      title: `Accept ${req.package_name}?`,
      hint: `${who} · ${req.sessions} sessions · ${money(req.price)} EGP${req.note ? ' · he wrote: ' + esc(req.note) : ''}`,
      body: `<label class="field"><span>How did he pay?</span><select class="inp" id="pm">
          <option value="instapay">InstaPay</option><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="other">Other</option></select></label>
        <p class="tiny muted" style="margin:6px 0 0">Accepting puts ${req.sessions} sessions on his account and records ${money(req.price)} EGP as paid.</p>`,
      actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: 'Accept and release', cls: 'lime', onClick: async (n) => {
          const { error } = await sb.rpc('decide_package_request', { p_id: req.id, p_accept: true, p_note: null, p_method: n.querySelector('#pm').value });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Sessions released', 'good'); refresh();
        },
      }],
    });
  };

  const paint = () => {
    const list = rowsAll
      .filter((r) => !q || (r.full_name || r.email || '').toLowerCase().includes(q))
      .filter((r) => filt === 'all' || (filt === 'paid' && owed(r) === 0) || (filt === 'unpaid' && owed(r) > 0) || (filt === 'one' && leftOf(r) === 1))
      .slice()
      .sort((a, b) => {
        const oa = owed(a) > 0 ? 1 : 0;
        const ob = owed(b) > 0 ? 1 : 0;
        if (oa !== ob) return ob - oa;
        return (a.full_name || '').localeCompare(b.full_name || '');
      });
    node.querySelector('#reqs').innerHTML = reqs.length ? reqs.map((req) => `<div class="item" style="flex-wrap:wrap">
        <div class="body"><b>${esc(nm[req.player_id] || 'Player')} asked for ${esc(req.package_name)}</b>
          <span>${req.sessions} sessions · ${money(req.price)} EGP · ${rel(req.created_at)}</span>
          ${req.note ? `<span class="tiny muted">He wrote: ${esc(req.note)}</span>` : ''}</div>
        <div class="acts"><button class="btn xs lime" data-acc="${req.id}">Accept</button><button class="btn xs ghost" data-dec="${req.id}">Decline</button></div>
      </div>`).join('') : `<p class="tiny muted" style="margin:0">No package waiting for your answer.</p>`;
    node.querySelectorAll('[data-acc]').forEach((b) => { b.onclick = () => decide(reqs.find((r) => r.id === b.dataset.acc), true); });
    node.querySelectorAll('[data-dec]').forEach((b) => { b.onclick = () => decide(reqs.find((r) => r.id === b.dataset.dec), false); });
    node.querySelector('#list').innerHTML = list.length ? list.map((r) => {
      const c = latest[r.player_id];
      const left = leftOf(r);
      const owe = owed(r);
      const pkg = c ? esc(c.label || 'Package') : 'No package yet';
      const per = c && Number(c.sessions) ? ' · ' + money(Math.round(Number(c.price) / Number(c.sessions))) + ' EGP a session' : '';
      return `<div class="item">
        <div class="av" style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--brand),#2b6c88);display:grid;place-items:center;font-weight:700;color:#06121a;flex:none">${esc((r.full_name || r.email || '?').trim()[0].toUpperCase())}</div>
        <div class="body"><b>${esc(r.full_name || r.email)}</b>
          <span>${pkg}${per}</span>
          <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">
            <span class="badge n">${Number(r.total_sessions || 0)} total</span>
            <span class="badge n">${Number(r.used_sessions || 0)} used</span>
            <span class="badge ${left > 0 ? 'g' : 'r'}">${left} left</span>
            <span class="badge ${owe > 0 ? 'y' : 'g'}">${owe > 0 ? money(owe) + ' EGP not paid' : 'Paid'}</span>
          </div>
          <span class="tiny muted" style="display:block;margin-top:6px">Charged ${money(r.charged || 0)} EGP · paid ${money(r.paid || 0)} EGP${c && c.expires_on && !isNaN(new Date(c.expires_on).getTime()) ? ' · package ends ' + esc(fmtDay(c.expires_on)) : ''}</span>
        </div>
        <div class="acts"><a class="btn xs ghost" href="#/staff/player/${r.player_id}">Open</a></div>
      </div>`;
    }).join('') : `<div class="empty"><b>Nothing matches</b>Change the filter or the search.</div>`;
    node.querySelector('#n').textContent = `${list.length} player${list.length === 1 ? '' : 's'}`;
  };

  node.innerHTML = `
    <div class="grid2" style="margin-bottom:14px">
      <div class="stat acc"><div class="lb">Not paid yet</div><div class="v">${money(totalOwed)}<small>EGP</small></div></div>
      <div class="stat"><div class="lb">Paid so far</div><div class="v">${money(totalPaid)}<small>EGP</small></div></div>
    </div>
    <div class="card" style="margin-bottom:14px">
      <div class="between" style="gap:10px;flex-wrap:wrap"><div><span class="kicker">Package requests</span>
        <h3 style="margin:4px 0 0">What they asked for</h3>
        <p class="hint" style="margin:4px 0 0">A player picks a package, pays, and sends the screenshot on WhatsApp. Accepting puts the sessions on his account.</p></div>
        <span class="badge ${reqs.length ? 'y' : 'g'}">${reqs.length} waiting</span></div>
      <div style="margin-top:12px" id="reqs"></div>
    </div>
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin:0 0 4px">Packages and payment</h3>
      <p class="hint">Every player, the package he is on, and whether he has paid. Green means nothing owed, amber means money still with him.</p>
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
        <input class="inp" id="s" placeholder="Search a player" style="flex:1;min-width:150px">
        <button class="btn sm lime" data-f="all">All</button>
        <button class="btn sm ghost" data-f="paid">Paid</button>
        <button class="btn sm ghost" data-f="unpaid">Not paid</button>
        <button class="btn sm ghost" data-f="one">One session left</button>
      </div>
      <p class="tiny muted" style="margin:8px 0 0"><span id="n"></span></p>
    </div>
    <div class="list" id="list"></div>`;

  node.querySelector('#s').oninput = (e) => { q = e.target.value.trim().toLowerCase(); paint(); };
  node.querySelectorAll('[data-f]').forEach((b) => {
    b.onclick = () => {
      filt = b.dataset.f;
      node.querySelectorAll('[data-f]').forEach((x) => { x.className = 'btn sm ' + (x.dataset.f === filt ? 'lime' : 'ghost'); });
      paint();
    };
  });
  paint();
  return { title: 'Players & payments', sub: 'Who is on which package, and who has paid', node };
}

/* ========================================================== monthly profit */
export async function profitPage() {
  const [ses, att, profs, creds] = await Promise.all([
    sb.from('sessions').select('id,title,starts_at,ends_at,coach_id,status,rate_egp').order('starts_at', { ascending: false }).limit(2000),
    sb.from('session_attendance').select('session_id,player_id,status'),
    sb.from('profiles').select('id,full_name,coach_rate_egp,role'),
    sb.from('credits').select('player_id,price,sessions,created_at').order('created_at', { ascending: false }),
  ]);
  const attBy = {};
  (att.data || []).forEach((a) => { (attBy[a.session_id] = attBy[a.session_id] || []).push(a); });
  const nowMs = Date.now();
  const S = (ses.data || []).filter((x) => x.status !== 'cancelled'
    && new Date(x.starts_at).getTime() < nowMs
    && ((attBy[x.id] || []).length > 0 || ['completed', 'done'].includes(x.status)));
  const dropIn = Number(setting('drop_in_price') || 0) || 0;
  const creditsByPlayer = {};
  (creds.data || []).forEach((c) => { (creditsByPlayer[c.player_id] = creditsByPlayer[c.player_id] || []).push(c); });
  Object.values(creditsByPlayer).forEach((l) => l.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)));
  const perCreditValue = (c) => Number(c.price || 0) / Math.max(Number(c.sessions || 0), 1);
  const attTimeline = {};
  S.forEach((x) => (attBy[x.id] || []).filter((r) => ['present', 'late'].includes(r.status)).forEach((r) => {
    (attTimeline[r.player_id] = attTimeline[r.player_id] || []).push({ session: x, player: r.player_id });
  }));
  const attValue = {};
  Object.entries(attTimeline).forEach(([pid, list]) => {
    list.sort((a, b) => new Date(a.session.starts_at) - new Date(b.session.starts_at));
    const cs = creditsByPlayer[pid] || [];
    let idx = 0; let used = 0;
    list.forEach((item) => {
      while (idx < cs.length && used >= Math.max(Number(cs[idx].sessions || 0), 1)) { idx++; used = 0; }
      const covered = idx < cs.length ? cs[idx] : null;
      if (covered) used++;
      const fallback = cs.length ? perCreditValue(cs[cs.length - 1]) : dropIn;
      attValue[`${item.session.id}|${pid}`] = covered
        ? { value: perCreditValue(covered), basis: 'fifo' }
        : { value: fallback, basis: cs.length === 0 && dropIn > 0 ? 'dropin' : 'unmatched' };
    });
  });
  const rateOf = {};
  const nameOfCoach = {};
  (profs.data || []).forEach((p) => { rateOf[p.id] = Number(p.coach_rate_egp || 0) || 250; nameOfCoach[p.id] = p.full_name || 'Coach'; });
  const months = [...new Set(S.map((x) => mKey(x.starts_at)))].sort().reverse();
  const cur = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }).slice(0, 7);
  if (!months.includes(cur)) months.unshift(cur);
  const node = document.createElement('div');
  const paint = (mk) => {
    const rows = S.filter((x) => mKey(x.starts_at) === mk);
    let revenue = 0, coachCost = 0, courtCost = 0, attended = 0, estimated = false, unmatched = 0, unpriced = 0;
    const byCoach = {};
    rows.forEach((x) => {
      const hrs = Math.max((new Date(x.ends_at) - new Date(x.starts_at)) / 36e5, 0);
      const band = courtBandAt(x.starts_at);
      if (!band) unpriced++;
      const cc = hrs * (band ? Number(band.price) || 0 : (Number(setting('court_hour_price') || 0) || 0));
      const cr = (x.rate_egp != null ? Number(x.rate_egp) : (rateOf[x.coach_id] || 250)) * hrs;
      const a = (attBy[x.id] || []).filter((r) => ['present', 'late'].includes(r.status));
      const rev = a.reduce((t, r) => {
        const v = attValue[`${x.id}|${r.player_id}`] || { value: dropIn, basis: 'unmatched' };
        if (v.basis !== 'dropin') estimated = true;
        if (v.basis === 'unmatched') unmatched++;
        return t + v.value;
      }, 0);
      revenue += rev; coachCost += cr; courtCost += cc; attended += a.length;
      const k = x.coach_id || 'none';
      byCoach[k] = byCoach[k] || { sessions: 0, revenue: 0, payroll: 0, court: 0 };
      byCoach[k].sessions++; byCoach[k].revenue += rev; byCoach[k].payroll += cr; byCoach[k].court += cc;
    });
    const net = revenue - coachCost - courtCost;
    node.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="between" style="gap:12px;flex-wrap:wrap;align-items:center">
          <div><h3 style="margin:0 0 4px">What you kept this month</h3>
          <p class="tiny muted" style="margin:0">Only sessions that actually took place: already played, not cancelled, closed or with attendance marked. Coach and court are charged by the hour the session ran.</p></div>
          <select class="inp" id="pm" style="width:auto">${months.map((m) => `<option value="${m}" ${m === mk ? 'selected' : ''}>${mLabel(m)}</option>`).join('')}</select>
        </div>
      </div>
      <div class="card" style="margin-bottom:14px">
        <div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);font-weight:600">${estimated ? 'Estimated net profit' : 'Net profit'}</div>
        <div style="font-family:var(--disp);font-style:italic;font-size:52px;line-height:1;margin-top:8px;color:${net >= 0 ? 'var(--accent)' : '#ffa3a3'}">${money(net)}<small style="font-size:18px;font-style:normal;font-family:var(--sans);color:var(--dim);margin-left:4px">EGP</small></div>
        <div class="tiny muted" style="margin-top:8px">${rows.length} session${rows.length === 1 ? '' : 's'} this month · ${attended} attended player${attended === 1 ? '' : 's'}</div>
        ${estimated ? '<div class="tiny" style="margin-top:6px;color:#f2c98a">Estimated: the session value below comes from packages, matched by the order they were bought, so this net can be off.</div>' : ''}
      </div>
      <div class="grid2" style="margin-bottom:14px">
        <div class="stat"><div class="lb">${estimated ? 'Estimated session value' : 'Session value earned'}</div><div class="v">${money(revenue)}<small>EGP</small></div><div class="tiny muted" style="margin-top:6px">What the attended places were worth, not cash collected. Money actually paid is on Players &amp; payments.</div>${unmatched ? '<div class="tiny" style="margin-top:6px;color:#f2c98a">Estimate: at least one attended place could not be matched to the package that covered it.</div>' : ''}</div>
        <div class="stat"><div class="lb">Coaches</div><div class="v">${money(coachCost)}<small>EGP</small></div></div>
      </div>
      <div class="stat" style="margin-bottom:14px"><div class="lb">Court time</div><div class="v">${money(courtCost)}<small>EGP</small></div></div>
      <div class="card"><h3 style="margin:0 0 10px">By coach</h3><div class="list">${Object.keys(byCoach).length ? Object.entries(byCoach).map(([id, v]) => `<div class="item"><div class="body"><b>${esc(nameOfCoach[id] || 'Coach')}</b><span>${v.sessions} session${v.sessions === 1 ? '' : 's'} · ${estimated ? 'estimated value' : 'value earned'} ${money(v.revenue)} EGP · coach ${money(v.payroll)} EGP · court ${money(v.court)} EGP</span></div><b style="white-space:nowrap">${money(v.revenue - v.payroll - v.court)} EGP</b></div>`).join('') : '<div class="empty"><b>No sessions this month</b></div>'}</div></div>
      <p class="tiny muted" style="margin:12px 0 0">How it is worked out: session value is each attended player at his package price divided by the sessions in that package. Coach cost is the rate that applied to that session, times its length in hours (a 90-minute session is 1.5 hours). Court cost is the same hours times the price band the start time falls in, set in Settings.${unpriced ? ` ${unpriced} of the ${rows.length} session${rows.length === 1 ? '' : 's'} this month fall${unpriced === 1 ? 's' : ''} outside every court price band, so ${unpriced === 1 ? 'its' : 'their'} court time is counted as zero.` : ''}${estimated ? ' The package match is an estimate: it walks the packages in the order they were bought instead of reading the credit that actually covered each attendance, so the session value and the net are estimates.' : ''}</p>`;
    node.querySelector('#pm').onchange = (e) => paint(e.target.value);
  };
  paint(months[0] || cur);
  return { title: 'Profit', sub: 'What you kept, month by month', node };
}

/* ========================================================== sessions per coach */
export async function coachSessionsPage() {
  const [ses, profs] = await Promise.all([
    sb.from('sessions').select('id,title,starts_at,coach_id,status').order('starts_at', { ascending: false }).limit(2000),
    sb.from('profiles').select('id,full_name,role,coach_rate_egp'),
  ]);
  const S = (ses.data || []).filter((x) => x.status !== 'cancelled');
  const nameOfCoach = {};
  (profs.data || []).forEach((p) => { nameOfCoach[p.id] = p.full_name || 'Coach'; });
  const months = [...new Set(S.map((x) => mKey(x.starts_at)))].sort().reverse();
  const cur = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }).slice(0, 7);
  if (!months.includes(cur)) months.unshift(cur);
  const node = document.createElement('div');
  const paint = (mk) => {
    const rows = S.filter((x) => mKey(x.starts_at) === mk);
    const by = {};
    rows.forEach((x) => { const k = x.coach_id || 'none'; by[k] = by[k] || []; by[k].push(x); });
    const order = Object.keys(by).sort((a, b) => by[b].length - by[a].length);
    node.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="between" style="gap:12px;flex-wrap:wrap;align-items:center">
          <div><h3 style="margin:0 0 4px">Sessions per coach</h3><p class="tiny muted" style="margin:0">How many sessions each coach ran, and on which days.</p></div>
          <select class="inp" id="cm" style="width:auto">${months.map((m) => `<option value="${m}" ${m === mk ? 'selected' : ''}>${mLabel(m)}</option>`).join('')}</select>
        </div>
      </div>
      <div class="list">${order.length ? order.map((id) => {
        const list = by[id].slice().sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at));
        return `<div class="item" style="align-items:flex-start"><div class="body"><b>${esc(nameOfCoach[id] || 'Coach')}</b>
          <span>${list.length} session${list.length === 1 ? '' : 's'}</span>
          <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${list.map((x) => `<span class="badge n">${esc(fmtDay(x.starts_at))} · ${esc(fmtTime(x.starts_at))}</span>`).join('')}</div></div>
          <b style="white-space:nowrap">${list.length}</b></div>`;
      }).join('') : '<div class="empty"><b>No sessions this month</b></div>'}</div>`;
    node.querySelector('#cm').onchange = (e) => paint(e.target.value);
  };
  paint(months[0] || cur);
  return { title: 'Coach sessions', sub: 'How many sessions each coach ran', node };
}

/* ---------------------------------------------------------------- review */
export async function reviewPage() {
  const [q, profs, sess] = await Promise.all([
    sb.from('review_queue').select('*').order('created_at', { ascending: false }).limit(400),
    sb.from('profiles').select('id,full_name,email'),
    sb.from('sessions').select('id,title,starts_at,ends_at,kind'),
  ]);
  const rows = q.data || [];
  const open = rows.filter((r) => r.status === 'open');
  const closed = rows.filter((r) => r.status !== 'open').slice(0, 40);
  const pm = {}, sm = {};
  (profs.data || []).forEach((p) => { pm[p.id] = p; });
  (sess.data || []).forEach((x) => { sm[x.id] = x; });
  const who = (r) => (pm[r.player_id] && (pm[r.player_id].full_name || pm[r.player_id].email)) || 'Player';
  const ses = (r) => sm[r.session_id] || {};
  const KIND = { cutoff: 'No confirmation by midnight', cancel_reason: 'Cancelled with a reason', no_show: 'No-show', other: 'Other' };
  const DEC = { fine: 'Fine applied', deduct: 'Sessions deducted', none: 'No fine', both: 'Fine and sessions' };

  const node = document.createElement('div');
  const card = (r) => {
    const x = ses(r);
    return `<div class="item" style="align-items:flex-start">
      <div class="body" style="min-width:0">
        <b>${esc(who(r))}</b>
        <span>${esc(x.title || 'Session')}${x.starts_at ? ' · ' + esc(fmtDayLong(x.starts_at)) + ' · ' + esc(fmtTime(x.starts_at)) : ''}</span>
        <div class="tagrow" style="margin-top:6px"><span class="badge y">${esc(KIND[r.kind] || r.kind)}</span></div>
        ${r.reason ? `<p class="small muted" style="margin:8px 0 0;white-space:normal;overflow-wrap:anywhere">${esc(r.reason)}</p>` : ''}
      </div>
      <div class="acts" style="flex-wrap:wrap">
        <button class="btn xs lime" data-fine="${r.id}">Apply fine</button>
        <button class="btn xs ghost" data-deduct="${r.id}">Deduct a session</button>
        <button class="btn xs ghost" data-none="${r.id}">No fine</button>
      </div></div>`;
  };
  const paint = () => {
    node.innerHTML = `
      <div class="card">
        <div class="between" style="gap:10px;align-items:flex-start">
          <div><span class="kicker">Needs your call</span><h2 style="margin:6px 0 2px">Review</h2>
          <p class="small muted" style="margin:0">Sessions that came off the schedule without a confirmation, and cancellations with a reason. Nothing is deducted until you decide.</p></div>
          <span class="badge ${open.length ? 'y' : 'g'}">${open.length} open</span>
        </div>
      </div>
      <div class="card" style="margin-top:14px">
        ${open.length ? open.map(card).join('') : '<div class="empty"><b>Nothing waiting</b>Every session so far was confirmed or handled.</div>'}
      </div>
      ${closed.length ? `<div class="card" style="margin-top:14px"><span class="kicker">Decided</span>
        ${closed.map((r) => `<div class="item" style="align-items:flex-start"><div class="body" style="min-width:0"><b>${esc(who(r))}</b>
          <span>${esc((ses(r).title || 'Session'))}${r.decided_at ? ' · ' + esc(rel(r.decided_at)) : ''}</span>
          <div class="tagrow" style="margin-top:6px"><span class="badge ${r.decision === 'none' ? 'g' : 'b'}">${esc(DEC[r.decision] || r.decision || 'Decided')}</span></div></div></div>`).join('')}
      </div>` : ''}`;
    wire();
  };
  const mark = async (r, decision) => {
    const { error } = await sb.from('review_queue').update({ status: 'decided', decision, decided_by: (state.me && state.me.id) || null, decided_at: new Date().toISOString() }).eq('id', r.id);
    if (error) { toast(error.message, 'bad'); return false; }
    return true;
  };
  const applyModal = (r, kind) => {
    const isFine = kind === 'fine';
    openModal({
      title: isFine ? 'Fine' : 'Deduct sessions',
      hint: `${who(r)} · ${(ses(r).title || 'Session')}${ses(r).starts_at ? ' · ' + fmtDayLong(ses(r).starts_at) : ''}`,
      body: isFine
        ? `<label class="field"><span>Fine amount (EGP)</span><input class="inp" id="am" type="number" min="0" step="50" value="0"></label>`
        : `<label class="field"><span>Sessions to deduct</span><input class="inp" id="sn" type="number" min="1" value="1"></label>`,
      actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: isFine ? 'Apply fine' : 'Deduct', cls: 'lime', onClick: async (n) => {
          const amount = isFine ? Number(n.querySelector('#am').value) || 0 : 0;
          const sessions = isFine ? 0 : Number(n.querySelector('#sn').value) || 0;
          if (isFine && amount <= 0) { toast('Enter an amount', 'bad'); return false; }
          if (!isFine && sessions <= 0) { toast('Enter how many sessions', 'bad'); return false; }
          const note = r.reason ? `${KIND[r.kind] || 'Review'}: ${r.reason}` : (KIND[r.kind] || 'No confirmation');
          const { error } = await sb.rpc('apply_penalty', {
            p_player: r.player_id, p_session: r.session_id || null, p_attendance: null,
            p_kind: kind, p_amount: amount, p_sessions: sessions, p_note: note,
          });
          if (error) { toast(error.message, 'bad'); return false; }
          if (!(await mark(r, kind))) return false;
          toast(isFine ? 'Fine is on his record.' : 'Sessions deducted.', 'good');
          window.dispatchEvent(new CustomEvent('vamos-refresh'));
        },
      }],
    });
  };
  const wire = () => {
    node.querySelectorAll('[data-fine]').forEach((b) => { b.onclick = () => applyModal(open.find((r) => r.id === b.dataset.fine), 'fine'); });
    node.querySelectorAll('[data-deduct]').forEach((b) => { b.onclick = () => applyModal(open.find((r) => r.id === b.dataset.deduct), 'sessions'); });
    node.querySelectorAll('[data-none]').forEach((b) => {
      b.onclick = async () => {
        const r = open.find((x) => x.id === b.dataset.none);
        if (!(await confirmBox('No fine?', 'This closes the review with nothing on his record.', 'No fine'))) return;
        if (await mark(r, 'none')) { toast('Closed, nothing applied.', 'good'); window.dispatchEvent(new CustomEvent('vamos-refresh')); }
      };
    });
  };
  paint();
  return { title: 'Review', sub: 'Fines and deductions are your call', node };
}
