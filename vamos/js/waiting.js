import { sb, state } from './db.js?v=1796798055';
import { esc, icon, toast, openModal, confirmBox, fmtDay, rel } from './ui.js?v=1796798055';

const uid = () => state.session.user.id;
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));

const LEVELS = ['Beginner', 'D', 'C', 'B', 'A'];
const TYPES = ['Private', 'Group of 2'];
const PARTNER = ['Have one', 'Need one'];
const COACH = ['Female', 'Male', 'No Preference'];
const EXP = ['Yes', 'No'];

function form(r = {}) {
  const v = (k) => esc(r[k] == null ? '' : r[k]);
  return `
    <div class="grid2" style="gap:10px">
      <label class="field"><span>Name</span><input class="inp" id="full_name" value="${v('full_name')}" placeholder="Player name"></label>
      <label class="field"><span>Date of Birth</span><input class="inp" id="dob" type="date" value="${v('dob')}"></label>
      <label class="field"><span>Padel Level</span><select class="inp" id="level"><option value="">Choose…</option>${LEVELS.map((x) => `<option ${r.level === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span>Previous Experience</span><select class="inp" id="experience"><option value="">Choose…</option>${EXP.map((x) => `<option ${r.experience === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span>Experience duration</span><input class="inp" id="exp_years" value="${v('exp_years')}" placeholder="e.g. 6 months"></label>
      <label class="field"><span>Training Goal</span><input class="inp" id="goal" value="${v('goal')}" placeholder="What he wants to reach"></label>
      <label class="field"><span>Training Type</span><select class="inp" id="training_type"><option value="">Choose…</option>${TYPES.map((x) => `<option ${r.training_type === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span>Partner</span><select class="inp" id="partner"><option value="">Choose…</option>${PARTNER.map((x) => `<option ${r.partner === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span>Preferred Coach</span><select class="inp" id="coach_pref"><option value="">Choose…</option>${COACH.map((x) => `<option ${r.coach_pref === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span>Sessions per Month</span><input class="inp" id="sessions_per_month" type="number" min="1" value="${v('sessions_per_month')}" placeholder="8"></label>
    </div>
    <label class="field"><span>Preferred Days &amp; Times</span><input class="inp" id="preferred_times" value="${v('preferred_times')}" placeholder="e.g. Sun & Tue after 6"></label>
    <label class="field"><span>Status</span><input class="inp" id="status" value="${v('status') || 'New'}" placeholder="Write anything: New, Called, Trial booked…"></label>
    <label class="field"><span>Note</span><input class="inp" id="note" value="${v('note')}" placeholder="optional"></label>`;
}

function read(n) {
  const g = (k) => { const e = n.querySelector('#' + k); return e ? e.value.trim() : ''; };
  return {
    full_name: g('full_name'), dob: g('dob') || null, level: g('level') || null,
    experience: [g('experience'), g('exp_years')].filter(Boolean).join(' · ') || null,
    goal: g('goal') || null, training_type: g('training_type') || null, partner: g('partner') || null,
    coach_pref: g('coach_pref') || null, preferred_times: g('preferred_times') || null,
    sessions_per_month: Number(g('sessions_per_month')) || null,
    status: g('status') || 'New', note: g('note') || null,
  };
}

export async function waitingPage() {
  const { data, error } = await sb.from('waiting_list').select('*').order('created_at', { ascending: false });
  if (error) {
    const node = document.createElement('div');
    node.innerHTML = `<div class="empty"><b>Not available</b>${esc(error.message)}</div>`;
    return { title: 'Waiting list', sub: '', node };
  }
  const rows = data || [];
  const node = document.createElement('div');
  const F = { q: '', level: '', experience: '', training_type: '', partner: '', coach_pref: '', sessions_per_month: '', status: '', dob_from: '', dob_to: '' };

  const opts = (key, values) => `<select class="inp" id="f_${key}" style="width:auto;min-width:110px"><option value="">All ${key.replace(/_/g, ' ')}</option>${values.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select>`;
  const uniq = (k) => [...new Set(rows.map((r) => r[k]).filter(Boolean))].sort();

  const card = (r) => `<div class="item" style="align-items:flex-start">
      <div class="body" style="min-width:0">
        <b>${esc(r.full_name)}</b>
        <span>${[r.level && 'Level ' + r.level, r.training_type, r.partner, r.coach_pref && 'Coach: ' + r.coach_pref, r.sessions_per_month && r.sessions_per_month + '/month'].filter(Boolean).map(esc).join(' · ')}</span>
        <span class="tiny muted">${[r.dob && 'Born ' + esc(fmtDay(r.dob)), r.experience && 'Experience: ' + esc(r.experience), r.preferred_times && 'Wants ' + esc(r.preferred_times), r.goal && 'Goal: ' + esc(r.goal)].filter(Boolean).join(' · ')}</span>
        <div class="tagrow" style="margin-top:6px"><span class="badge y">${esc(r.status || 'New')}</span>${r.note ? `<span class="badge n">${esc(r.note)}</span>` : ''}</div>
      </div>
      <div class="acts" style="flex-wrap:wrap">
        <button class="btn xs ghost" data-edit="${r.id}">${icon('edit', 13)} Edit</button>
        <button class="btn xs danger" data-del="${r.id}">Remove</button>
      </div></div>`;

  const paint = () => {
    const q = F.q.toLowerCase();
    const out = rows.filter((r) => (!q || [r.full_name, r.goal, r.preferred_times, r.note].some((x) => (x || '').toLowerCase().includes(q))))
      .filter((r) => !F.level || r.level === F.level)
      .filter((r) => !F.experience || (r.experience || '').startsWith(F.experience))
      .filter((r) => !F.training_type || r.training_type === F.training_type)
      .filter((r) => !F.partner || r.partner === F.partner)
      .filter((r) => !F.coach_pref || r.coach_pref === F.coach_pref)
      .filter((r) => !F.sessions_per_month || String(r.sessions_per_month || '') === F.sessions_per_month)
      .filter((r) => !F.status || (r.status || '') === F.status)
      .filter((r) => !F.dob_from || (r.dob && r.dob >= F.dob_from))
      .filter((r) => !F.dob_to || (r.dob && r.dob <= F.dob_to));
    node.querySelector('#list').innerHTML = out.length ? out.map(card).join('') : `<div class="empty"><b>Nothing matches</b>Change the filters, or add the first registration.</div>`;
    node.querySelector('#count').textContent = `${out.length} of ${rows.length}`;
    node.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => edit(rows.find((r) => r.id === b.dataset.edit)); });
    node.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = async () => {
        const r = rows.find((x) => x.id === b.dataset.del);
        if (!(await confirmBox('Remove from the waiting list?', `${r.full_name} is deleted from the list.`, 'Remove', 'danger'))) return;
        const { error } = await sb.from('waiting_list').delete().eq('id', r.id);
        if (error) return toast(error.message, 'bad');
        toast('Removed', 'good'); refresh();
      };
    });
  };

  const edit = (r) => {
    openModal({
      title: r ? `Edit ${r.full_name}` : 'Add a registration',
      hint: 'The registration form exactly as it comes over WhatsApp.',
      wide: true,
      body: form(r || {}),
      actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: r ? 'Save' : 'Add to the list', cls: 'lime', onClick: async (n) => {
          const v = read(n);
          if (!v.full_name) { toast('A name is needed', 'bad'); return false; }
          const q = r ? sb.from('waiting_list').update(v).eq('id', r.id) : sb.from('waiting_list').insert({ ...v, created_by: uid() });
          const { error } = await q;
          if (error) { toast(error.message, 'bad'); return false; }
          toast(r ? 'Saved' : 'Added to the waiting list', 'good'); refresh();
        },
      }],
    });
  };

  node.innerHTML = `
    <div class="between" style="margin-bottom:12px;flex-wrap:wrap;gap:10px">
      <p class="muted" style="margin:0;max-width:520px">People waiting for a place. Only you see this page, and nobody else can read the list.</p>
      <button class="btn lime sm" id="add">${icon('plus', 15)} Add a registration</button>
    </div>
    <div class="card" style="margin-bottom:12px">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <input class="inp" id="f_q" placeholder="Search name, goal, days" style="flex:1;min-width:160px">
        ${opts('coach_pref', COACH)}
        ${opts('level', LEVELS)}
        ${opts('training_type', TYPES)}
        ${opts('partner', PARTNER)}
        ${opts('experience', EXP)}
        ${opts('sessions_per_month', uniq('sessions_per_month').map(String))}
        ${opts('status', uniq('status'))}
        <label class="field" style="margin:0"><span class="tiny muted">Born from</span><input class="inp" id="f_dob_from" type="date" style="width:auto"></label>
        <label class="field" style="margin:0"><span class="tiny muted">to</span><input class="inp" id="f_dob_to" type="date" style="width:auto"></label>
      </div>
      <p class="tiny muted" style="margin:8px 0 0"><span id="count"></span> on the list</p>
    </div>
    <div class="list" id="list"></div>`;

  node.querySelector('#add').onclick = () => edit(null);
  node.querySelector('#f_q').oninput = (e) => { F.q = e.target.value; paint(); };
  ['level', 'experience', 'training_type', 'partner', 'coach_pref', 'sessions_per_month', 'status', 'dob_from', 'dob_to'].forEach((k) => {
    const el = node.querySelector('#f_' + k);
    if (el) el.onchange = (e) => { F[k] = e.target.value; paint(); };
  });
  paint();
  return { title: 'Waiting list', sub: 'Registrations waiting for a place', node };
}
