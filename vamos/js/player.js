import { sb, state, setting, rpc } from './db.js?v=1796768836';
import { esc, icon, toast, openModal, confirmBox, fmtDay, fmtTime, fmtDayLong, dnum, dmon, dow, money, rel, copyText, go, dayKey, isIOS, standalone } from './ui.js?v=1796768836';
import { pushState, enable as enablePush, disable as disablePush } from './push.js?v=1796768836';
import { notifyCardHTML, wireNotifyCard } from './notifycard.js?v=1796768836';
import { passkeyCardHTML, wirePasskeyCard } from './security.js?v=1796768836';
import { EVAL_GROUPS, scoredItems } from './evaldefs.js?v=1796768836';

const uid = () => state.session.user.id;

const badgeFor = (s) => ({
  requested: ['y', 'Awaiting confirmation'], confirmed: ['g', 'Confirmed'], attended: ['b', 'Attended'],
  cancelled: ['n', 'Cancelled'], late_cancelled: ['r', 'Late cancel'], rejected: ['r', 'Not accepted'], no_show: ['r', 'No show'],
  removed_unpaid: ['r', 'Removed, unpaid'],
}[s] || ['n', s || '']);

function stat(label, value, unit = '', cls = '') {
  return `<div class="stat ${cls}"><div class="lb">${esc(label)}</div><div class="v">${value}${unit ? `<small>${unit}</small>` : ''}</div></div>`;
}

async function account() {
  const { data } = await sb.from('v_player_account').select('*').eq('player_id', uid()).maybeSingle();
  return data || { total_sessions: 0, used_sessions: 0, booked_sessions: 0, charged: 0, paid: 0, pending_payment: 0 };
}
async function myBookings() {
  const { data } = await sb.from('bookings').select('*, sessions(*)').eq('player_id', uid()).order('created_at', { ascending: false });
  return data || [];
}
const isUpcoming = (b) => b.sessions && b.sessions.status !== 'cancelled' && new Date(b.sessions.starts_at) > new Date() && ['requested', 'confirmed'].includes(b.status);


function notifCard() { return notifyCardHTML(); }
function wireNotifCard(node) { wireNotifyCard(node, () => rerender()); }

export async function home() {
  const [acc, bks, askR] = await Promise.all([account(), myBookings(),
    sb.from('player_requests').select('*').eq('player_id', uid()).order('created_at', { ascending: false }).limit(3)]);
  const asks = askR.data || [];
  const up = bks.filter(isUpcoming).sort((a, b) => new Date(a.sessions.starts_at) - new Date(b.sessions.starts_at));
  const next = up[0];
  const left = Math.max(acc.total_sessions - acc.used_sessions, 0);
  const owed = Math.max(Number(acc.charged) - Number(acc.paid), 0);
  const name = (state.me.full_name || 'player').split(' ')[0];
  const needAsk = !!next && next.status === 'confirmed' && !next.rsvp && new Date(next.sessions.starts_at) > new Date();

  const node = document.createElement('div');
  node.innerHTML = `
    <div class="hero-card">
      <img src="img/f2.jpg" alt="">
      <div class="in">
        ${next ? `
          <div class="d">${next.status === 'confirmed' ? 'Next session' : 'Requested'} · ${esc(fmtDayLong(next.sessions.starts_at))}</div>
          <h2>${fmtTime(next.sessions.starts_at)}</h2>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <span class="badge ${badgeFor(next.status)[0]}">${badgeFor(next.status)[1]}</span>
            <span class="small muted">${esc(next.sessions.title)}${next.sessions.level ? ' · ' + esc(next.sessions.level) : ''}</span>
          </div>
          <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
            ${next.rsvp === 'yes' ? `<span class="badge g">Coming</span>` : ''}
            ${next.rsvp === 'no' ? `<span class="badge r">Not coming</span>` : ''}
            <button class="btn sm ghost" id="cancel">Cancel</button>
          </div>` : `
          <div class="d">No session booked</div>
          <h2>BOOK YOUR<br>NEXT ONE</h2>
          <div class="row" style="gap:8px;margin-top:12px"><a class="btn sm lime" href="#/app/slots">See free slots ${icon('right', 14)}</a></div>`}
      </div>
    </div>

    <div class="card" style="margin-top:16px">
      <h3 style="margin:0 0 4px">Ask the academy</h3>
      <p class="tiny muted" style="margin:0">Type what you want in your own words, in Arabic or English. It goes straight to the academy and the answer shows up here.</p>
      <textarea class="inp" id="asktext" rows="3" placeholder="عايز سيشن برايفت يوم الخميس بعد 7" style="margin-top:10px;width:100%;resize:vertical;min-height:74px"></textarea>
      <div class="row" style="gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap">
        <button class="btn lime sm" id="asksend">Send request</button>
        ${asks[0] ? `<span class="tiny muted">Last: ${esc(String(asks[0].text).slice(0, 60))}${String(asks[0].text).length > 60 ? '...' : ''} · ${esc(asks[0].status === 'pending' ? 'waiting for an answer' : asks[0].status)}</span>` : ''}
      </div>
      ${asks[0] && asks[0].reply ? `<p class="small" style="margin:10px 0 0">Academy: ${esc(asks[0].reply)}</p>` : ''}
    </div>
    ${needAsk ? `<div class="card" style="margin-top:16px;border-color:rgba(88,168,200,.4);background:linear-gradient(180deg,rgba(88,168,200,.07),rgba(88,168,200,.02))">
      <div class="kicker">${esc(fmtDayLong(next.sessions.starts_at))} · ${fmtTime(next.sessions.starts_at)}</div>
      <h3 style="margin:8px 0 2px">Are you coming?</h3>
      <p class="hint" style="margin:0">${esc(next.sessions.title || 'Session')}</p>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn lime" id="rsvp-yes">${icon('check', 15)} Yes, I'm coming</button>
        <button class="btn ghost" id="rsvp-no">No, I'm not coming</button>
      </div>
      <p class="tiny muted" style="margin:10px 0 0">If nobody confirms by midnight the night before, the session comes off the schedule and the academy decides what happens next.</p>
    </div>` : ''}

    ${notifCard()}

    <div class="grid4" style="margin-top:16px">
      ${stat('Sessions left', left, '', 'acc')}
      ${stat('Owed', money(owed), 'EGP', owed > 0 ? '' : '')}
      ${stat('Sessions used', acc.used_sessions, '')}
      ${stat('Paid', money(acc.paid), 'EGP')}
    </div>
    ${(Number(acc.total_sessions) > 0 || Number(acc.used_sessions) > 0) ? `<p class="tiny" style="margin:10px 4px 0"><b style="color:var(--tx)">${acc.total_sessions} total, ${acc.used_sessions} used, ${left} left</b></p>` : ''}
    ${left <= 0 && (Number(acc.total_sessions) > 0 || Number(acc.used_sessions) > 0) ? `<div class="card" style="margin-top:12px;border-color:rgba(255,92,92,.5);background:rgba(255,92,92,.07)"><h3 style="margin:0 0 4px;color:#ffb3b3">Your sessions are finished</h3><p class="tiny" style="margin:0">You have no sessions left to book. Please renew your subscription with the academy. Once it is renewed, your new sessions show up here.</p></div>` : ''}

    <div class="grid2" style="margin-top:16px">
      <div class="card">
        <div class="between" style="margin-bottom:12px"><h3 style="margin:0">Upcoming</h3><a class="tiny" style="color:var(--accent)" href="#/app/sessions">All sessions</a></div>
        <div class="list" id="uplist">
          ${up.length ? up.slice(0, 4).map(sessionRow).join('') : `<div class="empty"><b>Nothing booked yet</b>Pick a slot and your coach will confirm it.</div>`}
        </div>
      </div>
      <div class="col" style="gap:16px">
        <a class="card" href="#/app/slots" style="display:flex;gap:14px;align-items:center">
          <span class="ico" style="width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:rgba(88,168,200,.12);color:var(--accent)">${icon('calendar', 20)}</span>
          <div class="grow"><b style="display:block;font-size:15px">Book a slot</b><span class="small muted">Live availability for the next two weeks</span></div>${icon('right', 16)}
        </a>
        <a class="card" href="#/app/pay" style="display:flex;gap:14px;align-items:center">
          <span class="ico" style="width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:rgba(94,170,202,.14);color:var(--brand2)">${icon('money', 20)}</span>
          <div class="grow"><b style="display:block;font-size:15px">Pay with InstaPay</b><span class="small muted">${owed > 0 ? money(owed) + ' EGP outstanding' : 'You are all settled'}</span></div>${icon('right', 16)}
        </a>
        <a class="card" href="#/app/progress" style="display:flex;gap:14px;align-items:center">
          <span class="ico" style="width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:rgba(255,255,255,.07);color:var(--txt)">${icon('chart', 20)}</span>
          <div class="grow"><b style="display:block;font-size:15px">My progress</b><span class="small muted">Coach evaluations and focus points</span></div>${icon('right', 16)}
        </a>
      </div>
    </div>`;

  wireNotifCard(node);
  const askBtn = node.querySelector('#asksend');
  if (askBtn) {
    askBtn.onclick = async () => {
      const t = node.querySelector('#asktext').value.trim();
      if (t.length < 3) { toast('Write what you need first', 'bad'); return; }
      askBtn.disabled = true;
      const { error } = await sb.rpc('request_from_academy', { p_text: t });
      askBtn.disabled = false;
      if (error) { toast(error.message, 'bad'); return; }
      toast('Sent. The academy will answer you here.', 'good');
      rerender();
    };
  }
  const yb = node.querySelector('#rsvp-yes');
  const nb = node.querySelector('#rsvp-no');
  if (yb) yb.onclick = () => answerRsvp(next, 'yes', yb);
  if (nb) nb.onclick = () => answerRsvp(next, 'no', nb);
  const cn = node.querySelector('#cancel');
  if (cn) cn.onclick = () => cancelFlow(next);

  node.querySelectorAll('[data-cancel]').forEach((b) => {
    b.onclick = (e) => { e.preventDefault(); const b2 = up.find((x) => x.id === b.dataset.cancel); if (b2) cancelFlow(b2); };
  });
  return { title: `Hey, ${name}`, sub: 'Your academy at a glance', node };
}

