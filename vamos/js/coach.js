import { sb, state } from './db.js?v=1796307799';
import { esc, icon, toast, openModal, confirmBox, fmtDayLong, fmtTime, fmtDay, money, rel, dayKey, todayStr, cairoISO, hhmm, hhmm12, dow, dnum, dmon, initials } from './ui.js?v=1796307799';
import { can } from './perms.js?v=1796307799';
import { notifyCardHTML, wireNotifyCard } from './notifycard.js?v=1796307799';

const uid = () => state.session.user.id;
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SKILLS = [
  ['technical', 'Technical'], ['tactical', 'Tactical awareness'], ['positioning', 'Positioning'],
  ['defense', 'Defense'], ['attack', 'Attack'], ['bandeja', 'Bandeja'], ['vibora', 'Vibora'],
  ['volley', 'Volley'], ['smash', 'Smash'], ['movement', 'Movement and footwork'],
];
const ATT = { present: ['g', 'Attended'], late: ['y', 'Late'], no_show: ['r', 'No-show'], excused: ['n', 'Excused'] };

export async function coachHome() {
  const start = cairoISO(todayStr(), '00:00');
  const [ses, profs, plans, shifts, att, hrs, earnQ, rateQ] = await Promise.all([
    sb.from('v_sessions').select('*').gte('starts_at', start).eq('coach_id', uid()).order('starts_at').limit(60),
    sb.from('profiles').select('id,full_name,email,phone,level'),
    sb.from('training_plans').select('*').eq('coach_id', uid()).eq('active', true),
    sb.from('coach_shifts').select('*').eq('coach_id', uid()).eq('active', true),
    sb.from('session_attendance').select('*').eq('marked_by', uid()).gte('marked_at', start),
    sb.from('v_coach_hours').select('*').eq('coach_id', uid()).maybeSingle(),
    sb.rpc('my_coach_earnings'),
    sb.from('profiles').select('coach_rate_egp').eq('id', uid()).maybeSingle(),
  ]);
  const mine = ses.data || [];
  const people = Object.fromEntries((profs.data || []).map((p) => [p.id, p]));
  const ids = mine.map((s) => s.id);
  const bks = ids.length ? await sb.from('bookings').select('session_id,player_id,status').in('session_id', ids).in('status', ['requested', 'confirmed', 'attended']) : { data: [] };
  const namesBySes = {};
  (bks.data || []).forEach((b) => { (namesBySes[b.session_id] = namesBySes[b.session_id] || []).push(people[b.player_id]?.full_name || 'Player'); });
  const today = mine.filter((s) => dayKey(s.starts_at) === todayStr());
  const upcoming = mine.filter((s) => dayKey(s.starts_at) > todayStr());
  const sh = (shifts.data || []).sort((a, b) => a.weekday - b.weekday);
  const earn = earnQ.data || [];
  const thisM = todayStr().slice(0, 7);
  const eMonth = earn.find((r) => String(r.month).slice(0, 7) === thisM) || { sessions: 0, hours: 0, amount: 0 };
  const eAll = earn.reduce((a, r) => ({ sessions: a.sessions + Number(r.sessions || 0), hours: a.hours + Number(r.hours || 0), amount: a.amount + Number(r.amount || 0) }), { sessions: 0, hours: 0, amount: 0 });
  const eRate = Math.round(Number(earn.length ? earn[0].rate : ((rateQ.data || {}).coach_rate_egp || 250)));

  const card = (s) => `<div class="item">
    <div class="date"><b>${dnum(s.starts_at)}</b><span>${dmon(s.starts_at)}</span></div>
    <div class="body"><b>${esc(s.title)}</b><span style="display:block">${esc((namesBySes[s.id] || []).join(', ') || 'No players booked')}</span><span class="tiny muted" style="display:block">${dow(s.starts_at)} ${hhmm12(s.starts_at)} · ${esc(s.court_name || 'No court')} · ${s.booked}/${s.capacity} booked${s.plan_title ? ' · ' + esc(s.plan_title) : ''}</span></div>
    <a class="btn xs lime" href="#/staff/session/${s.id}">Open</a></div>`;

  const node = document.createElement('div');
  node.innerHTML = `
    ${notifyCardHTML()}
    <div class="grid4" style="margin-bottom:16px">
      <div class="stat"><div class="lb">Today</div><div class="v">${today.length}<small>sessions</small></div></div>
      <div class="stat"><div class="lb">Marked by you today</div><div class="v">${(att.data || []).length}</div></div>
      <div class="stat"><div class="lb">This month</div><div class="v">${(hrs.data || {}).sessions_month || 0}<small>sessions</small></div></div>
      <div class="stat"><div class="lb">Hours this month</div><div class="v">${(hrs.data || {}).hours_month || 0}<small>h</small></div></div>
    </div>
    <div class="tiny muted" style="margin:-8px 0 14px">All time: ${(hrs.data || {}).sessions_total || 0} sessions · ${(hrs.data || {}).hours_total || 0}h</div>
    <div class="card" style="margin-bottom:16px">
      <div class="between" style="margin-bottom:12px;flex-wrap:wrap;gap:8px"><h3 style="margin:0">My earnings</h3>
        <span class="tiny muted">${eRate} EGP per session · set by the academy</span></div>
      <div class="grid2" style="gap:12px">
        <div class="stat"><div class="lb">This month</div><div class="v">${money(eMonth.amount)}<small>EGP</small></div><div class="tiny muted" style="margin-top:6px">${Number(eMonth.sessions)} sessions · ${Number(eMonth.hours)}h</div></div>
        <div class="stat"><div class="lb">All time</div><div class="v">${money(eAll.amount)}<small>EGP</small></div><div class="tiny muted" style="margin-top:6px">${eAll.sessions} sessions · ${Number(eAll.hours).toFixed(1)}h</div></div>
      </div>
      <p class="tiny muted" style="margin:12px 0 0">Sessions you coached × your rate per session. The academy payroll uses these same figures.</p>
    </div>
    <div class="card"><div class="between" style="margin-bottom:10px"><h3 style="margin:0">Today</h3><a class="tiny" style="color:var(--lime)" href="#/staff/sessions">Full schedule</a></div>
      <div class="list">${today.length ? today.map(card).join('') : `<div class="empty"><b>No sessions today</b>Check the schedule for the week.</div>`}</div></div>
    <div class="card" style="margin-top:14px"><h3 style="margin:0 0 10px">Next up</h3>
      <div class="list">${upcoming.slice(0, 8).map(card).join('') || '<p class="tiny muted" style="margin:0">Nothing scheduled yet.</p>'}</div></div>
    <div class="grid2" style="margin-top:14px;align-items:start">
      <div class="card"><h3 style="margin:0 0 10px">My plans</h3>
        ${(plans.data || []).length ? `<div class="list">${(plans.data || []).map((p) => `<div class="item"><div class="body"><b>${esc(p.title)}</b><span>${esc([p.level, (p.drills || []).length + ' drills'].filter(Boolean).join(' · '))}</span></div></div>`).join('')}</div>`
          : `<p class="tiny muted" style="margin:0">No plans assigned. The admin builds them and assigns them to you.</p>`}</div>
      <div class="card"><h3 style="margin:0 0 10px">My hours</h3>
        ${sh.length ? `<div class="list">${sh.map((s) => `<div class="item"><div class="body"><b>${WEEK[s.weekday]}</b><span>${s.starts.slice(0, 5)} - ${s.ends.slice(0, 5)}</span></div></div>`).join('')}</div>`
          : `<p class="tiny muted" style="margin:0">No hours set yet.</p>`}</div>
    </div>`;
  wireNotifyCard(node);
  return { title: 'My day', sub: `Coach · ${fmtDayLong(new Date().toISOString())}`, node };
}

