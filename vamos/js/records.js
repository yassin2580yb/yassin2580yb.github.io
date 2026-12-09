import { sb, state } from './db.js?v=1796798055';
import { esc, icon, toast, openModal, confirmBox, fmtDay, fmtTime, fmtDayLong, money, rel, todayStr, cairoISO, hhmm } from './ui.js?v=1796798055';
import { can } from './perms.js?v=1796798055';
import { BUILD_ID } from './config.js?v=1796798055';

const uid = () => state.session.user.id;
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));
const ATT = { present: ['g', 'Attended'], late: ['y', 'Late'], no_show: ['r', 'No-show'], excused: ['n', 'Excused'] };
const BK = { requested: ['y', 'Requested'], confirmed: ['g', 'Confirmed'], attended: ['b', 'Attended'], cancelled: ['n', 'Cancelled'], late_cancelled: ['r', 'Late cancel'], rejected: ['r', 'Rejected'], no_show: ['r', 'No-show'] };

export async function playerDetail({ id }) {
  const [acc, bk, att, pen, pay, evs] = await Promise.all([
    sb.from('v_player_account').select('*').eq('player_id', id).maybeSingle(),
    sb.from('bookings').select('*, sessions(title,starts_at)').eq('player_id', id).order('created_at', { ascending: false }).limit(40),
    sb.from('session_attendance').select('*, sessions(title,starts_at)').eq('player_id', id).order('marked_at', { ascending: false }).limit(40),
    sb.from('penalties').select('*').eq('player_id', id).order('created_at', { ascending: false }),
    sb.from('payments').select('*').eq('player_id', id).order('created_at', { ascending: false }),
    sb.from('evaluations').select('*').eq('player_id', id).order('created_at', { ascending: false }).limit(10),
  ]);
  const a = acc.data;
  const prof = await sb.from('profiles').select('id,full_name,email,phone,level,status,coach_note,archived_at,coach_id').eq('id', id).maybeSingle();
  const { data: coachList } = await sb.from('public_coaches').select('id,full_name');
  const coachName = (cid) => (coachList || []).find((c) => c.id === cid)?.full_name || '';
  const p = prof.data || {};
  const bookings = bk.data || [];
  const attendance = att.data || [];
  const penalties = pen.data || [];
  const noShows = attendance.filter((x) => x.status === 'no_show');
  const left = a ? Math.max(Number(a.total_sessions) - Number(a.used_sessions), 0) : 0;
  const owed = a ? Math.max(Number(a.charged) - Number(a.paid), 0) : 0;
  const node = document.createElement('div');

  const draw = () => {
    node.innerHTML = `
      <div class="card">
        <div class="between" style="align-items:flex-start;flex-wrap:wrap;gap:10px">
          <div><h3 style="margin:0">${esc(p.full_name || p.email || 'Player')}</h3>
            <div class="tiny muted">${esc(p.email || '')}${p.phone ? ' · ' + esc(p.phone) : ''} · ${esc(p.status || '')}</div>
            <div class="tiny" style="margin-top:6px">Level: <b>${esc(p.level || 'not set')}</b> · Coach: <b>${esc(coachName(p.coach_id) || 'not assigned')}</b></div></div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            ${can('players.level') ? `<button class="btn xs ghost" id="lvl">Set level</button>` : ''}
            ${can('players.manage') ? `<button class="btn xs ghost" id="coachbtn">Assign coach</button>` : ''}
            ${can('bookings.manage') ? `<a class="btn xs ghost" href="#/staff/player-attendance?p=${id}">Attendance</a>` : ''}
            ${can('players.manage') ? `<button class="btn xs ghost" id="credit">Add sessions</button>` : ''}
            ${can('penalties.apply') ? `<button class="btn xs ghost" id="finebtn">Fine / deduct</button>` : ''}
            ${can('players.manage') ? `<button class="btn xs ghost" id="edit">Edit details</button>` : ''}
          </div>
        </div>
        <div class="grid4" style="margin-top:14px">
          <div class="stat"><div class="lb">Sessions left</div><div class="v">${left}</div></div>
          <div class="stat"><div class="lb">Package</div><div class="v">${a ? a.total_sessions : 0}<small>total</small></div></div>
          <div class="stat"><div class="lb">Used</div><div class="v">${a ? a.used_sessions : 0}</div></div>
          ${can('payments.view') ? `<div class="stat"><div class="lb">Owed</div><div class="v">${money(owed)}<small>EGP</small></div></div>` : ''}
          <div class="stat"><div class="lb">No-shows</div><div class="v">${noShows.length}</div></div>
        </div>
      </div>

      <div class="card" style="margin-top:14px"><h3 style="margin:0 0 10px">No-shows</h3>
        ${noShows.length ? `<div class="list">${noShows.map((x) => {
          const done = penalties.find((n) => n.attendance_id === x.id);
          return `<div class="item" style="align-items:flex-start;flex-wrap:wrap">
            <div class="body"><b>${esc(x.sessions?.title || 'Session')}</b><span>${x.sessions?.starts_at ? esc(fmtDay(x.sessions.starts_at) + ' · ' + fmtTime(x.sessions.starts_at)) : ''} · recorded ${rel(x.marked_at)}</span>
            <span class="tiny muted">${done ? `Penalty applied: ${done.kind === 'fine' ? money(done.amount) + ' EGP' : done.kind === 'sessions' ? done.sessions + ' session(s) deducted' : money(done.amount) + ' EGP + ' + done.sessions + ' session(s)'}` : 'Nothing applied'}</span></div>
            ${can('penalties.apply') && !done ? `<button class="btn xs ghost" data-pen="${x.id}">Apply penalty</button>` : ''}</div>`;
        }).join('')}</div>` : `<p class="tiny muted" style="margin:0">No no-shows recorded.</p>`}</div>

      ${penalties.length ? `<div class="card" style="margin-top:14px"><h3 style="margin:0 0 10px">Penalties</h3>
        <div class="list">${penalties.map((n) => `<div class="item"><div class="body"><b>${n.kind === 'fine' ? money(n.amount) + ' EGP fine' : n.kind === 'sessions' ? n.sessions + ' session(s) deducted' : money(n.amount) + ' EGP + ' + n.sessions + ' session(s)'}</b>
          <span>${esc(n.note || '')}</span></div><span class="tiny muted">${rel(n.created_at)}</span></div>`).join('')}</div></div>` : ''}

      <div class="card" style="margin-top:14px"><h3 style="margin:0 0 10px">Sessions</h3>
        <div class="list">${bookings.length ? bookings.map((b) => {
          const [c, l] = BK[b.status] || ['n', b.status];
          return `<div class="item"><div class="body"><b>${esc(b.sessions?.title || 'Session')}</b>
            <span>${b.sessions?.starts_at ? esc(fmtDay(b.sessions.starts_at) + ' · ' + fmtTime(b.sessions.starts_at)) : ''}</span></div>
            <span class="badge ${c}">${l}</span></div>`;
        }).join('') : `<p class="tiny muted" style="margin:0">No sessions yet.</p>`}</div></div>

      <div class="card" style="margin-top:14px"><h3 style="margin:0 0 10px">Payments</h3>
        <div class="list">${(pay.data || []).length ? (pay.data || []).map((x) => `<div class="item"><div class="body"><b>${money(x.amount)} EGP · ${esc({ payment: 'Payment', session: 'Session taken', other: 'Other' }[x.kind] || x.method)}</b><span>${esc([x.method, x.reference, x.note].filter(Boolean).join(' · '))}</span></div>
          <span class="badge ${x.status === 'confirmed' ? 'g' : x.status === 'pending' ? 'y' : 'r'}">${esc(x.status)}</span></div>`).join('') : `<p class="tiny muted" style="margin:0">No payments yet.</p>`}</div></div>

      <div class="card" style="margin-top:14px"><h3 style="margin:0 0 10px">Evaluations</h3>
        <div class="list">${(evs.data || []).length ? (evs.data || []).map((e) => `<div class="item"><div class="date"><b>${e.overall}</b><span>/10</span></div>
          <div class="body"><b>${esc((e.focus_next || e.summary || '').slice(0, 70))}</b><span>${rel(e.created_at)}</span></div></div>`).join('') : `<p class="tiny muted" style="margin:0">No evaluations yet.</p>`}</div></div>`;

    const lv = node.querySelector('#lvl');
    if (lv) lv.onclick = () => {
      openModal({ title: 'Set player level', hint: 'The player sees their level in their progress page.',
        body: `<label class="field"><span>Level</span><input class="inp" id="l" value="${esc(p.level || '')}" placeholder="Beginner / Intermediate / Advanced"></label>`,
        actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Save', cls: 'lime', onClick: async (n) => {
          const { error } = await sb.from('profiles').update({ level: n.querySelector('#l').value.trim() || null }).eq('id', id);
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Level updated', 'good'); refresh();
        } }] });
    };
    const cb = node.querySelector('#coachbtn');
    if (cb) cb.onclick = () => {
      openModal({ title: 'Assign coach', hint: 'This coach sees this player, their bookings and evaluations. Other coaches only see the player if they coach one of their sessions.',
        body: `<label class="field"><span>Coach</span><select class="inp" id="cc"><option value="">No coach</option>${(coachList || []).map((c) => `<option value="${c.id}" ${p.coach_id === c.id ? 'selected' : ''}>${esc(c.full_name)}</option>`).join('')}</select></label>`,
        actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Save', cls: 'lime', onClick: async (n) => {
          const v = n.querySelector('#cc').value || null;
          if (v === (p.coach_id || null)) return true;
          const { error } = await sb.from('profiles').update({ coach_id: v }).eq('id', id);
          if (error) { toast(error.message, 'bad'); return false; }
          toast(v ? 'Coach assigned' : 'Coach removed', 'good'); refresh();
        } }] });
    };
    const ed = node.querySelector('#edit');
    if (ed) ed.onclick = () => {
      openModal({ title: 'Edit player', body: `<div class="grid2" style="gap:12px">
        <label class="field"><span>Name</span><input class="inp" id="n" value="${esc(p.full_name || '')}"></label>
        <label class="field"><span>Phone</span><input class="inp" id="ph" value="${esc(p.phone || '')}"></label></div>
        <label class="field"><span>Status</span><select class="inp" id="s"><option value="active" ${p.status === 'active' ? 'selected' : ''}>Active</option><option value="pending" ${p.status === 'pending' ? 'selected' : ''}>Pending</option><option value="suspended" ${p.status === 'suspended' ? 'selected' : ''}>Suspended</option></select></label>
        <label class="field"><span>Internal note</span><textarea class="inp" id="no">${esc(p.coach_note || '')}</textarea></label>`,
        actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Save', cls: 'lime', onClick: async (n) => {
          const { error } = await sb.from('profiles').update({ full_name: n.querySelector('#n').value.trim(), phone: n.querySelector('#ph').value.trim() || null, status: n.querySelector('#s').value, coach_note: n.querySelector('#no').value.trim() || null }).eq('id', id);
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Saved', 'good'); refresh();
        } }] });
    };
    const cr = node.querySelector('#credit');
    if (cr) cr.onclick = async () => { const m = await import('./staff.js?v=' + BUILD_ID); m.creditsModal(id, p); };
    const fb = node.querySelector('#finebtn');
    if (fb) fb.onclick = () => fineModal(id, () => refresh());
    node.querySelectorAll('[data-pen]').forEach((b) => {
      b.onclick = () => penaltyModal(id, attendance.find((x) => x.id === b.dataset.pen), () => refresh());
    });

    if (!can('payments.view')) node.querySelectorAll('.card > h3').forEach((h) => { if (h.textContent.trim() === 'Payments') h.parentElement.remove(); });
    if (state.me.role === 'admin') node.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:16px;border-color:rgba(255,92,92,.3)">
      <h3 style="margin:0 0 4px">Danger zone</h3>
      <div class="hint">Removing a player takes away their access and hides them everywhere, but keeps their history. Deleting wipes everything for good.</div>
      ${p.archived_at ? `<div class="tiny" style="margin-top:8px;color:#ffcb85">Archived ${esc(rel(p.archived_at))}. They cannot sign in and are hidden from lists.</div>` : ''}
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        ${p.archived_at ? `<button class="btn sm ghost" id="restore">Restore player</button>` : `<button class="btn sm ghost" id="archive">Remove player, keep data</button>`}
        <button class="btn sm danger" id="del">Delete player and all their data</button>
      </div></div>`);
    const ar = node.querySelector('#archive');
    if (ar) ar.onclick = () => openModal({
      title: `Remove ${p.full_name || p.email || 'player'}?`,
      hint: 'They lose access at once and disappear from the app. Nothing is deleted, so you can bring them back later.',
      body: `<div class="card" style="padding:12px"><div class="tiny muted">This will</div>
        <ul class="small" style="margin:8px 0 0 18px;padding:0">
          <li>block their sign-in straight away</li>
          <li>hide them from every list, roster and report</li>
          <li>cancel their upcoming bookings (${bookings.filter((b) => ['requested','confirmed'].includes(b.status) && new Date(b.sessions?.ends_at || b.sessions?.starts_at || 0) > new Date()).length} now). If you restore them later, those bookings are put back only where the session still exists and has room</li>
          <li>clear their notifications and push tokens</li></ul>
        <div class="tiny" style="margin-top:10px">Bookings, payments, credits and evaluations are kept.</div></div>`,
      actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Remove player', cls: 'danger', onClick: async () => {
        const { error } = await sb.rpc('archive_player', { p_user: id });
        if (error) { toast(error.message, 'bad'); return false; }
        toast('Player removed. Their history is kept.', 'good'); refresh();
      } }] });

    const rs = node.querySelector('#restore');
    if (rs) rs.onclick = async () => {
      const { data, error } = await sb.rpc('restore_player', { p_user: id });
      if (error) return toast(error.message, 'bad');
      const ok = data?.restored || 0, no = data?.not_restored || 0;
      openModal({ title: 'Player restored',
        body: `<div class="card" style="padding:12px"><div class="tiny muted">What came back</div>
          <ul class="small" style="margin:8px 0 0 18px;padding:0">
            <li>access and profile: back</li>
            <li>${ok} cancelled booking${ok === 1 ? '' : 's'}: put back</li>
            <li>${no} booking${no === 1 ? '' : 's'}: not restored (session full, cancelled or already over)</li>
            <li>old notifications and push tokens: not restored, the player must enable notifications again</li></ul>
          <div class="tiny" style="margin-top:10px">The player got a message in the app saying exactly this.</div></div>`,
        actions: [{ label: 'Done', cls: 'lime', onClick: () => { refresh(); } }] });
    };

    const dl = node.querySelector('#del');
    if (dl) dl.onclick = () => {
      const nb = bookings.length, np = (pay.data || []).length, ne = (evs.data || []).length, na = attendance.length;
      openModal({
        title: `Delete ${p.full_name || p.email || 'this player'} and all their data`,
        body: `<div class="card" style="padding:12px"><div class="tiny muted">Everything that will be deleted</div>
          <ul class="small" style="margin:8px 0 0 18px;padding:0">
            <li>their profile: name, phone, email, level</li>
            <li>${nb} booking${nb === 1 ? '' : 's'}</li>
            <li>${np} payment${np === 1 ? '' : 's'}</li>
            <li>their session credits and packages</li>
            <li>${ne} evaluation${ne === 1 ? '' : 's'}</li>
            <li>${na} attendance record${na === 1 ? '' : 's'}</li>
            <li>their notifications and push tokens</li>
            <li>their sign-in account, so they can never sign in again</li></ul>
          <div class="tiny" style="margin-top:10px;color:#ffa3a3">This cannot be undone.</div></div>
          <label class="row" style="gap:9px;margin-top:14px;align-items:center"><input type="checkbox" id="ok" style="width:18px;height:18px"><span class="small">I understand this cannot be undone</span></label>`,
        actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Delete permanently', cls: 'danger', onClick: async (n) => {
          if (!n.querySelector('#ok').checked) { toast('Tick the box to confirm', 'bad'); return false; }
          const { error } = await sb.rpc('delete_player', { p_user: id });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Player and all their data deleted', 'good');
          location.hash = '#/staff/players';
        } }] });
    };
  };
  draw();
  return { title: p.full_name || 'Player', sub: 'Record, sessions, money', node };
}

export function penaltyModal(playerId, att, done) {
  openModal({
    title: 'Apply a no-show penalty', hint: 'Nothing is charged or deducted unless you choose it here.',
    body: `<div class="card" style="padding:12px;margin-bottom:12px"><div class="tiny muted">Session</div>
        <b>${esc(att?.sessions?.title || 'Session')}</b><div class="tiny muted">${att?.sessions?.starts_at ? esc(fmtDayLong(att.sessions.starts_at)) : ''}</div></div>
      <label class="field"><span>What to apply</span><select class="inp" id="kd">
        <option value="none">Nothing, just record it</option>
        <option value="sessions">Deduct sessions from their balance</option>
        <option value="fine">Apply a fine</option>
        <option value="both">Both a fine and deduct sessions</option></select></label>
      <div id="fine" style="display:none"><label class="field"><span>Fine amount (EGP)</span><input class="inp" id="am" type="number" min="0" step="50" value="0"></label></div>
      <div id="sess" style="display:none"><label class="field"><span>Sessions to deduct</span><input class="inp" id="sn" type="number" min="1" value="1"></label></div>
      <label class="field"><span>Note (the player sees this)</span><input class="inp" id="nt" placeholder="Late cancellation, no notice"></label>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: 'Apply', cls: 'lime', onClick: async (n) => {
        const kind = n.querySelector('#kd').value;
        if (kind === 'none') { toast('Recorded, nothing applied', 'good'); return true; }
        const { error } = await sb.rpc('apply_penalty', {
          p_player: playerId, p_session: att?.session_id || null, p_attendance: att?.id || null, p_kind: kind,
          p_amount: Number(n.querySelector('#am').value) || 0, p_sessions: Number(n.querySelector('#sn').value) || 0,
          p_note: n.querySelector('#nt').value.trim() || null,
        });
        if (error) { toast(error.message, 'bad'); return false; }
        toast('Penalty applied and the player notified', 'good'); done && done();
      },
    }],
  });
  setTimeout(() => {
    const kd = document.querySelector('#kd');
    if (!kd) return;
    kd.onchange = () => {
      document.querySelector('#fine').style.display = ['fine', 'both'].includes(kd.value) ? 'block' : 'none';
      document.querySelector('#sess').style.display = ['sessions', 'both'].includes(kd.value) ? 'block' : 'none';
    };
  }, 40);
}