async function answerRsvp(bk, v, btn) {
  if (v === 'no' && !(await confirmBox('You are not coming?', 'The academy sees your answer and will call you. Your place stays booked until they decide.', 'Yes, not coming', 'danger'))) return;
  if (btn) btn.disabled = true;
  try {
    await rpc('set_attendance_rsvp', { p_booking: bk.id, p_rsvp: v });
    toast(v === 'yes' ? 'See you on court.' : 'Thanks, we will call you.', 'good');
    rerender();
  } catch (e) { toast(e.message, 'bad'); if (btn) btn.disabled = false; }
}

function sessionRow(b) {
  const s = b.sessions || {};
  const [cls, label] = badgeFor(b.status);
  return `<div class="item">
    <div class="date"><b>${dnum(s.starts_at)}</b><span>${dmon(s.starts_at)}</span></div>
    <div class="body"><b>${esc(s.title || 'Session')}</b><span>${fmtTime(s.starts_at)} – ${fmtTime(s.ends_at)}${s.level ? ' · ' + esc(s.level) : ''}</span></div>
    <span class="badge ${cls}">${label}</span>
  </div>`;
}

async function cancelFlow(b) {
  const s = b.sessions || {};
  const hrs = Number(setting('cancel_hours', '12')) || 0;
  const soon = (new Date(s.starts_at) - Date.now()) / 3600000 < hrs;
  openModal({
    title: 'Cancel this session',
    hint: `${s.title || 'Session'} on ${fmtDayLong(s.starts_at)} at ${fmtTime(s.starts_at)}.${soon && b.status === 'confirmed' ? ' This is inside the ' + hrs + 'h window.' : ''}`,
    body: `<label class="field"><span>Why are you cancelling?</span><input class="inp" id="cr" placeholder="Something came up"></label>
      <p class="tiny muted" style="margin:8px 0 0">The academy sees your reason and decides what happens next. Nothing is deducted automatically.</p>`,
    actions: [{ label: 'Keep my place', cls: 'ghost' }, {
      label: 'Cancel session', cls: 'danger', onClick: async (n) => {
        const reason = n.querySelector('#cr').value.trim();
        if (!reason) { toast('Add a short reason', 'bad'); return false; }
        try { await rpc('cancel_booking_with_reason', { p_booking: b.id, p_reason: reason }); toast('Cancelled. The academy will look at it.', 'good'); rerender(); return true; }
        catch (e) { toast(e.message, 'bad'); return false; }
      },
    }],
  });
}

function rerender() { window.dispatchEvent(new CustomEvent('vamos-refresh')); }