export async function sessionDetail({ id }) {
  const [ses, bk, att, plan, profs] = await Promise.all([
    sb.from('v_sessions').select('*').eq('id', id).maybeSingle(),
    sb.from('bookings').select('*').eq('session_id', id).order('created_at'),
    sb.from('session_attendance').select('*').eq('session_id', id),
    sb.from('training_plans').select('*'),
    sb.from('profiles').select('id,full_name,email,phone,level'),
  ]);
  const s = ses.data;
  if (!s) return { title: 'Session', sub: '', node: Object.assign(document.createElement('div'), { innerHTML: '<div class="empty"><b>Session not found</b></div>' }) };
  const people = Object.fromEntries((profs.data || []).map((p) => [p.id, p]));
  const marked = Object.fromEntries((att.data || []).map((a) => [a.player_id, a]));
  const rows = (bk.data || []).filter((b) => b.status !== 'cancelled' && b.status !== 'rejected');
  const planRow = (plan.data || []).find((p) => p.id === s.plan_id);
  const canMark = can('attendance.mark');

  const node = document.createElement('div');
  const draw = () => {
    node.innerHTML = `
      <div class="card"><div class="between" style="align-items:flex-start"><div>
        <div class="kicker">${esc(dow(s.starts_at))} ${esc(fmtDay(s.starts_at))} · ${esc(fmtTime(s.starts_at))}</div>
        <h3 style="margin:6px 0 4px">${esc(s.title)}</h3>
        <div class="tiny muted">${esc(s.court_name || 'No court')} · ${s.booked}/${s.capacity} booked · ${esc(s.level || 'All levels')}</div>
      </div><span class="badge ${s.status === 'scheduled' ? 'g' : 'n'}">${esc(s.status)}</span></div>
      ${s.notes ? `<p class="hint" style="margin-top:10px">${esc(s.notes)}</p>` : ''}
      ${planRow ? `<div style="margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:14px">
        <div class="tiny muted">Plan</div><b>${esc(planRow.title)}</b>
        <div class="list" style="margin-top:8px">${(planRow.drills || []).map((d) => `<div class="item" style="padding:5px 0"><div class="body"><b>${esc(d.name || '')}</b><span>${esc([d.sets, d.notes].filter(Boolean).join(' · '))}</span></div></div>`).join('')}</div></div>` : ''}
      </div>
      <div class="card" style="margin-top:14px"><div class="between" style="margin-bottom:10px"><h3 style="margin:0">Players (${rows.length})</h3>
        ${canMark && rows.length ? `<button class="btn xs ghost" id="allpresent">Mark all attended</button>` : ''}</div>
        ${rows.length ? `<div class="list">${rows.map((b) => {
          const a = marked[b.player_id];
          const [cls, lbl] = a ? (ATT[a.status] || ['n', a.status]) : ['n', 'Not marked'];
          const p = people[b.player_id] || {};
          return `<div class="item" style="align-items:flex-start;flex-wrap:wrap">
            <div class="body"><b>${esc(p.full_name || p.email || 'Player')}</b><span>${esc(p.phone || '')}${p.level ? ' · ' + esc(p.level) : ''}</span></div>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              <span class="badge ${cls}">${lbl}</span>
              ${canMark ? `<button class="btn xs ghost" data-mark="present" data-p="${b.player_id}">Attended</button>
              <button class="btn xs ghost" data-mark="no_show" data-p="${b.player_id}">No-show</button>` : ''}
              <a class="btn xs ghost" href="#/staff/player/${b.player_id}">Record</a>
            </div></div>`;
        }).join('')}</div>` : `<div class="empty"><b>Nobody booked</b>Players book from their app.</div>`}
      </div>`;
    node.querySelectorAll('[data-mark]').forEach((btn) => {
      btn.onclick = async () => {
        const status = btn.dataset.mark;
        const { error } = await sb.from('session_attendance').upsert({
          session_id: id, player_id: btn.dataset.p, status, marked_by: uid(),
        }, { onConflict: 'session_id,player_id' });
        if (error) return toast(error.message, 'bad');
        if (status === 'no_show') toast('Recorded as no-show. Nothing is deducted until the academy applies it.', 'good');
        else toast('Attendance saved', 'good');
        const again = await sb.from('session_attendance').select('*').eq('session_id', id);
        (again.data || []).forEach((a) => { marked[a.player_id] = a; });
        draw();
      };
    });
    const all = node.querySelector('#allpresent');
    if (all) all.onclick = async () => {
      const payload = rows.map((b) => ({ session_id: id, player_id: b.player_id, status: 'present', marked_by: uid() }));
      const { error } = await sb.from('session_attendance').upsert(payload, { onConflict: 'session_id,player_id' });
      if (error) return toast(error.message, 'bad');
      toast('Everyone marked attended', 'good');
      const again = await sb.from('session_attendance').select('*').eq('session_id', id);
      (again.data || []).forEach((a) => { marked[a.player_id] = a; });
      draw();
    };
  };
  draw();
  return { title: s.title, sub: `${fmtDay(s.starts_at)} · ${fmtTime(s.starts_at)}`, node };
}

