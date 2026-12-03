import { sb, state } from './db.js?v=1796308065';
import { esc, icon, toast, openModal, confirmBox, fmtDayLong, fmtTime, fmtDay, money, rel, dayKey, todayStr, cairoISO, hhmm12, dow, dnum, dmon, copyText, initials } from './ui.js?v=1796308065';
import { can, canAny, roleOf } from './perms.js?v=1796308065';

const uid = () => state.session.user.id;
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));
export const ROLE_LABEL = { admin: 'Admin', operations: 'Operations', coach: 'Coach', player: 'Player' };
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function pw() {
  const a = 'abcdefghjkmnpqrstuvwxyz', b = 'ABCDEFGHJKLMNPQRSTUVWXYZ', n = '23456789';
  const pick = (s, k) => Array.from(crypto.getRandomValues(new Uint32Array(k))).map((v) => s[v % s.length]).join('');
  return `Vamos-${pick(n, 4)}-${pick(a, 3)}${pick(b, 2)}`;
}

async function catalog() {
  const [p, rp] = await Promise.all([
    sb.from('permissions').select('*').order('sort'),
    sb.from('role_permissions').select('*'),
  ]);
  return { perms: p.data || [], rolePerms: rp.data || [] };
}

/* ============================================================ team */
export async function teamPage() {
  const [profs, load, up] = await Promise.all([
    sb.from('profiles').select('id,full_name,email,phone,role,status,title,must_change_password,created_at,permissions,coach_rate_egp').in('role', ['admin', 'operations', 'coach']).order('role'),
    sb.from('v_coach_load').select('*'),
    sb.from('user_permissions').select('*'),
  ]);
  const hrs = await sb.from('v_coach_hours').select('*');
  const hMap = Object.fromEntries((hrs.data || []).map((r) => [r.coach_id, r]));
  const rows = profs.data || [];
  const loadMap = Object.fromEntries((load.data || []).map((r) => [r.coach_id, r]));
  const overrides = up.data || [];
  const node = document.createElement('div');
  node.innerHTML = `
    <div class="between" style="margin-bottom:14px;flex-wrap:wrap;gap:10px">
      <p class="muted" style="margin:0;max-width:520px">Everyone who works at the academy. Each person gets the permissions of their role, and you can change what one person can do without touching the rest.</p>
      <button class="btn lime sm" id="add">${icon('plus', 15)} New staff account</button>
    </div>
    <div class="list" id="list">${rows.map((p) => {
      const l = loadMap[p.id] || {};
      const h = hMap[p.id] || {};
      const ov = overrides.filter((o) => o.p_user_id === p.id).length;
      return `<div class="item" style="align-items:flex-start">
        <span class="av" style="width:38px;height:38px;overflow:hidden">${p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="" style="width:100%;height:100%;object-fit:cover">` : esc(initials(p.full_name || p.email))}</span>
        <div class="body"><b${p.role === 'coach' ? ` data-coach="${p.id}" style="cursor:pointer" title="Open coach profile"` : ''}>${esc(p.full_name || p.email)}</b>
          <span>${esc(ROLE_LABEL[p.role] || p.role)}${p.title ? ' · ' + esc(p.title) : ''}${p.status !== 'active' ? ' · ' + esc(p.status) : ''}</span>
          <span class="tiny muted">${esc(p.email || '')}${p.phone ? ' · ' + esc(p.phone) : ''}${p.role === 'coach' ? ` · ${l.week_sessions || 0} sessions this week · ${Math.round(p.coach_rate_egp || 250)} EGP per session` : ''}${ov ? ` · ${ov} custom permission${ov > 1 ? 's' : ''}` : ''}</span>
          ${p.role === 'coach' ? `<span class="tiny muted" style="display:block">${h.sessions_month || 0} sessions · ${h.hours_month || 0}h this month · ${h.sessions_total || 0} sessions · ${h.hours_total || 0}h all time</span>` : ''}
        </div>
        <div class="acts" style="flex-wrap:wrap">
          ${p.role === 'coach' && can('staff.manage') ? `<button class="btn xs lime" data-rate="${p.id}" title="Edit this coach's rate per session">${icon('edit', 13)} ${Math.round(p.coach_rate_egp || 250)} EGP per session</button>` : ''}
          <button class="btn xs ghost" data-perm="${p.id}">Permissions</button>
          <button class="btn xs ghost" data-pass="${p.id}">Password</button>
          ${p.id === uid() ? '' : `<button class="btn xs ${p.status === 'active' ? 'danger' : 'ghost'}" data-stat="${p.id}">${p.status === 'active' ? 'Suspend' : 'Activate'}</button>`}
        </div></div>`;
    }).join('') || `<div class="empty"><b>No staff yet</b>Create the first account.</div>`}</div>`;

  const byId = (id) => rows.find((r) => r.id === id);
  node.querySelector('#add').onclick = () => newStaff(() => refresh());
  node.querySelectorAll('[data-perm]').forEach((b) => { b.onclick = () => permModal(byId(b.dataset.perm), () => refresh()); });
  node.querySelectorAll('[data-rate]').forEach((b) => {
    b.onclick = () => rateModal(byId(b.dataset.rate), refresh);
  });
  node.querySelectorAll('[data-coach]').forEach((b) => {
    b.onclick = () => coachProfile(byId(b.dataset.coach), loadMap, hMap, refresh);
  });
  node.querySelectorAll('[data-pass]').forEach((b) => { b.onclick = () => resetPass(byId(b.dataset.pass)); });
  node.querySelectorAll('[data-stat]').forEach((b) => {
    b.onclick = async () => {
      const p = byId(b.dataset.stat);
      const next = p.status === 'active' ? 'suspended' : 'active';
      if (next === 'suspended' && !(await confirmBox('Suspend this account?', `${p.full_name || p.email} will not be able to sign in until you activate it again.`, 'Suspend', 'danger'))) return;
      const { error } = await sb.from('profiles').update({ status: next }).eq('id', p.id);
      if (error) return toast(error.message, 'bad');
      toast(next === 'active' ? 'Account active' : 'Account suspended', 'good');
      refresh();
    };
  });
  return { title: 'Team', sub: 'Accounts, roles and permissions', node };
}

function rateModal(coach, done) {
  if (!coach) return;
  openModal({ title: `Rate for ${coach.full_name || 'this coach'}`, hint: 'What this coach is paid for each session he coaches. Payroll multiplies this rate by the sessions he coached, so a change here shows in payroll straight away.',
    body: `<label class="field"><span>Rate per session (EGP)</span><input class="inp" id="rt" type="number" min="0" step="10" value="${Math.round(coach.coach_rate_egp || 250)}"></label>
      <p class="tiny muted" style="margin:6px 0 0">Only an admin can change a rate.</p>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Save rate', cls: 'lime', onClick: async (n) => {
      const v = Number(n.querySelector('#rt').value);
      if (!(v >= 0)) { toast('Enter a rate', 'bad'); return false; }
      const { error } = await sb.from('profiles').update({ coach_rate_egp: v }).eq('id', coach.id);
      if (error) { toast(error.message, 'bad'); return false; }
      toast(`Rate set to ${v} EGP per session`, 'good'); done && done();
    } }] });
}