/* ---------------------------------------------------------------- slots */
export async function slots() {
  const { data: sess } = await sb.from('v_sessions').select('*').eq('status', 'scheduled').eq('visibility', 'public').gte('starts_at', new Date().toISOString()).order('starts_at').limit(200);
  const list = (sess || []).filter((s) => !s.coach_blocked);
  const days = [...new Set(list.map((s) => dayKey(s.starts_at)))].slice(0, 14);
  let active = days[0] || dayKey(new Date().toISOString());

  const node = document.createElement('div');
  node.innerHTML = `
    <div class="daystrip" id="days"></div>
    <div id="slist"></div>`;

  const draw = () => {
    node.querySelector('#days').innerHTML = days.map((d) => {
      const dt = list.find((s) => dayKey(s.starts_at) === d);
      return `<button data-d="${d}" class="${d === active ? 'on' : ''}"><span>${dow(dt.starts_at)}</span><b>${dnum(dt.starts_at)}</b><span>${dmon(dt.starts_at)}</span></button>`;
    }).join('');
    const items = list.filter((s) => dayKey(s.starts_at) === active);
    const box = node.querySelector('#slist');
    if (!items.length) { box.innerHTML = `<div class="empty"><b>No sessions that day</b>Try another day, or check back soon.</div>`; return; }
    box.innerHTML = `<div class="list">${items.map((s) => {
      const full = s.booked >= s.capacity;
      const mine = s.my_booking_status;
      return `<div class="item">
        <div class="date"><b>${dnum(s.starts_at)}</b><span>${dmon(s.starts_at)}</span></div>
        <div class="body"><b>${esc(s.title)}</b><span>${fmtTime(s.starts_at)} – ${fmtTime(s.ends_at)} · ${esc(s.coach_name || 'Coach')}${s.court_name ? ' · ' + esc(s.court_name) : ''}</span>
        <div class="tagrow" style="margin-top:6px"><span class="badge ${full ? 'r' : 'g'}">${full ? 'Full' : s.capacity - s.booked + ' spots left'}</span>${s.level ? `<span class="badge n">${esc(s.level)}</span>` : ''}<span class="badge n" style="text-transform:capitalize">${esc(s.kind)}</span></div></div>
        <div class="acts">${mine
          ? `<span class="badge ${badgeFor(mine)[0]}">${badgeFor(mine)[1]}</span>`
          : `<button class="btn sm ${full ? 'ghost' : 'lime'}" data-book="${s.id}" ${full ? 'disabled' : ''}>${full ? 'Full' : 'Book'}</button>`}</div>
      </div>`;
    }).join('')}</div>`;
    box.querySelectorAll('[data-book]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true; b.textContent = 'Booking…';
        try { await rpc('book_session', { p_session: b.dataset.book }); toast(setting('auto_confirm') === 'true' ? 'Booked and confirmed.' : 'Request sent. Waiting for the academy to confirm.', 'good'); rerender(); }
        catch (e) { toast(e.message, 'bad'); b.disabled = false; b.textContent = 'Book'; }
      };
    });
  };
  node.querySelector('#days').onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; active = b.dataset.d; draw(); };
  draw();
  return { title: 'Free slots', sub: 'Next two weeks · tap a day', node };
}