export function fineModal(playerId, done) {
  openModal({
    title: 'Fine or deduct sessions',
    hint: 'This goes on the player record straight away and the player is told. Use it for a no-show, a late cancellation, or anything you agreed with him.',
    body: `<label class="field"><span>What to apply</span><select class="inp" id="kd">
        <option value="fine">A fine</option>
        <option value="sessions">Deduct sessions</option>
        <option value="both">Both a fine and sessions</option></select></label>
      <div id="fine"><label class="field"><span>Fine amount (EGP)</span><input class="inp" id="am" type="number" min="0" step="50" value="0"></label></div>
      <div id="sess" style="display:none"><label class="field"><span>Sessions to deduct</span><input class="inp" id="sn" type="number" min="1" value="1"></label></div>
      <label class="field"><span>Reason (the player sees this)</span><input class="inp" id="nt" placeholder="No-show on Sunday, no notice"></label>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: 'Apply', cls: 'lime', onClick: async (n) => {
        const kind = n.querySelector('#kd').value;
        const note = n.querySelector('#nt').value.trim();
        if (!note) { toast('Add a reason, the player sees it', 'bad'); return false; }
        const { error } = await sb.rpc('apply_penalty', {
          p_player: playerId, p_session: null, p_attendance: null, p_kind: kind,
          p_amount: Number(n.querySelector('#am').value) || 0, p_sessions: Number(n.querySelector('#sn').value) || 0, p_note: note,
        });
        if (error) { toast(error.message, 'bad'); return false; }
        toast('Applied. It is on his record and he has been told.', 'good');
        done && done();
      },
    }],
  });
  setTimeout(() => {
    const kd = document.querySelector('#kd');
    if (!kd) return;
    kd.onchange = () => {
      document.querySelector('#fine').style.display = ['fine', 'both'].includes(kd.value) ? 'block' : 'none';
      document.querySelector('#sess').style.display = ['sessions', 'both'].includes(kd.value) ? 'block' : 'none';
    };
  }, 40);
}