function coachProfile(p, loadMap, hMap, done) {
  if (!p) return;
  const l = loadMap[p.id] || {}, h = hMap[p.id] || {};
  const rate = Math.round(p.coach_rate_egp || 250);
  openModal({ title: p.full_name || p.email, hint: `Coach · ${esc(p.email || '')}${p.phone ? ' · ' + esc(p.phone) : ''}`,
    body: `<div class="grid2" style="gap:12px">
        <div class="card" style="padding:14px"><span class="tiny muted">Rate per session</span><b style="display:block;font-size:22px;margin-top:4px">${rate} EGP</b></div>
        <div class="card" style="padding:14px"><span class="tiny muted">This week</span><b style="display:block;font-size:22px;margin-top:4px">${l.week_sessions || 0} sessions</b></div>
        <div class="card" style="padding:14px"><span class="tiny muted">This month</span><b style="display:block;font-size:22px;margin-top:4px">${h.sessions_month || 0} sessions · ${h.hours_month || 0}h</b></div>
        <div class="card" style="padding:14px"><span class="tiny muted">All time</span><b style="display:block;font-size:22px;margin-top:4px">${h.sessions_total || 0} sessions · ${h.hours_total || 0}h</b></div>
      </div>
      <p class="tiny muted" style="margin:12px 0 0">Payroll pays this rate for every session he coached. Editing it takes effect in payroll immediately.</p>`,
    actions: [{ label: 'Close', cls: 'ghost' },
      ...(can('staff.manage') ? [{ label: 'Edit rate', cls: 'lime', onClick: () => { rateModal(p, done); return false; } }] : [])] });
}