/* ---------------------------------------------------------------- sessions */
export async function sessions(params) {
  const [bks, attRows] = await Promise.all([
    myBookings(),
    sb.from('session_attendance').select('*').eq('player_id', uid()),
  ]);
  const att = Object.fromEntries((attRows.data || []).map((a) => [a.session_id, a]));
  // sessions the academy opened for this player only
  const { data: pvrRows } = await sb.from('private_requests').select('*').eq('player_id', uid()).order('created_at', { ascending: false }).limit(3);
  const pendingPvr = (pvrRows || []).find((r) => r.status === 'pending') || null;
  const { data: invRows } = await sb.from('session_invites').select('session_id');
  const invIds = (invRows || []).map((i) => i.session_id);
  let invited = [];
  if (invIds.length) {
    const { data: invs } = await sb.from('v_sessions').select('*').in('id', invIds).eq('status', 'scheduled').gte('starts_at', new Date().toISOString()).order('starts_at');
    invited = (invs || []).filter((sv) => !bks.some((b) => b.session_id === sv.id && ['requested', 'confirmed', 'attended'].includes(b.status)));
  }
  const up = bks.filter((b) => isUpcoming(b) && !att[b.session_id]).sort((a, b) => new Date(a.sessions.starts_at) - new Date(b.sessions.starts_at));
  const past = bks.filter((b) => !up.includes(b)).sort((a, b) => new Date(b.sessions?.starts_at || 0) - new Date(a.sessions?.starts_at || 0));
  let tab = 'up';
  const node = document.createElement('div');
  const focus = params.get('b');
  // inside 48 hours: if my partner never confirmed, I choose keep or cancel
  const offers = {};
  for (const b of up) {
    if (b.status !== 'confirmed' || b.rsvp !== 'yes') continue;
    const hrs = (new Date(b.sessions.starts_at) - Date.now()) / 3600000;
    if (hrs > 48) continue;
    try {
      const { data } = await sb.rpc('session_partners', { p_session: b.sessions.id });
      const silent = (data || []).filter((x) => ['requested', 'confirmed'].includes(x.status) && !x.rsvp);
      if (silent.length) offers[b.id] = silent;
    } catch (e) { console.warn('partners', e.message); }
  }

  // tapping a session reminder opens straight here: one tap to answer, no navigating
  const ask = up.find((b) => b.id === focus && b.status === 'confirmed' && !b.rsvp);
  const quick = () => (!ask ? '' : `<div class="card" style="margin-bottom:14px;border-color:rgba(88,168,200,.5);background:linear-gradient(180deg,rgba(88,168,200,.1),rgba(88,168,200,.02))">
      <span class="kicker">${esc(fmtDayLong(ask.sessions.starts_at))} · ${fmtTime(ask.sessions.starts_at)}</span>
      <h3 style="margin:8px 0 4px">Are you coming?</h3>
      <p class="hint" style="margin:0">${esc(ask.sessions.title || 'Session')}</p>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn lime" data-quick="yes">${icon('check', 15)} Yes, I'm coming</button>
        <button class="btn ghost" data-quick="no">No, not coming</button>
      </div></div>`);

  const offerCards = () => Object.entries(offers).map(([bid, silent]) => {
    const b = bks.find((x) => x.id === bid); if (!b) return '';
    const s = b.sessions || {};
    return `<div class="card" style="margin-bottom:14px;border-color:rgba(88,168,200,.45);background:linear-gradient(180deg,rgba(88,168,200,.08),rgba(88,168,200,.02))">
      <span class="kicker">${esc(fmtDayLong(s.starts_at))} · ${fmtTime(s.starts_at)}</span>
      <h3 style="margin:8px 0 6px">Keep it, or cancel it?</h3>
      <p class="hint" style="margin:0">${esc(silent.map((p) => p.full_name).join(' and '))} did not confirm. Keep the session and you train on your own; the seat is not given to anyone else. Cancel and the session is off for both of you.</p>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn lime" data-keep="${b.id}">Keep my session</button>
        <button class="btn ghost" data-gcancel="${b.id}">Cancel the session</button>
      </div></div>`;
  }).join('');

  const inviteCards = () => (tab !== 'up' ? '' : invited.map((sv) => `
    <div class="card" style="margin-bottom:14px">
      <span class="kicker">Invitation</span>
      <h3 style="margin:8px 0 2px">${esc(sv.title || 'Session')}</h3>
      <div class="small muted">${esc(fmtDayLong(sv.starts_at))} · ${fmtTime(sv.starts_at)}</div>
      <p class="hint" style="margin:0">The academy opened this session for you${sv.coach_name ? ` with ${esc(sv.coach_name)}` : ''}. Confirm and it goes on your schedule.</p>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn lime" data-accept="${sv.id}">Confirm my place</button>
      </div></div>`).join(''));

  const privateCard = () => `<div class="card" style="margin-bottom:14px">
      <div class="between" style="gap:10px;flex-wrap:wrap">
        <div><h3 style="margin:0 0 4px">Train on your own</h3>
          <p class="tiny muted" style="margin:0">${pendingPvr
            ? `You asked for a private session${pendingPvr.preferred_date ? ' on ' + fmtDay(pendingPvr.preferred_date) : ''}${pendingPvr.preferred_time ? ' at ' + String(pendingPvr.preferred_time).slice(0, 5) : ''}. The academy will confirm it with you.`
            : 'Ask the academy for a one-to-one session. They pick the coach and the time and it lands in your sessions.'}</p></div>
        ${pendingPvr ? '<span class="badge y">Waiting</span>' : '<button class="btn lime sm" id="pvr">Request a private session</button>'}
      </div></div>`;

  const privateModal = () => {
    openModal({
      title: 'Request a private session', hint: 'Tell the academy when you would like to train on your own.',
      body: `<div class="grid2" style="gap:10px">
          <label class="field"><span>Day</span><input class="inp" id="pvd" type="date" value="${esc(new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }))}"></label>
          <label class="field"><span>Time</span><input class="inp" id="pvt" type="time" value="18:00"></label>
        </div>
        <label class="field"><span>Preferred coach</span><select class="inp" id="pvc"><option value="">No preference</option><option>Female</option><option>Male</option></select></label>
        <label class="field"><span>Anything else? (optional)</span><input class="inp" id="pvn" placeholder="e.g. I want to work on my serve"></label>`,
      actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: 'Send request', cls: 'lime', onClick: async (n) => {
          const { error } = await sb.rpc('request_private_session', {
            p_date: n.querySelector('#pvd').value || null, p_time: n.querySelector('#pvt').value || null,
            p_coach_pref: n.querySelector('#pvc').value || null, p_note: n.querySelector('#pvn').value.trim() || null,
          });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Sent. The academy will get back to you.', 'good');
          rerender();
        },
      }],
    });
  };

  const draw = () => {
    const rows = tab === 'up' ? up : past;
    node.innerHTML = `
      ${tab === 'up' ? quick() : ''}
      ${tab === 'up' ? privateCard() : ''}
      ${tab === 'up' ? inviteCards() : ''}
      ${tab === 'up' ? offerCards() : ''}
      <div class="tabs"><button data-t="up" class="${tab === 'up' ? 'on' : ''}">Upcoming (${up.length})</button><button data-t="past" class="${tab === 'past' ? 'on' : ''}">History (${past.length})</button></div>
      <div class="list">${rows.length ? rows.map((b) => {
        const s = b.sessions || {};
        const [cls, label] = badgeFor(b.status);
        const hl = focus && b.id === focus;
        return `<div class="item" style="${hl ? 'border-color:rgba(88,168,200,.55);background:rgba(88,168,200,.05)' : ''}">
          <div class="date"><b>${dnum(s.starts_at)}</b><span>${dmon(s.starts_at)}</span></div>
          <div class="body"><b>${esc(s.title || 'Session')}</b><span>${fmtDay(s.starts_at)} · ${fmtTime(s.starts_at)} – ${fmtTime(s.ends_at)}${s.level ? ' · ' + esc(s.level) : ''}</span>
          <div class="tagrow" style="margin-top:6px"><span class="badge ${att && att[s.id] ? (att[s.id].status === 'no_show' ? 'r' : 'b') : cls}">${att && att[s.id] ? ({ present: 'Attended', late: 'Late', no_show: 'No-show', excused: 'Excused' }[att[s.id].status] || label) : label}</span>${b.rsvp === 'yes' ? '<span class="badge g">Coming</span>' : ''}${b.rsvp === 'no' ? '<span class="badge r">Not coming</span>' : ''}${b.rsvp_ask_count >= 2 && !b.rsvp ? `<span class="badge y">Asked ${b.rsvp_ask_count}×</span>` : ''}</div></div>
          <div class="acts">
            ${tab === 'up' && b.status === 'confirmed' && b.rsvp !== 'yes' ? `<button class="btn xs lime" data-rsvp="yes" data-b="${b.id}">Coming</button>` : ''}
            ${tab === 'up' && b.status === 'confirmed' && b.rsvp !== 'no' ? `<button class="btn xs ghost" data-rsvp="no" data-b="${b.id}">Not coming</button>` : ''}
            ${tab === 'up' && ['requested', 'confirmed'].includes(b.status) ? `<button class="btn xs ghost" data-cancel="${b.id}">Cancel</button>` : ''}
          </div></div>`;
      }).join('') : `<div class="empty"><b>Nothing here</b>${tab === 'up' ? 'Book a slot to get started.' : 'Your finished sessions will show here.'}</div>`}</div>`;
    node.querySelectorAll('[data-accept]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true; b.textContent = 'Confirming…';
        try { await sb.rpc('book_session', { p_session: b.dataset.accept }); toast(setting('auto_confirm') === 'true' ? 'Your place is confirmed.' : 'Request sent. Waiting for the academy.', 'good'); rerender(); }
        catch (e) { toast(e.message, 'bad'); b.disabled = false; b.textContent = 'Confirm my place'; }
      };
    });
    node.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { tab = b.dataset.t; draw(); }; });
    const pvrBtn = node.querySelector('#pvr');
    if (pvrBtn) pvrBtn.onclick = privateModal;
    node.querySelectorAll('[data-cancel]').forEach((b) => { b.onclick = () => { const bk = bks.find((x) => x.id === b.dataset.cancel); if (bk) cancelFlow(bk); }; });
    node.querySelectorAll('[data-rsvp]').forEach((b) => {
      b.onclick = () => { const bk = bks.find((x) => x.id === b.dataset.b); if (bk) answerRsvp(bk, b.dataset.rsvp, b); };
    });
    node.querySelectorAll('[data-quick]').forEach((b) => {
      b.onclick = () => { if (ask) answerRsvp(ask, b.dataset.quick, b); };
    });
    node.querySelectorAll('[data-keep]').forEach((b) => {
      b.onclick = async () => {
        if (!(await confirmBox('Keep this session?', 'Your partner comes off it and the seat stays closed, so nobody else can take it. You train on your own.', 'Keep my session'))) return;
        b.disabled = true;
        try { const { data } = await sb.rpc('keep_group_session', { p_booking: b.dataset.keep }); toast(data && data.removed ? 'Session is yours.' : 'Session kept.', 'good'); rerender(); }
        catch (e) { toast(e.message, 'bad'); b.disabled = false; }
      };
    });
    node.querySelectorAll('[data-gcancel]').forEach((b) => {
      b.onclick = async () => {
        if (!(await confirmBox('Cancel the session?', 'The session is cancelled for both of you. Your session credit stays in your account.', 'Cancel the session', 'danger'))) return;
        b.disabled = true;
        try { await sb.rpc('cancel_group_session', { p_booking: b.dataset.gcancel }); toast('Session cancelled.', 'good'); rerender(); }
        catch (e) { toast(e.message, 'bad'); b.disabled = false; }
      };
    });
  };
  draw();
  const ans = params.get('answer');
  if (ask && (ans === 'yes' || ans === 'no')) {
    const ok = true;
    if (ok) answerRsvp(ask, ans, null);
  }
  return { title: 'My sessions', sub: 'Confirm, cancel, review', node };
}

