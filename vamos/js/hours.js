import { sb, state } from './db.js?v=1796858905';
import { sessionModal } from './staff.js?v=1796858905';
import { shiftModal } from './team.js?v=1796858905';
import { esc, icon, toast, openModal, confirmBox, fmtDayLong, hhmm, hhmm12, money, todayStr, cairoISO, searchSelect } from './ui.js?v=1796858905';

const uid = () => state.session.user.id;
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));
const pad = (n) => String(n).padStart(2, '0');
const addDays = (ds, n) => {
  const d = new Date(ds + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dowOf = (ds) => new Date(ds + 'T12:00:00Z').getUTCDay();
const HOUR = 3600e3;
const goDay = (d) => {
  const h = '#/staff/hours?d=' + d;
  if (location.hash === h) window.dispatchEvent(new CustomEvent('vamos-refresh'));
  else location.hash = h;
};

export async function hoursPage(params) {
  let day = (params && params.get && params.get('d')) || todayStr();
  const [profs, sh, courts, ses, acc] = await Promise.all([
    sb.from('profiles').select('id,full_name,email,role,status').in('role', ['coach', 'admin']).eq('status', 'active').order('full_name'),
    sb.from('coach_shifts').select('*').eq('active', true),
    sb.from('courts').select('*').eq('active', true).order('name'),
    sb.from('sessions').select('id,title,kind,starts_at,ends_at,coach_id,court_id,capacity,status,notes,level').gte('starts_at', cairoISO(day, '00:00')).lt('starts_at', cairoISO(addDays(day, 1), '00:00')),
    sb.from('profiles').select('id,full_name,email,role,status').eq('role', 'player').eq('status', 'active').order('full_name'),
  ]);
  const worksOrTeaches = (cid) => (sh.data || []).some((s) => s.coach_id === cid) || (ses.data || []).some((s) => s.coach_id === cid);
  const coaches = (profs.data || []).filter((c) => c.role === 'coach' || worksOrTeaches(c.id));
  const players = acc.data || [];
  const list = (ses.data || []).filter((s) => s.status !== 'cancelled');
  const bk = list.length
    ? (await sb.from('bookings').select('id,session_id,player_id,status,rsvp').in('session_id', list.map((s) => s.id)).in('status', ['requested', 'confirmed', 'attended'])).data || []
    : [];
  const pname = {};
  players.forEach((p) => { pname[p.id] = p.full_name || p.email || 'Player'; });
  (profs.data || []).forEach((p) => { pname[p.id] = pname[p.id] || p.full_name || p.email; });
  const bySess = {};
  bk.forEach((b) => { (bySess[b.session_id] = bySess[b.session_id] || []).push(b); });

  const shiftsOn = (cid) => (sh.data || []).filter((s) => s.coach_id === cid && Number(s.weekday) === dowOf(day))
    .sort((a, b) => a.starts.localeCompare(b.starts));
  const sessOf = (cid) => list.filter((s) => s.coach_id === cid).sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  // one-hour slots between the coach's working hours that no session covers
  const freeSlots = (cid) => {
    const out = [];
    shiftsOn(cid).forEach((shift) => {
      const from = Number(shift.starts.slice(0, 2));
      const to = Number(shift.ends.slice(0, 2)) + (shift.ends.slice(3, 5) === '00' ? 0 : 1);
      for (let h = from; h < to; h++) {
        const a = new Date(cairoISO(day, pad(h) + ':00')).getTime();
        const b = a + HOUR;
        const busy = sessOf(cid).some((s) => new Date(s.starts_at).getTime() < b && new Date(s.ends_at).getTime() > a);
        if (!busy) out.push(pad(h) + ':00');
      }
    });
    return out;
  };

  // why a coach has nothing open today: never set any hours, not working this weekday, or fully booked
  const shiftsAny = (cid) => (sh.data || []).filter((s) => s.coach_id === cid);
  const dayState = (cid) => {
    if (!shiftsAny(cid).length) return 'none';
    if (!shiftsOn(cid).length) return 'notday';
    return freeSlots(cid).length ? 'free' : 'full';
  };
  const whyNone = (cid) => {
    const base = dayState(cid) === 'none'
      ? 'No working hours set at all for this coach.'
      : 'Has hours on other days, but nothing set for this day.';
    const n = sessOf(cid).length;
    return n ? `${base} ${n} session${n > 1 ? 's' : ''} already on this day.` : base;
  };
  const setHours = (cid) => shiftModal(cid, courts.data || [], () => refresh(), dowOf(day));

  const node = document.createElement('div');
  const mq = window.matchMedia('(max-width: 700px)');
  let sel = mq.matches && coaches[0] ? coaches[0].id : null;
  const endHour = (ts) => { const t = hhmm(ts); return Number(t.slice(0, 2)) + (t.slice(3, 5) === '00' ? 0 : 1); };

  const draw = () => {
    const shown = sel ? coaches.filter((c) => c.id === sel) : coaches;
    const hours = [];
    let lo = 24; let hi = 0;
    shown.forEach((c) => shiftsOn(c.id).forEach((s) => {
      lo = Math.min(lo, Number(s.starts.slice(0, 2)));
      hi = Math.max(hi, Number(s.ends.slice(0, 2)) + (s.ends.slice(3, 5) === '00' ? 0 : 1));
    }));
    shown.forEach((c) => sessOf(c.id).forEach((s) => {
      lo = Math.min(lo, Number(hhmm(s.starts_at).slice(0, 2)));
      hi = Math.max(hi, endHour(s.ends_at));
    }));
    const anyTime = lo < hi;
    if (!anyTime) { lo = 8; hi = 9; }
    for (let h = lo; h < hi; h++) hours.push(h);

    const freeLine = shown.map((c) => {
      const st = dayState(c.id);
      const f = st === 'free' ? freeSlots(c.id) : [];
      const why = st === 'free' ? '' : st === 'full' ? 'Every slot inside his hours is already booked.' : whyNone(c.id);
      return `<div class="item" style="padding:8px 0"><div class="body"><b>${esc(c.full_name || c.email)}</b>
        <span>${why ? why : f.map((t) => `<span class="badge g" style="margin:2px 4px 2px 0">${esc(hhmm12(cairoISO(day, t)))}</span>`).join('')}</span></div>
        ${why ? `<button class="btn xs ghost" data-hours="${c.id}">Set hours</button>` : ''}</div>`;
    }).join('');

    const shownMissing = shown.filter((c) => dayState(c.id) === 'none' || dayState(c.id) === 'notday');

    node.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="between" style="gap:10px;flex-wrap:wrap;align-items:center">
          <div>
            <span class="kicker">Working hours</span>
            <h2 style="margin:4px 0 2px">${esc(fmtDayLong(day))}</h2>
            <p class="tiny muted" style="margin:0">Every coach, every slot. Tap a booked slot to move, cancel or edit it. Tap an empty slot to book someone in or create a session.</p>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <button class="btn ghost sm" id="prev">${icon('back', 14) || '‹'}</button>
            <input class="inp" id="d" type="date" value="${esc(day)}" style="width:auto">
            <button class="btn ghost sm" id="next">›</button>
            <button class="btn ghost sm" id="today">Today</button>
          </div>
        </div>
      </div>
      ${shownMissing.length ? `<div class="card" style="margin-bottom:14px">
        <h3 style="margin:0 0 4px">Working hours are missing</h3>
        <p class="tiny muted" style="margin:0 0 8px">A coach can only be booked inside his own working hours, and these have none set for ${esc(fmtDayLong(day))}. So the grid shows "no hours" rather than "off", and the free-slots list can only offer what his hours allow.</p>
        <div class="list">${shownMissing.map((c) => `<div class="item"><div class="body"><b>${esc(c.full_name || c.email)}</b><span>${esc(whyNone(c.id))}</span></div>
          <button class="btn xs lime" data-hours="${c.id}">${icon('plus', 13)} Set hours</button></div>`).join('')}</div>
      </div>` : ''}
      <div class="row" id="pick" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">
        <button class="btn sm ${sel ? 'ghost' : 'lime'}" data-pick="all">Everyone</button>
        ${coaches.map((c) => `<button class="btn sm ${sel === c.id ? 'lime' : 'ghost'}" data-pick="${c.id}">${esc(c.full_name || c.email)}</button>`).join('')}
      </div>
      ${anyTime ? `<div class="card tight" style="margin-bottom:14px;overflow:auto">
        <table class="tbl" id="grid" style="min-width:${Math.max(320, 92 + shown.length * 150)}px;border-collapse:separate;border-spacing:0">
          <thead><tr><th style="position:sticky;left:0;background:var(--card);z-index:2;width:74px">Time</th>
            ${shown.map((c) => `<th style="text-align:center;min-width:150px">${esc((c.full_name || c.email || '').split(' ')[0])}</th>`).join('')}</tr></thead>
          <tbody>${hours.map((h) => `<tr>
            <td style="position:sticky;left:0;background:var(--card);z-index:1;white-space:nowrap;font-size:12px">${esc(hhmm12(cairoISO(day, pad(h) + ':00')))}</td>
            ${shown.map((c) => cell(c, h)).join('')}
          </tr>`).join('')}</tbody>
        </table>
      </div>` : `<div class="card" style="margin-bottom:14px"><p class="tiny muted" style="margin:0">Nothing on the calendar for ${esc(fmtDayLong(day))}: no working hours and no sessions.</p></div>`}
      <div class="card"><h3 style="margin:0 0 8px">Free slots ${esc(fmtDayLong(day))}</h3>
        <p class="tiny muted" style="margin:0 0 8px">Worked out from each coach's own working hours, minus the sessions already booked. If his hours are missing, nothing can be offered as free.</p>
        <div class="list">${freeLine || '<p class="tiny muted" style="margin:0">No coach is shown for this day.</p>'}</div>
      </div>`;

    node.querySelector('#prev').onclick = () => goDay(addDays(day, -1));
    node.querySelector('#next').onclick = () => goDay(addDays(day, 1));
    node.querySelector('#today').onclick = () => goDay(todayStr());
    node.querySelector('#d').onchange = (e) => { if (e.target.value) goDay(e.target.value); };
    node.querySelectorAll('[data-sess]').forEach((b) => { b.onclick = () => sessionSheet(list.find((s) => s.id === b.dataset.sess)); });
    node.querySelectorAll('[data-free]').forEach((b) => { b.onclick = () => slotMenu(b.dataset.free, b.dataset.at); });
    node.querySelectorAll('[data-new]').forEach((b) => { b.onclick = () => openNewSession(b.dataset.new, b.dataset.at); });
    node.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => { sel = b.dataset.pick === 'all' ? null : b.dataset.pick; draw(); }; });
    node.querySelectorAll('[data-hours]').forEach((b) => { b.onclick = () => setHours(b.dataset.hours); });
  };

  const openNewSession = (coachId, at) => {
    const staff = (profs.data || []).filter((c) => c.role === 'coach' || c.role === 'admin');
    sessionModal(null, { coaches: staff, courts: courts.data || [], day, time: at, coachId });
  };

  const slotMenu = (coachId, at) => {
    const c = coaches.find((x) => x.id === coachId) || {};
    const m = openModal({
      title: `${hhmm12(cairoISO(day, at))} · ${fmtDayLong(day)}`,
      hint: `${c.full_name || 'Coach'} has nothing booked then.`,
      body: `<button class="btn ghost" id="bp" style="width:100%;margin-bottom:8px">Book a player</button>
        <button class="btn ghost" id="ns" style="width:100%">Create a session</button>`,
      actions: [{ label: 'Close', cls: 'ghost' }],
    });
    m.node.querySelector('#bp').onclick = () => { m.close(); bookSheet(coachId, at); };
    m.node.querySelector('#ns').onclick = () => { m.close(); openNewSession(coachId, at); };
  };

  const cell = (c, h) => {
    const a = new Date(cairoISO(day, pad(h) + ':00')).getTime();
    const b = a + HOUR;
    const works = shiftsOn(c.id).some((s) => Number(s.starts.slice(0, 2)) <= h && (Number(s.ends.slice(0, 2)) + (s.ends.slice(3, 5) === '00' ? 0 : 1)) > h);
    const here = sessOf(c.id).filter((s) => new Date(s.starts_at).getTime() >= a && new Date(s.starts_at).getTime() < b);
    const over = sessOf(c.id).filter((s) => new Date(s.starts_at).getTime() < a && new Date(s.ends_at).getTime() > a);
    if (here.length) {
      return `<td style="vertical-align:top;padding:4px">${here.map((s) => {
        const pl = (bySess[s.id] || []).map((x) => pname[x.player_id] || 'Player');
        return `<button class="btn xs" data-sess="${s.id}" style="display:block;width:100%;text-align:right;background:var(--accent);color:#06121a;border:0;border-radius:10px;padding:6px 8px;margin-bottom:4px;font-size:11.5px;line-height:1.25">
          <b style="display:block;font-size:12px">${esc(pl.join(' + ') || 'Nobody booked')}</b>
          <span style="opacity:.8">${esc(s.kind === 'group' ? 'Group' : 'Private')} · ${esc(hhmm12(s.starts_at))}</span></button>`;
      }).join('')}</td>`;
    }
    if (over.length) return '<td style="text-align:center;color:var(--dim);font-size:11px">▸</td>';
    if (!works) {
      const hasToday = shiftsOn(c.id).length > 0;
      return `<td style="text-align:center;padding:4px"><button class="btn xs ghost" data-new="${c.id}" data-at="${pad(h)}:00" title="${hasToday ? 'Outside this coach\'s hours. Tap to add a session.' : 'This coach has no working hours on this day. Tap to add a session and set his hours.'}" style="width:100%;font-size:${hasToday ? '11.5px' : '10.5px'};opacity:.5">${hasToday ? 'off' : 'no hours'}</button></td>`;
    }
    return `<td style="text-align:center;padding:4px"><button class="btn xs ghost" data-free="${c.id}" data-at="${pad(h)}:00" style="width:100%;font-size:11.5px;opacity:.75">Free</button></td>`;
  };

  const sessionSheet = (s) => {
    if (!s) return;
    const pl = bySess[s.id] || [];
    const frees = freeSlots(s.coach_id).filter((t) => cairoISO(day, t) !== s.starts_at);
    const others = list.filter((x) => x.id !== s.id && (bySess[x.id] || []).length < x.capacity)
      .map((x) => ({ id: x.id, label: `${hhmm12(x.starts_at)} · ${(coaches.find((c) => c.id === x.coach_id) || {}).full_name || 'Coach'} · ${(bySess[x.id] || []).length}/${x.capacity}` }));
    const m = openModal({
      title: pl.length ? pl.map((x) => pname[x.player_id]).join(' + ') : 'Empty session',
      hint: `${hhmm12(s.starts_at)} - ${hhmm12(s.ends_at)} · ${s.kind === 'group' ? 'Group' : 'Private'} · ${(coaches.find((c) => c.id === s.coach_id) || {}).full_name || 'No coach'}${s.notes ? ' · ' + esc(s.notes) : ''}`,
      wide: true,
      body: `
        <div class="card" style="padding:12px;margin-bottom:12px">
          <div class="kicker" style="margin-bottom:6px">Move this session</div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <input class="inp" id="mt" type="time" value="${esc(hhmm(s.starts_at))}" style="width:auto">
            <select class="inp" id="md" style="width:auto">
              <option value="${esc(day)}">${esc(fmtDayLong(day))}</option>
              <option value="${esc(addDays(day, 1))}">${esc(fmtDayLong(addDays(day, 1)))}</option>
              <option value="${esc(addDays(day, 2))}">${esc(fmtDayLong(addDays(day, 2)))}</option>
            </select>
            <button class="btn lime sm" id="mv">Move</button>
          </div>
          ${frees.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${frees.map((t) => `<button class="btn xs ghost" data-quick="${t}">${esc(hhmm12(cairoISO(day, t)))}</button>`).join('')}</div>` : ''}
        </div>
        <div class="card" style="padding:12px;margin-bottom:12px">
          <div class="kicker" style="margin-bottom:6px">Players</div>
          ${pl.length ? pl.map((x) => `<div class="between" style="gap:8px;padding:6px 0;border-bottom:1px solid var(--line)">
            <div style="min-width:0"><b style="font-size:13.5px">${esc(pname[x.player_id] || 'Player')}</b>
              <div class="tiny muted">${x.rsvp === 'yes' ? 'Coming' : x.rsvp === 'no' ? 'Said no' : 'Not answered'}${x.status === 'attended' ? ' · attended' : ''}</div></div>
            <div class="row" style="gap:6px"><button class="btn xs ghost" data-mvp="${x.id}">Move</button><button class="btn xs danger" data-rm="${x.id}">Remove</button></div>
          </div>`).join('') : '<p class="tiny muted" style="margin:0">Nobody is booked on this session.</p>'}
          <button class="btn ghost sm" id="addp" style="margin-top:10px">${icon('plus', 13)} Book a player here</button>
        </div>
        <div class="card" style="padding:12px">
          <div class="kicker" style="margin-bottom:6px">Details</div>
          <div class="grid2" style="gap:10px">
            <label class="field"><span>Title</span><input class="inp" id="ti" value="${esc(s.title)}"></label>
            <label class="field"><span>Type</span><select class="inp" id="kd"><option value="private" ${s.kind !== 'group' ? 'selected' : ''}>Private</option><option value="group" ${s.kind === 'group' ? 'selected' : ''}>Group</option></select></label>
            <label class="field"><span>Court</span><select class="inp" id="ct"><option value="">No court</option>${(courts.data || []).map((c) => `<option value="${c.id}" ${c.id === s.court_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
            <label class="field"><span>Places</span><input class="inp" id="cp" type="number" min="1" max="8" value="${s.capacity}"></label>
          </div>
          <label class="field"><span>Note</span><input class="inp" id="nt" value="${esc(s.notes || '')}" placeholder="optional"></label>
          <button class="btn lime sm" id="saved" style="margin-top:8px">Save details</button>
          <button class="btn danger sm" id="cancel" style="margin-top:8px;margin-left:6px">Cancel this session</button>
        </div>`,
      actions: [{ label: 'Close', cls: 'ghost' }],
    });

    const modalNode = m.node;
    const q = (sel) => modalNode.querySelector(sel);
    const doMove = async (starts) => {
      const { error } = await sb.rpc('move_session', { p_session: s.id, p_starts: starts });
      if (error) return toast(error.message, 'bad');
      toast('Session moved', 'good');
      m.close();
      refresh();
    };
    q('#mv').onclick = () => {
      const t = q('#mt').value; const d = q('#md').value;
      if (!t) return toast('Pick a time', 'bad');
      doMove(cairoISO(d, t));
    };
    modalNode.querySelectorAll('[data-quick]').forEach((b) => { b.onclick = () => doMove(cairoISO(day, b.dataset.quick)); });
    modalNode.querySelectorAll('[data-mvp]').forEach((b) => {
      b.onclick = () => {
        openModal({
          title: 'Move this player', hint: 'Pick another session today, or a free slot with the same coach.',
          body: `${others.length ? `<label class="field"><span>Session with a free place</span><select class="inp" id="ts"><option value="">Choose…</option>${others.map((o) => `<option value="${o.id}">${esc(o.label)}</option>`).join('')}</select></label>` : ''}
            <label class="field"><span>Or a free slot with this coach</span><select class="inp" id="fs"><option value="">Choose…</option>${frees.map((t) => `<option value="${t}">${esc(hhmm12(cairoISO(day, t)))}</option>`).join('')}</select></label>`,
          actions: [{ label: 'Cancel', cls: 'ghost' }, {
            label: 'Move player', cls: 'lime', onClick: async (n) => {
              const ts = n.querySelector('#ts') ? n.querySelector('#ts').value : '';
              const fs = n.querySelector('#fs').value;
              if (!ts && !fs) { toast('Pick where to move him', 'bad'); return false; }
              if (ts) {
                const { error } = await sb.rpc('move_booking', { p_booking: b.dataset.mvp, p_session: ts });
                if (error) { toast(error.message, 'bad'); return false; }
              } else {
                const { error } = await sb.rpc('admin_book_slot', { p_coach: s.coach_id, p_court: s.court_id, p_starts: cairoISO(day, fs), p_minutes: Math.round((new Date(s.ends_at) - new Date(s.starts_at)) / 60000), p_player: (bySess[s.id] || []).find((x) => x.id === b.dataset.mvp).player_id, p_kind: s.kind });
                if (error) { toast(error.message, 'bad'); return false; }
                await sb.rpc('cancel_booking_with_reason', { p_booking: b.dataset.mvp, p_reason: 'Moved to another slot by the academy' });
              }
              toast('Player moved', 'good');
              refresh();
            },
          }],
        });
      };
    });
    modalNode.querySelectorAll('[data-rm]').forEach((b) => {
      b.onclick = async () => {
        if (!(await confirmBox('Remove this player?', 'His booking is cancelled. Nothing is deducted automatically.', 'Remove', 'danger'))) return;
        const { error } = await sb.rpc('cancel_booking_with_reason', { p_booking: b.dataset.rm, p_reason: 'Removed by the academy' });
        if (error) return toast(error.message, 'bad');
        toast('Removed', 'good'); refresh();
      };
    });
    q('#addp').onclick = () => {
      const pl = players.map((p) => `<option value="${p.id}">${esc(p.full_name || p.email)}</option>`).join('');
      const m = openModal({
        title: 'Book a player here', hint: `${hhmm12(s.starts_at)} · ${(coaches.find((c) => c.id === s.coach_id) || {}).full_name || 'Coach'}`,
        body: `<label class="field"><span>Player</span><select class="inp" id="pp">${pl}</select></label>`,
        actions: [{ label: 'Cancel', cls: 'ghost' }, {
          label: 'Book', cls: 'lime', onClick: async (n) => {
            const { error } = await sb.rpc('staff_book_player', { p_session: s.id, p_player: n.querySelector('#pp').value });
            if (error) { toast(error.message, 'bad'); return false; }
            toast('Booked', 'good'); refresh();
          },
        }],
      });
      searchSelect(m.node.querySelector('#pp'));
    };
    q('#saved').onclick = async () => {
      const patch = { title: q('#ti').value.trim() || s.title, kind: q('#kd').value, court_id: q('#ct').value || null, capacity: Number(q('#cp').value) || s.capacity, notes: q('#nt').value.trim() || null };
      const { error } = await sb.from('sessions').update(patch).eq('id', s.id);
      if (error) return toast(error.message, 'bad');
      toast('Details saved', 'good'); refresh();
    };
    q('#cancel').onclick = async () => {
      if (!(await confirmBox('Cancel this session?', 'Everyone booked is told it is cancelled. No sessions are deducted.', 'Cancel session', 'danger'))) return;
      const { error } = await sb.rpc('cancel_session', { p_session: s.id, p_reason: 'Cancelled by the academy' });
      if (error) return toast(error.message, 'bad');
      toast('Session cancelled', 'good'); refresh();
    };
  };

  const bookSheet = (coachId, at) => {
    const c = coaches.find((x) => x.id === coachId) || {};
    const m = openModal({
      title: `Book ${hhmm12(cairoISO(day, at))}`,
      hint: `${c.full_name || 'Coach'} · ${fmtDayLong(day)}`,
      body: `<label class="field"><span>Player</span><select class="inp" id="bp">${players.map((p) => `<option value="${p.id}">${esc(p.full_name || p.email)}</option>`).join('')}</select></label>
        <div class="grid2" style="gap:10px">
          <label class="field"><span>Type</span><select class="inp" id="bk"><option value="private">Private</option><option value="group">Group of 2</option></select></label>
          <label class="field"><span>Minutes</span><select class="inp" id="bm"><option value="60">60</option><option value="90">90</option><option value="120">120</option></select></label>
        </div>`,
      actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: 'Book', cls: 'lime', onClick: async (n) => {
          const { error } = await sb.rpc('admin_book_slot', {
            p_coach: coachId, p_court: null, p_starts: cairoISO(day, at),
            p_minutes: Number(n.querySelector('#bm').value), p_player: n.querySelector('#bp').value, p_kind: n.querySelector('#bk').value,
          });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Booked', 'good'); refresh();
        },
      }],
    });
    searchSelect(m.node.querySelector('#bp'));
  };

  const onMq = () => {
    const want = mq.matches ? (sel || (coaches[0] ? coaches[0].id : null)) : null;
    if (want !== sel) { sel = want; draw(); }
  };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  draw();
  return { title: 'Working hours', sub: 'Each coach, each day, slot by slot', node };
}