function newStaff(done) {
  const password = pw();
  const m = openModal({
    title: 'New staff account', hint: 'They sign in with this email and password, and are asked to set their own password.',
    body: `
      <div class="grid2" style="gap:12px">
        <label class="field"><span>Full name</span><input class="inp" id="nm" placeholder="Ahmed Hassan"></label>
        <label class="field"><span>Role</span><select class="inp" id="rl">
          <option value="coach">Coach</option><option value="operations">Operations</option><option value="admin">Admin</option></select></label>
        <label class="field"><span>Email</span><input class="inp" id="em" type="email" placeholder="name@email.com"></label>
        <label class="field"><span>Phone</span><input class="inp" id="ph" placeholder="+20 1X XXX XXXX"></label>
        <label class="field"><span>Job title (optional)</span><input class="inp" id="tt" placeholder="Head coach"></label>
        <label class="field"><span>Temporary password</span>
          <div class="row" style="gap:8px"><input class="inp" id="pwv" value="${esc(password)}" style="flex:1"><button class="btn ghost sm" id="regen" type="button">New</button></div></label>
      </div>
      <p class="tiny muted" style="margin-top:6px">Copy it now. It is shown once; they change it after the first sign in.</p>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: 'Create account', cls: 'lime', onClick: async (n) => {
        const v = (id) => n.querySelector('#' + id).value.trim();
        const btn = n.querySelector('[data-acts] .lime'); btn.disabled = true;
        const { error } = await sb.rpc('admin_create_staff', {
          p_email: v('em'), p_password: n.querySelector('#pwv').value, p_full_name: v('nm'),
          p_phone: v('ph'), p_role: v('rl'), p_permissions: {}, p_title: v('tt') || null,
        });
        if (error) { toast(error.message, 'bad'); btn.disabled = false; return false; }
        toast('Account created', 'good');
        openModal({
          title: 'Account ready', hint: 'Send these to them. They can change the password after signing in.',
          body: `<div class="card" style="padding:14px"><div class="tiny muted">Email</div><b>${esc(v('em'))}</b>
            <div class="tiny muted" style="margin-top:10px">Temporary password</div><b>${esc(n.querySelector('#pwv').value)}</b></div>`,
          actions: [{ label: 'Copy', cls: 'ghost', onClick: () => { copyText(`${v('em')} / ${n.querySelector('#pwv').value}`); return false; } }, { label: 'Done', cls: 'lime' }],
        });
        done && done();
      },
    }],
  });
  m.node.querySelector('#regen').onclick = () => { m.node.querySelector('#pwv').value = pw(); };
}

function resetPass(p) {
  const password = pw();
  openModal({
    title: `New password for ${p.full_name || p.email}`, hint: 'They will be asked to change it after signing in.',
    body: `<label class="field"><span>Password</span><div class="row" style="gap:8px"><input class="inp" id="pv" value="${esc(password)}" style="flex:1"><button class="btn ghost sm" id="rg" type="button">New</button></div></label>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: 'Set password', cls: 'lime', onClick: async (n) => {
        const { error } = await sb.rpc('admin_reset_password', { p_user: p.id, p_password: n.querySelector('#pv').value });
        if (error) { toast(error.message, 'bad'); return false; }
        toast('Password updated', 'good');
        copyText(n.querySelector('#pv').value);
      },
    }],
  });
  setTimeout(() => { const b = document.querySelector('#rg'); if (b) b.onclick = () => { document.querySelector('#pv').value = pw(); }; }, 50);
}