/* ---------------------------------------------------------------- pay */
export async function pay() {
  const [acc, { data: pays }, { data: credits }, { data: pkgs }, { data: myreq }] = await Promise.all([
    account(),
    sb.from('payments').select('*').eq('player_id', uid()).order('created_at', { ascending: false }),
    sb.from('credits').select('*').eq('player_id', uid()).order('created_at', { ascending: false }),
    sb.from('packages').select('*').eq('active', true).order('sort'),
    sb.from('package_requests').select('*').eq('player_id', uid()).eq('status', 'pending').order('created_at', { ascending: false }).limit(1),
  ]);
  const waiting = (myreq || [])[0] || null;
  const packages = pkgs || [];
  const owed = Math.max(Number(acc.charged) - Number(acc.paid), 0);
  const handle = setting('instapay_handle');
  const holder = setting('instapay_name');
  const waNum = setting('instapay_whatsapp');
  const handleUrl = /^https?:\/\//i.test(handle || '') ? handle : '';

  const node = document.createElement('div');
  node.innerHTML = `
    <div class="grid3">
      ${stat('Outstanding', money(owed), 'EGP', owed > 0 ? 'acc' : '')}
      ${stat('Paid', money(acc.paid), 'EGP')}
      ${stat('Charged', money(acc.charged), 'EGP')}
    </div>

    <div class="card" style="margin-top:16px">
      <span class="kicker">Your package</span>
      ${waiting ? `<h3 style="margin:6px 0 4px">Waiting for the academy</h3>
        <p class="small muted" style="margin:0 0 12px">You asked for <b>${esc(waiting.package_name)}</b> (${waiting.sessions} sessions · ${money(waiting.price)} EGP). Once the academy checks your payment the sessions appear here.</p>
        ${waNum ? `<button class="btn ghost" id="wa2">${icon('whatsapp', 16)} Send the screenshot again</button>` : ''}`
      : `<h3 style="margin:6px 0 4px">Pick your package</h3>
        <p class="small muted" style="margin:0 0 12px">Choose what you want to train on, pay it with InstaPay, then send the screenshot on WhatsApp. The academy accepts it and the sessions land on your account.</p>
        <div class="list">${packages.length ? packages.map((k) => `<div class="item">
          <div class="body"><b>${esc(k.name)}</b><span>${k.sessions} session${k.sessions > 1 ? 's' : ''}${k.description ? ' · ' + esc(k.description) : ''}</span></div>
          <div class="acts"><b style="white-space:nowrap;margin-right:8px">${money(k.price)} EGP</b><button class="btn xs lime" data-pkg="${k.id}">Choose</button></div>
        </div>`).join('') : '<p class="tiny muted" style="margin:0">The academy has not set packages yet.</p>'}</div>`}
    </div>

    <div class="instapay" style="margin-top:16px">
      <div class="between" style="flex-wrap:wrap;gap:12px">
        <div>
          <span class="kicker">Pay with InstaPay</span>
          ${handleUrl ? `<a class="handle" href="${esc(handleUrl)}" target="_blank" rel="noopener">${esc(holder || 'Tap to pay with InstaPay')}</a>` : `<div class="handle">${handle ? esc(handle) : 'Handle not set yet'}</div>`}
          ${holder && !handleUrl ? `<div class="small muted">To: ${esc(holder)}</div>` : ''}
        </div>
        ${handleUrl ? `<a class="btn lime" href="${esc(handleUrl)}" target="_blank" rel="noopener" style="text-decoration:none">Pay ${owed > 0 ? money(owed) + ' EGP ' : ''}now</a>` : (handle ? `<button class="copybtn" id="cp">${icon('copy', 15)} Copy handle</button>` : '')}
      </div>
      <ol class="steps" style="margin:16px 0 0;padding:0">
        ${handleUrl ? `<li>Tap the button above and pay ${owed > 0 ? `<b>${money(owed)} EGP</b>` : 'the amount'} in your bank app.</li>` : `<li>Open your bank app and send ${owed > 0 ? `<b>${money(owed)} EGP</b>` : 'the amount'} to the InstaPay handle above.</li>`}
        <li>Send the transfer screenshot on WhatsApp to ${waNum ? `<b>${esc(waNum)}</b>` : 'the academy'}.</li>
        <li>Come back here and tap <b>I've paid</b> with the amount and the reference, so it gets matched to you.</li>
        <li>The academy checks the screenshot and confirms it. Your balance updates and you get a notification either way.</li>
      </ol>
      <div class="row" style="gap:10px;margin-top:18px;flex-wrap:wrap">
        <button class="btn lime" id="ipaid" style="flex:1">I've paid</button>
        ${waNum ? `<button class="btn ghost" id="wa" style="flex:1">${icon('whatsapp', 16)} Send screenshot</button>` : ''}
      </div>
    </div>

    <div class="grid2" style="margin-top:16px">
      <div class="card">
        <h3 style="margin:0 0 12px">Payment history</h3>
        <div class="list">${(pays || []).length ? pays.map((p) => {
          const [cls, label] = { pending: ['y', 'Pending'], confirmed: ['g', 'Confirmed'], rejected: ['r', 'Rejected'] }[p.status] || ['n', p.status];
          return `<div class="item"><div class="body"><b>${money(p.amount)} EGP</b><span>${esc(p.method)}${p.reference ? ' · ' + esc(p.reference) : ''} · ${fmtDay(p.created_at)}</span></div><span class="badge ${cls}">${label}</span></div>`;
        }).join('') : `<div class="empty"><b>No payments yet</b>Your payments will appear here.</div>`}</div>
      </div>
      <div class="card">
        <h3 style="margin:0 0 12px">Sessions added</h3>
        <div class="list">${(credits || []).length ? credits.map((c) => `
          <div class="item"><div class="body"><b>${esc(c.label)} · ${c.sessions} session${c.sessions > 1 ? 's' : ''}</b><span>${money(c.price)} EGP${c.due_date ? ' · due ' + fmtDay(c.due_date) : ''} · ${fmtDay(c.created_at)}</span></div></div>`).join('') : `<div class="empty"><b>No packages yet</b>Ask the academy to add one.</div>`}</div>
      </div>
    </div>`;

  const cp = node.querySelector('#cp');
  if (cp) cp.onclick = () => copyText(handle);
  const wa2 = node.querySelector('#wa2');
  if (wa2) wa2.onclick = () => openWhatsApp({ amount: waiting.price, pkg: waiting.package_name, sessions: waiting.sessions, comment: waiting.note });
  node.querySelectorAll('[data-pkg]').forEach((b) => {
    b.onclick = () => {
      const k = packages.find((x) => x.id === b.dataset.pkg);
      openModal({
        title: `Choose ${k.name}`,
        hint: `${k.sessions} sessions · ${money(k.price)} EGP`,
        body: `<label class="field"><span>Anything you want to tell the academy? (optional)</span><input class="inp" id="cm" placeholder="e.g. I want mornings with coach X"></label>
          <p class="tiny muted" style="margin:6px 0 0">Next: pay ${money(k.price)} EGP with InstaPay, then send the screenshot on WhatsApp. Your message already says which package you picked.</p>`,
        actions: [{ label: 'Cancel', cls: 'ghost' }, {
          label: 'Continue to payment', cls: 'lime', onClick: async (n) => {
            const comment = n.querySelector('#cm').value.trim();
            const { error } = await sb.rpc('request_package', { p_package: k.id, p_note: comment || null });
            if (error) { toast(error.message, 'bad'); return false; }
            toast('Package saved. Pay, then send the screenshot.', 'good');
            rerender();
            openWhatsApp({ amount: k.price, pkg: k.name, sessions: k.sessions, comment });
          },
        }],
      });
    };
  });
  const waBtn = node.querySelector('#wa');
  if (waBtn) waBtn.onclick = () => openWhatsApp({ amount: owed, ref: null });
  node.querySelector('#ipaid').onclick = () => paymentModal(owed);
  return { title: 'Payments', sub: 'InstaPay and balance', node };
}