function squareJpeg(file, size) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const g = c.getContext('2d');
      g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      let q = 0.86;
      const go = () => c.toBlob((b) => {
        if (b && b.size > 45 * 1024 && q > 0.5) { q -= 0.12; go(); } else res(b);
      }, 'image/jpeg', q);
      go();
    };
    img.onerror = rej;
    img.src = url;
  });
}

export async function profilePage() {
  const me = await sb.from('profiles').select('*').eq('id', uid()).single();
  const p = me.data || {};
  const node = document.createElement('div');
  node.innerHTML = `<div class="card">
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:18px">
      <div id="pv" style="width:96px;height:96px;border-radius:50%;overflow:hidden;background:linear-gradient(135deg,var(--brand),#2b6c88);display:grid;place-items:center;font-family:var(--disp);font-size:36px;color:#06121a;flex:none">${p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="" style="width:100%;height:100%;object-fit:cover">` : esc((p.full_name || '?').trim()[0] || '?')}</div>
      <div><label class="btn ghost sm" style="cursor:pointer">Change photo<input type="file" id="ph" accept="image/*" style="display:none"></label>
      <p class="tiny muted" style="margin:8px 0 0">Square photo, compressed to about 40 KB. It shows on the academy site.</p></div>
    </div>
    <label class="field"><span>Full name</span><input class="inp" id="fn" value="${esc(p.full_name || '')}"></label>
    <label class="field"><span>Specialization</span><input class="inp" id="sp" value="${esc(p.specialization || '')}" placeholder="Beginners, juniors, competitive players"></label>
    <label class="field"><span>Experience</span><textarea class="inp" id="ex" rows="2" placeholder="Years coaching, where you played">${esc(p.experience || '')}</textarea></label>
    <label class="field"><span>Qualifications</span><textarea class="inp" id="ql" rows="2" placeholder="Certifications and courses">${esc(p.qualifications || '')}</textarea></label>
    <label class="field"><span>Bio</span><textarea class="inp" id="bi" rows="3" placeholder="A few lines shown on the academy site">${esc(p.bio || '')}</textarea></label>
    <button class="btn lime" id="sv">Save profile</button>
  </div>`;
  let photoUrl = p.avatar_url || null;
  node.querySelector('#ph').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const blob = await squareJpeg(f, 400);
    if (!blob) { toast('Could not read that image'); return; }
    const path = `${uid()}/photo-${Date.now()}.jpg`;
    const up = await sb.storage.from('coach-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
    if (up.error) { toast(up.error.message); return; }
    const { data } = sb.storage.from('coach-photos').getPublicUrl(path);
    photoUrl = data.publicUrl;
    node.querySelector('#pv').innerHTML = `<img src="${esc(photoUrl)}" alt="" style="width:100%;height:100%;object-fit:cover">`;
    toast(`Photo ready (${Math.round(blob.size / 1024)} KB). Tap Save profile.`);
  };
  node.querySelector('#sv').onclick = async () => {
    const v = (id) => node.querySelector('#' + id).value;
    const { error } = await sb.rpc('update_my_profile', {
      p_full_name: v('fn'), p_bio: v('bi'), p_experience: v('ex'),
      p_qualifications: v('ql'), p_specialization: v('sp'), p_avatar_url: photoUrl,
    });
    if (error) { toast(error.message); return; }
    toast('Profile saved');
  };
  return { title: 'My profile', sub: 'Your photo and details on the academy site', node };
}