async function permModal(p, done) {
  if (!p) return;
  const [{ perms, rolePerms }, up] = await Promise.all([catalog(), sb.from('user_permissions').select('*').eq('p_user_id', p.id)]);
  const overrides = Object.fromEntries((up.data || []).map((o) => [o.permission, o.allowed]));
  const defaults = Object.fromEntries(rolePerms.filter((r) => r.role === p.role).map((r) => [r.permission, r.allowed]));
  const groups = [...new Set(perms.map((x) => x.grp))];
  const stateOf = (k) => (k in overrides ? (overrides[k] ? 'allow' : 'block') : 'default');

  const body = `
    <p class="tiny muted" style="margin:0 0 12px">Default follows the ${esc(ROLE_LABEL[p.role])} role. Allow or block overrides it for this person only.</p>
    ${groups.map((g) => `<div style="margin-bottom:14px"><div class="kicker" style="margin-bottom:8px">${esc(g)}</div>
      ${perms.filter((x) => x.grp === g).map((x) => `
        <div class="between" style="gap:10px;padding:7px 0;border-bottom:1px solid var(--line)">
          <div style="min-width:0"><div style="font-size:13.5px">${esc(x.label)}</div><div class="tiny muted">${esc(x.hint || '')}</div></div>
          <select class="inp" data-k="${x.key}" style="width:118px;flex:none;padding:6px 8px;font-size:12px">
            <option value="default" ${stateOf(x.key) === 'default' ? 'selected' : ''}>Default (${defaults[x.key] ? 'on' : 'off'})</option>
            <option value="allow" ${stateOf(x.key) === 'allow' ? 'selected' : ''}>Always allow</option>
            <option value="block" ${stateOf(x.key) === 'block' ? 'selected' : ''}>Block</option>
          </select></div>`).join('')}</div>`).join('')}`;

  openModal({
    title: `Permissions · ${p.full_name || p.email}`, hint: `Role: ${ROLE_LABEL[p.role]}`, body, wide: true,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: 'Save permissions', cls: 'lime', onClick: async (n) => {
        const out = {};
        n.querySelectorAll('[data-k]').forEach((s) => {
          if (s.value === 'allow') out[s.dataset.k] = true;
          else if (s.value === 'block') out[s.dataset.k] = false;
        });
        const { error } = await sb.rpc('admin_set_permissions', { p_user: p.id, p_permissions: out });
        if (error) { toast(error.message, 'bad'); return false; }
        toast('Permissions saved', 'good');
        done && done();
      },
    }],
  });
}