function paymentModal(owed) {
  const m = openModal({
    title: 'Report a payment', hint: 'Enter what you sent. The academy matches it against the InstaPay transfer.',
    body: `
      <label class="field"><span>Amount (EGP)</span><input class="inp" id="amt" type="number" step="0.01" min="1" inputmode="decimal" value="${owed > 0 ? owed : ''}" placeholder="0"></label>
      <label class="field"><span>Transfer reference (optional)</span><input class="inp" id="ref" placeholder="e.g. 88231904"></label>
      <label class="field"><span>Note (optional)</span><input class="inp" id="note" placeholder="Anything we should know"></label>`,
    actions: [
      { label: 'Cancel', cls: 'ghost' },
      { label: 'Send', cls: 'lime', onClick: async (node) => {
        const amount = Number(node.querySelector('#amt').value);
        if (!amount || amount <= 0) { toast('Enter the amount you sent', 'bad'); return false; }
        const { data: row, error } = await sb.from('payments').insert({
          player_id: uid(), amount, method: 'instapay',
          reference: node.querySelector('#ref').value.trim() || null,
          note: node.querySelector('#note').value.trim() || null,
          status: 'pending', created_by: uid(),
        }).select().single();
        if (error) { toast(error.message, 'bad'); return false; }
        toast('Reported. Now send the screenshot so it can be matched.', 'good');
        rerender();
        if (setting('instapay_whatsapp')) {
          openWhatsApp({ amount, ref: (row?.reference || String(row?.id || '').slice(0, 8)), paymentId: row?.id });
        }
      } },
    ],
  });
  return m;
}

function openWhatsApp({ amount, ref, paymentId, pkg, sessions, comment }) {
  const raw = (setting('instapay_whatsapp') || '').replace(/[^0-9]/g, '');
  if (!raw) { toast('The academy has not set a WhatsApp number yet', 'bad'); return; }
  const me = state.me || {};
  const code = ref || (paymentId ? String(paymentId).slice(0, 8) : '');
  const lines = [
    pkg ? 'Package request' : 'InstaPay transfer',
    `Name: ${me.full_name || me.email || ''}`,
    pkg ? `Package: ${pkg}${sessions ? ' (' + sessions + ' sessions)' : ''}` : null,
    amount ? `Amount: ${money(amount)} EGP` : null,
    code ? `Reference: ${code}` : null,
    comment ? `Comment: ${comment}` : null,
    'Screenshot attached below.',
  ].filter(Boolean);
  const url = `https://wa.me/${raw}?text=${encodeURIComponent(lines.join('\n'))}`;
  window.open(url, '_blank', 'noopener');
}

/* ---------------------------------------------------------------- progress */
function scorecard(skills) {
  const items = scoredItems(skills);
  if (!items.length) return '';
  return EVAL_GROUPS.map((g) => {
    const rows = items.filter((i) => i.group === g.id);
    if (!rows.length) return '';
    return `<div class="evalgrp"><div class="evalgrp-h">${esc(g.label)}</div>${rows.map((i) => `
      <div class="scoreline"><span class="nm">${esc(i.l)}</span>
        <span class="dots">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= i.score ? 'on' : ''}"></i>`).join('')}</span>
      </div>`).join('')}</div>`;
  }).join('');
}