/* ============================================================ coach schedule */
export async function schedulePage() {
  const [profs, shifts, ses, courts] = await Promise.all([
    sb.from('profiles').select('id,full_name,email,role,status').in('role', ['coach', 'admin']).eq('status', 'active').order('full_name'),
    sb.from('coach_shifts').select('*').eq('active', true),
    sb.from('v_sessions').select('*').gte('starts_at', cairoISO(todayStr(), '00:00')).order('starts_at').limit(300),
    sb.from('courts').select('*').eq('active', true).order('name'),
  ]);
  const blocks = await sb.from('coach_blocks').select('*').gte('block_date', todayStr()).order('block_date');
  const coaches = profs.data || [];
  const sessions = (ses.data || []).filter((s) => s.status !== 'cancelled');
  let who = coaches[0]?.id || null;

  const node = document.createElement('div');
  node.innerHTML = `
    <div class="row" style="gap:8px;overflow:auto;padding-bottom:6px" id="chips"></div>
    <div id="panel" style="margin-top:14px"></div>
    <div class="card" style="margin-top:16px" id="unassigned"></div>`;

  const draw = () => {
    node.querySelector('#chips').innerHTML = coaches.map((c) => `<button class="btn sm ${c.id === who ? 'lime' : 'ghost'}" data-c="${c.id}" title="${esc(c.email || '')}">${esc(c.full_name || c.email)}${c.email ? `<span style="opacity:.55;font-weight:400;margin-left:6px">${esc(c.email)}</span>` : ''}</button>`).join('');
    const mine = sessions.filter((s) => s.coach_id === who);
    const sh = (shifts.data || []).filter((s) => s.coach_id === who).sort((a, b) => a.weekday - b.weekday || a.starts.localeCompare(b.starts));
    node.querySelector('#panel').innerHTML = `
      <div class="card"><div class="between" style="margin-bottom:10px"><h3 style="margin:0">Working hours</h3>
        <button class="btn xs ghost" id="addshift">${icon('plus', 13)} Add hours</button></div>
        ${sh.length ? `<div class="list">${sh.map((s) => `<div class="item"><div class="body"><b>${WEEK[s.weekday]}</b><span>${s.starts.slice(0, 5)} - ${s.ends.slice(0, 5)}${s.note ? ' · ' + esc(s.note) : ''}</span></div>
          <button class="btn xs danger" data-delshift="${s.id}">Remove</button></div>`).join('')}</div>`
        : `<p class="tiny muted" style="margin:0">No hours set. Without hours, this coach can be booked at any time.</p>`}
      </div>
      <div class="card" style="margin-top:14px"><h3 style="margin:0 0 10px">Sessions</h3>
        ${mine.length ? `<div class="list">${mine.map((s) => `<div class="item">
          <div class="date"><b>${dnum(s.starts_at)}</b><span>${dmon(s.starts_at)}</span></div>
          <div class="body"><b>${esc(s.title)}</b><span>${dow(s.starts_at)} ${hhmm12(s.starts_at)} · ${esc(s.court_name || 'No court')} · ${s.booked}/${s.capacity}</span></div>
          <a class="btn xs ghost" href="#/staff/session/${s.id}">Open</a></div>`).join('')}</div>`
        : `<p class="tiny muted" style="margin:0">Nothing assigned yet.</p>`}</div>`;

    const un = sessions.filter((s) => !s.coach_id);
    node.querySelector('#unassigned').innerHTML = `<h3 style="margin:0 0 10px">Sessions without a coach</h3>
      ${un.length ? `<div class="list">${un.map((s) => `<div class="item"><div class="date"><b>${dnum(s.starts_at)}</b><span>${dmon(s.starts_at)}</span></div>
        <div class="body"><b>${esc(s.title)}</b><span>${dow(s.starts_at)} ${hhmm12(s.starts_at)}</span></div>
        <select class="inp" data-assign="${s.id}" style="width:150px;flex:none;padding:6px 8px;font-size:12px">
          <option value="">Assign coach…</option>${coaches.map((c) => `<option value="${c.id}">${esc(c.full_name || c.email)}${c.email ? ` — ${esc(c.email)}` : ``}</option>`).join('')}
        </select></div>`).join('')}</div>`
      : `<p class="tiny muted" style="margin:0">Nothing to assign. Every session has a coach.</p>`}`;

    node.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { who = b.dataset.c; draw(); if (typeof paintBlocks === 'function') paintBlocks(); }; });
    node.querySelectorAll('[data-delshift]').forEach((b) => {
      b.onclick = async () => {
        const { error } = await sb.from('coach_shifts').update({ active: false }).eq('id', b.dataset.delshift);
        if (error) return toast(error.message, 'bad');
        shifts.data = (shifts.data || []).filter((s) => s.id !== b.dataset.delshift); draw();
      };
    });
    node.querySelectorAll('[data-assign]').forEach((sel) => {
      sel.onchange = async () => {
        if (!sel.value) return;
        const { error } = await sb.from('sessions').update({ coach_id: sel.value }).eq('id', sel.dataset.assign);
        if (error) return toast(error.message, 'bad');
        toast('Coach assigned', 'good'); refresh();
      };
    });
    const addb = node.querySelector('#addshift');
    if (addb) addb.onclick = () => shiftModal(who, courts.data || [], () => refresh());
  };
  node.querySelector('#chips').onclick = null;
  draw();
  const bcard = document.createElement('div');
  bcard.className = 'card';
  bcard.style.marginTop = '14px';
  const paintBlocks = () => {
    const mine = (blocks.data || []).filter((b) => b.coach_id === who);
    const cn = (coaches.find((c) => c.id === who) || {}).full_name || 'this coach';
    bcard.innerHTML = `<h3 style="margin:0 0 4px">Days off</h3>
      <p class="hint">Blocked days for ${esc(cn)}. Players cannot book him on these dates and the app warns you if you schedule him anyway.</p>
      <div class="row" style="gap:8px;margin:12px 0;flex-wrap:wrap">
        <input class="inp" type="date" id="bd" style="width:auto">
        <input class="inp" id="br" placeholder="Reason (optional)" style="flex:1;min-width:140px">
        <button class="btn lime sm" id="badd">Block this day</button>
      </div>
      <div class="list">${mine.length ? mine.map((b) => `<div class="item"><div class="body"><b>${fmtDayLong(b.block_date)}</b><span>${esc(b.reason || 'Day off')}</span></div><button class="btn xs ghost" data-unblock="${b.id}">Remove</button></div>`).join('') : `<p class="tiny muted" style="margin:0">No blocked days.</p>`}</div>`;
    bcard.querySelector('#badd').onclick = async () => {
      const d = bcard.querySelector('#bd').value;
      if (!d) return toast('Pick a date', 'bad');
      const { error } = await sb.from('coach_blocks').insert({ coach_id: who, block_date: d, reason: bcard.querySelector('#br').value.trim() || null, created_by: uid() });
      if (error) return toast(error.message, 'bad');
      const r = await sb.from('coach_blocks').select('*').gte('block_date', todayStr()).order('block_date');
      blocks.data = r.data || [];
      paintBlocks();
      toast('Day blocked', 'good');
    };
    bcard.querySelectorAll('[data-unblock]').forEach((btn) => {
      btn.onclick = async () => {
        const { error } = await sb.from('coach_blocks').delete().eq('id', btn.dataset.unblock);
        if (error) return toast(error.message, 'bad');
        blocks.data = (blocks.data || []).filter((x) => x.id !== btn.dataset.unblock);
        paintBlocks();
      };
    });
  };
  paintBlocks();
  node.appendChild(bcard);
  return { title: 'Coach schedule', sub: 'Working hours and who is on court', node };
}