export async function progress() {
  const [{ data: evs }, { data: coaches }] = await Promise.all([
    sb.from('evaluations').select('*').eq('player_id', uid()).order('created_at', { ascending: false }),
    sb.from('public_coaches').select('id,full_name'),
  ]);
  const cmap = Object.fromEntries((coaches || []).map((c) => [c.id, c.full_name]));
  const list = evs || [];
  const latest = list[0];
  const node = document.createElement('div');
  if (!latest) {
    node.innerHTML = `<div class="empty"><b>No evaluations yet</b>After your first session your coach writes up what happened and what to work on next.</div>`;
    return { title: 'My progress', sub: 'Coach evaluations', node };
  }
  node.innerHTML = `
    <div class="card">
      <div class="between" style="align-items:flex-start;flex-wrap:wrap;gap:14px">
        <div>
          <span class="kicker">Latest evaluation · ${fmtDay(latest.created_at)}</span>
          <div class="row" style="gap:10px;margin-top:10px">
            <div class="disp" style="font-size:56px;line-height:.9">${latest.overall}<span style="font-size:22px;color:var(--dim)">/10</span></div>
            <div class="col" style="gap:4px">
              <span class="badge b">${esc(cmap[latest.coach_id] || 'Coach')}</span>
              ${latest.session_id ? `<span class="tiny muted">Session ${esc(String(latest.session_id).slice(0, 8))}</span>` : ''}
            </div>
          </div>
        </div>
      </div>
      ${scorecard(latest.skills)}
      ${latest.summary ? `<div style="margin-top:16px"><div class="tiny muted" style="text-transform:uppercase;letter-spacing:.14em;margin-bottom:6px">What happened</div><p style="margin:0;line-height:1.65;font-size:14.5px;color:var(--txt)">${esc(latest.summary)}</p></div>` : ''}
      ${latest.focus_next ? `<div style="margin-top:16px;padding:14px 16px;border-radius:14px;background:rgba(88,168,200,.07);border:1px solid rgba(88,168,200,.22)"><div class="tiny" style="text-transform:uppercase;letter-spacing:.14em;color:var(--accent);margin-bottom:6px">Focus next</div><p style="margin:0;line-height:1.6;font-size:14.5px">${esc(latest.focus_next)}</p></div>` : ''}
      ${latest.strengths ? `<div style="margin-top:12px"><div class="tiny muted" style="text-transform:uppercase;letter-spacing:.14em;margin-bottom:6px">Strengths</div><p style="margin:0;line-height:1.6;font-size:14px;color:var(--dim)">${esc(latest.strengths)}</p></div>` : ''}
      ${latest.weaknesses ? `<div style="margin-top:12px"><div class="tiny muted" style="text-transform:uppercase;letter-spacing:.14em;margin-bottom:6px">Weaknesses</div><p style="margin:0;line-height:1.6;font-size:14px;color:var(--dim)">${esc(latest.weaknesses)}</p></div>` : ''}
      ${latest.improvements ? `<div style="margin-top:12px"><div class="tiny muted" style="text-transform:uppercase;letter-spacing:.14em;margin-bottom:6px">Areas to improve</div><p style="margin:0;line-height:1.6;font-size:14px;color:var(--dim)">${esc(latest.improvements)}</p></div>` : ''}
    </div>
    ${list.length > 1 ? `<h3 style="margin:24px 0 12px;font-size:15px">Previous evaluations</h3><div class="list">${list.slice(1).map((e) => `
      <div class="item"><div class="date"><b>${e.overall}</b><span>/10</span></div>
      <div class="body"><b>${fmtDay(e.created_at)} · ${esc(cmap[e.coach_id] || 'Coach')}</b><span>${esc((e.summary || '').slice(0, 110))}</span></div></div>`).join('')}</div>` : ''}`;
  return { title: 'My progress', sub: 'Evaluations from your coaches', node };
}

/* ---------------------------------------------------------------- notifications */
export async function notifications() {
  const { data } = await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(100);
  const list = data || [];
  const rsvpIds = list.filter((n) => String(n.type || '').includes('rsvp_') && n.related_id).map((n) => n.related_id);
  let phones = {};
  if (rsvpIds.length) {
    const { data: bks } = await sb.from('bookings').select('id,player_id').in('id', rsvpIds);
    const pids = [...new Set((bks || []).map((b) => b.player_id))];
    const { data: profs } = pids.length ? await sb.from('profiles').select('id,phone').in('id', pids) : { data: [] };
    const ph = Object.fromEntries((profs || []).map((p) => [p.id, p.phone]));
    phones = Object.fromEntries((bks || []).map((b) => [b.id, ph[b.player_id] || '']));
  }
  const callHTML = (n) => {
    if (!String(n.type || '').includes('rsvp_no')) return '';
    const raw = phones[n.related_id];
    const tel = raw ? String(raw).replace(/[^\d+]/g, '') : '';
    return tel
      ? `<a class="btn xs lime" href="tel:${esc(tel)}" onclick="event.stopPropagation()" style="align-self:center;flex:none;white-space:nowrap;height:auto">Call ${esc(raw)}</a>`
      : '<span class="tiny muted">No phone on file</span>';
  };
  const node = document.createElement('div');
  node.innerHTML = `
    <div class="between" style="margin-bottom:14px;flex-wrap:wrap;gap:10px">
      <span class="small muted">${list.filter((n) => !n.read).length} unread</span>
      <div class="row" style="gap:8px"><button class="btn sm ghost" id="allread">Mark all read</button></div>
    </div>
    <div class="list">${list.length ? list.map((n) => `
      <div class="note ${n.read ? '' : 'unread'}${n.type?.includes('rsvp_no') ? ' hot' : ''}" data-id="${n.id}">
        <span class="ico">${icon(n.type?.includes('rsvp_no') ? 'phone' : n.type?.includes('rsvp_yes') ? 'check' : n.type?.includes('payment') ? 'money' : n.type?.includes('booking') ? 'calendar' : n.type?.includes('reminder') ? 'clock' : 'bell', 17)}</span>
        <div class="grow"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><time>${rel(n.created_at)}</time></div>${callHTML(n)}
        <button class="iconbtn" data-del="${n.id}" style="width:30px;height:30px">${icon('trash', 15)}</button>
      </div>`).join('') : `<div class="empty"><b>No notifications</b>Bookings, payments and reminders land here.</div>`}</div>`;
  node.querySelector('#allread').onclick = async () => { await rpc('mark_all_read'); toast('All marked read'); rerender(); };
  node.querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = async (e) => { e.stopPropagation(); await sb.from('notifications').delete().eq('id', b.dataset.del); b.closest('.note').remove(); rerender(); };
  });
  node.querySelectorAll('[data-id]').forEach((c) => {
    c.onclick = async () => {
      const n = list.find((x) => x.id === c.dataset.id);
      if (n && !n.read) { await sb.from('notifications').update({ read: true }).eq('id', n.id); c.classList.remove('unread'); rerender(); }
      if (n?.deep_link) location.hash = n.deep_link.replace(/^#/, '');
    };
  });
  return { title: 'Notifications', sub: 'Everything that happened', node, back: true };
}

/* ---------------------------------------------------------------- profile */
export async function profile() {
  const me = state.me;
  const ios = isIOS() && !standalone();
  const { data: frz } = await sb.from('freeze_requests')
    .select('id,kind,status,reason,requested_at,decided_at,note')
    .eq('player_id', me.id).order('requested_at', { ascending: false }).limit(3);
  const openFrz = (frz || []).find((f) => f.status === 'requested');
  const lastFrz = (frz || [])[0];
  const node = document.createElement('div');
  node.innerHTML = `
    <div class="grid2">
      <div class="card">
        <h3 style="margin:0 0 14px">Your details</h3>
        <label class="field"><span>Full name</span><input class="inp" id="nm" value="${esc(me.full_name || '')}"></label>
        <label class="field"><span>Phone</span><input class="inp" id="ph" value="${esc(me.phone || '')}" inputmode="tel"></label>
        <label class="field"><span>Email</span><input class="inp" value="${esc(me.email || '')}" disabled></label>
        <label class="field"><span>Level</span><input class="inp" id="lv" value="${esc(me.level || '')}" placeholder="e.g. Beginner, Intermediate"></label>
        <button class="btn lime" id="save">Save changes</button>
      </div>
      <div class="col" style="gap:16px">
        <div class="card">
          <div class="between" style="align-items:flex-start"><div><h3 style="margin:0 0 4px">Notifications</h3><p class="hint">Booking updates, session reminders and payment confirmations, even when the app is closed.</p></div>
          <span class="badge ${pushState.permission === 'granted' ? 'g' : 'n'}">${pushState.permission === 'granted' ? 'On' : 'Off'}</span></div>
          ${ios ? `<ol class="steps" style="margin:16px 0 0;padding:0;font-size:13.5px">
            <li>Tap the share button in Safari.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Open Vamos from your Home Screen, then tap Enable notifications.</li></ol>` : ''}
          <div class="row" style="gap:8px;margin-top:16px;flex-wrap:wrap">
            ${pushState.permission === 'granted'
              ? `<button class="btn ghost sm" id="disable">Turn off on this device</button><button class="btn sm ghost" id="test">Send test</button>`
              : `<button class="btn lime sm" id="enable">${icon('bell', 15)} Enable notifications</button>`}
          </div>
        </div>
        <div class="card">
          <h3 style="margin:0 0 4px">What you get notified about</h3>
          <p class="hint">Switch off anything you don't want. Session reminders and payment confirmations are the important ones.</p>
          <div class="list" style="margin-top:12px">${[
            ['bookings', 'Booking updates', 'When the academy confirms, cancels or moves a session'],
            ['reminders', 'Session reminders', 'Every evening before your session until you answer, plus an hour before it starts'],
            ['slots', 'Open slots', 'When a coach has a free spot at your level'],
            ['packages', 'Package alerts', 'Running low on sessions'],
            ['payments', 'Payment reminders', 'Deadlines and outstanding balance'],
            ['announcements', 'Academy news', 'Announcements from the academy'],
          ].map(([k, t, d]) => `<div class="item" style="align-items:center">
            <div class="body"><b>${t}</b><span style="display:block">${d}</span></div>
            <label class="switch"><input type="checkbox" data-pref="${k}" ${((me.notify_prefs || {})[k] === false) ? '' : 'checked'}><span></span></label>
          </div>`).join('')}</div>
        </div>
        ${openFrz ? `<div class="card" style="border-color:rgba(94,170,202,.4)">
          <div class="between" style="align-items:flex-start;gap:12px"><div><h3 style="margin:0 0 4px">Freeze request sent</h3>
          <p class="hint">The academy is reviewing it${openFrz.reason ? ': "' + esc(openFrz.reason) + '"' : ''}. Your sessions and your balance stay in your account.</p></div><span class="badge b">Waiting</span></div></div>`
        : `<div class="card">
          <h3 style="margin:0 0 4px">Going away for a while?</h3>
          <p class="hint">Ask the academy to freeze your account. If they approve, you come off the schedule and your remaining sessions and balance stay exactly as they are, waiting for you when you are back. If you would rather have the money back, ask them for a refund.</p>
          ${lastFrz && lastFrz.status === 'declined' ? `<p class="tiny" style="margin:10px 0 0;color:#ffb3b3">Your last request was declined${lastFrz.note ? ': ' + esc(lastFrz.note) : ''}.</p>` : ''}
          <button class="btn ghost sm" id="frz" style="margin-top:12px">${icon('snow', 15)} Request a freeze</button>
        </div>`}
        ${passkeyCardHTML()}
        <div class="card">
          <h3 style="margin:0 0 4px">Account</h3>
          <p class="hint">Signed in as ${esc(me.email || '')} · ${esc(me.role)}</p>
          <button class="btn ghost sm" id="out" style="margin-top:12px">${icon('logout', 15)} Sign out</button>
        </div>
      </div>
    </div>`;

  node.querySelectorAll('[data-pref]').forEach((el) => {
    el.onchange = async () => {
      const prefs = { ...(me.notify_prefs || {}) };
      prefs[el.dataset.pref] = el.checked;
      const { error } = await sb.from('profiles').update({ notify_prefs: prefs }).eq('id', me.id);
      if (error) { toast(error.message); el.checked = !el.checked; return; }
      me.notify_prefs = prefs;
      toast(el.checked ? 'On' : 'Off');
    };
  });
  node.querySelector('#save').onclick = async () => {
    const { error } = await sb.from('profiles').update({
      full_name: node.querySelector('#nm').value.trim(),
      phone: node.querySelector('#ph').value.trim(),
      level: node.querySelector('#lv').value.trim(),
    }).eq('id', me.id);
    if (error) return toast(error.message, 'bad');
    state.me.full_name = node.querySelector('#nm').value.trim();
    toast('Saved', 'good');
  };
  const en = node.querySelector('#enable');
  if (en) en.onclick = async () => { en.disabled = true; try { await enablePush(); rerender(); } catch (e) { toast(e.message, 'bad'); en.disabled = false; } };
  const dis = node.querySelector('#disable');
  if (dis) dis.onclick = async () => { await disablePush(); rerender(); };
  const tst = node.querySelector('#test');
  if (tst) tst.onclick = () => toast('Notifications are working. This is what a Vamos alert looks like.', 'good');
  const frzBtn = node.querySelector('#frz');
  if (frzBtn) frzBtn.onclick = () => openModal({
    title: 'Request a freeze', hint: 'Tell the academy why. They review it, and nothing is lost from your account either way.',
    body: `<label class="field"><span>Why? (optional)</span><textarea class="inp" id="why" rows="3" placeholder="Travelling until the 20th"></textarea></label>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Send request', cls: 'lime', onClick: async (n) => {
      const { error } = await sb.rpc('request_freeze', { p_reason: n.querySelector('#why').value.trim() });
      if (error) { toast(error.message, 'bad'); return false; }
      toast('Request sent. The academy will review it.', 'good'); rerender();
    } }],
  });
  node.querySelector('#out').onclick = async () => { await (await import('./db.js?v=1796768836')).signOut(); go('#/'); };
  wirePasskeyCard(node);
  return { title: 'Profile', sub: 'Details, notifications, account', node };
}