function shiftModal(coachId, courts, done) {
  openModal({
    title: 'Working hours', hint: 'Sessions can only be scheduled inside these hours for this coach.',
    body: `<div class="grid2" style="gap:12px">
      <label class="field"><span>Day</span><select class="inp" id="wd">${WEEK.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></label>
      <label class="field"><span>Court (optional)</span><select class="inp" id="ct"><option value="">Any court</option>${courts.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field"><span>From</span><input class="inp" id="sf" type="time" value="16:00"></label>
      <label class="field"><span>To</span><input class="inp" id="st" type="time" value="22:00"></label>
    </div>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: 'Add hours', cls: 'lime', onClick: async (n) => {
        const v = (id) => n.querySelector('#' + id).value;
        const { error } = await sb.from('coach_shifts').insert({
          coach_id: coachId, weekday: Number(v('wd')), starts: v('sf'), ends: v('st'),
          court_id: v('ct') || null, created_by: uid(),
        });
        if (error) { toast(error.message, 'bad'); return false; }
        toast('Hours added', 'good'); done && done();
      },
    }],
  });
}

/* ============================================================ training plans */
export async function plansPage() {
  const [pl, profs] = await Promise.all([
    sb.from('training_plans').select('*').order('created_at', { ascending: false }),
    sb.from('profiles').select('id,full_name,email,role').in('role', ['coach', 'admin', 'player']),
  ]);
  const people = profs.data || [];
  const nameOf = (id) => people.find((p) => p.id === id)?.full_name || people.find((p) => p.id === id)?.email || '';
  const plans = pl.data || [];
  const node = document.createElement('div');
  node.innerHTML = `
    <div class="between" style="margin-bottom:14px;flex-wrap:wrap;gap:10px">
      <p class="muted" style="margin:0;max-width:520px">Plans and drills the coaches run on court. Assign a plan to a coach, a player, or both, and link it to sessions.</p>
      ${can('plans.manage') ? `<button class="btn lime sm" id="new">${icon('plus', 15)} New plan</button>` : ''}
    </div>
    <div class="grid2" id="grid">${plans.map((p) => `
      <div class="card"><div class="between"><h3 style="margin:0">${esc(p.title)}</h3>${can('plans.manage') ? `<button class="btn xs ghost" data-ed="${p.id}">Edit</button>` : ''}</div>
        <div class="tiny muted" style="margin:6px 0 10px">${[p.level, p.focus, p.weeks ? p.weeks + ' weeks' : ''].filter(Boolean).map(esc).join(' · ')}</div>
        <div class="tiny" style="margin-bottom:8px">${p.coach_id ? 'Coach: ' + esc(nameOf(p.coach_id)) : 'No coach'}${p.player_id ? ' · Player: ' + esc(nameOf(p.player_id)) : ''}</div>
        <div class="list">${(p.drills || []).slice(0, 6).map((d) => `<div class="item" style="padding:6px 0"><div class="body"><b>${esc(d.name || '')}</b><span>${esc([d.sets, d.notes].filter(Boolean).join(' · '))}</span></div></div>`).join('') || '<span class="tiny muted">No drills yet</span>'}</div>
      </div>`).join('') || `<div class="empty"><b>No plans yet</b>Build the first one.</div>`}</div>`;
  const nb = node.querySelector('#new');
  if (nb) nb.onclick = () => planModal(null, people, () => refresh());
  node.querySelectorAll('[data-ed]').forEach((b) => { b.onclick = () => planModal(plans.find((p) => p.id === b.dataset.ed), people, () => refresh()); });
  return { title: 'Training plans', sub: 'Drills, levels and assignments', node };
}

function planModal(p, people, done) {
  const coaches = people.filter((x) => x.role === 'coach' || x.role === 'admin');
  const players = people.filter((x) => x.role === 'player');
  const drills = (p?.drills || [{ name: '', sets: '', notes: '' }]);
  const row = (d, i) => `<div class="row" style="gap:6px;margin-bottom:6px" data-drill="${i}">
    <input class="inp" data-n placeholder="Drill" value="${esc(d.name || '')}" style="flex:2">
    <input class="inp" data-s placeholder="3x10" value="${esc(d.sets || '')}" style="flex:1">
    <input class="inp" data-o placeholder="Coach note" value="${esc(d.notes || '')}" style="flex:2">
  </div>`;
  const m = openModal({
    title: p ? 'Edit plan' : 'New training plan', wide: true,
    body: `<div class="grid2" style="gap:12px">
        <label class="field"><span>Title</span><input class="inp" id="ti" value="${esc(p?.title || '')}" placeholder="Serve and return block"></label>
        <label class="field"><span>Level</span><input class="inp" id="lv" value="${esc(p?.level || '')}" placeholder="Beginner / Intermediate"></label>
        <label class="field"><span>Focus</span><input class="inp" id="fo" value="${esc(p?.focus || '')}" placeholder="Consistency under pressure"></label>
        <label class="field"><span>Weeks</span><input class="inp" id="wk" type="number" min="1" value="${p?.weeks || 4}"></label>
        <label class="field"><span>Coach</span><select class="inp" id="co"><option value="">Nobody yet</option>${coaches.map((c) => `<option value="${c.id}" ${p?.coach_id === c.id ? 'selected' : ''}>${esc(c.full_name || c.email)}</option>`).join('')}</select></label>
        <label class="field"><span>Player (optional)</span><select class="inp" id="pl"><option value="">Whole group</option>${players.map((c) => `<option value="${c.id}" ${p?.player_id === c.id ? 'selected' : ''}>${esc(c.full_name || c.email)}</option>`).join('')}</select></label>
      </div>
      <div class="kicker" style="margin:14px 0 8px">Drills</div>
      <div id="drills">${drills.map(row).join('')}</div>
      <button class="btn ghost sm" id="addd" type="button">${icon('plus', 13)} Add drill</button>
      <label class="field" style="margin-top:12px"><span>Notes</span><input class="inp" id="no" value="${esc(p?.notes || '')}"></label>`,
    actions: [{ label: 'Cancel', cls: 'ghost' }, {
      label: p ? 'Save plan' : 'Create plan', cls: 'lime', onClick: async (n) => {
        const v = (id) => n.querySelector('#' + id).value.trim();
        const list = Array.from(n.querySelectorAll('[data-drill]')).map((r) => ({
          name: r.querySelector('[data-n]').value.trim(),
          sets: r.querySelector('[data-s]').value.trim(),
          notes: r.querySelector('[data-o]').value.trim(),
        })).filter((x) => x.name);
        const base = {
          title: v('ti') || 'Plan', level: v('lv') || null, focus: v('fo') || null, weeks: Number(v('wk')) || 4,
          coach_id: v('co') || null, player_id: v('pl') || null, drills: list, notes: v('no') || null,
        };
        const q = p ? sb.from('training_plans').update(base).eq('id', p.id) : sb.from('training_plans').insert({ ...base, created_by: uid() });
        const { error } = await q;
        if (error) { toast(error.message, 'bad'); return false; }
        toast(p ? 'Plan saved' : 'Plan created', 'good'); done && done();
      },
    }],
  });
  let idx = drills.length;
  m.node.querySelector('#addd').onclick = () => {
    const wrap = m.node.querySelector('#drills');
    wrap.insertAdjacentHTML('beforeend', row({ name: '', sets: '', notes: '' }, idx++));
  };
}

/* ============================================================ audit */
export async function auditPage() {
  const { data } = await sb.from('audit_log').select('*').order('ts', { ascending: false }).limit(150);
  const rows = data || [];
  const node = document.createElement('div');
  node.innerHTML = `<div class="list">${rows.map((r) => `
    <div class="item"><div class="body"><b>${esc(r.summary || r.action)}</b>
      <span>${esc(r.actor_name || 'system')} · ${esc(r.entity)}${r.entity_id ? ' ' + esc(String(r.entity_id).slice(0, 8)) : ''}</span>
      <span class="tiny muted">${fmtDay(r.ts)} ${fmtTime(r.ts)} · ${rel(r.ts)}</span></div>
      <span class="badge n">${esc(r.action)}</span></div>`).join('') || `<div class="empty"><b>Nothing logged yet</b>Changes to sessions, bookings, money and staff show up here.</div>`}</div>`;
  return { title: 'Activity log', sub: 'Who changed what and when', node };
}
