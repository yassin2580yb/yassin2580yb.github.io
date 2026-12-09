/* Notification settings: what players get, when it goes out, and the words in it.
   The rows here are read by private.notify() and public.run_reminders(), so saving a
   change changes what the app actually sends. Defaults are today's behaviour. */
import { sb, state } from './db.js?v=1796840520';
import { can } from './perms.js?v=1796840520';
import { esc, icon, toast, openModal, searchSelect } from './ui.js?v=1796840520';

const uid = () => state.session.user.id;
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));
const PH = ['player', 'session', 'sno', 'date', 'time', 'coach', 'package', 'amount', 'balance', 'sessions', 'left'];

const timingText = (r) => {
  if (r.kind === 'event') return 'Goes out straight away when it happens';
  if (r.kind === 'state') return `Goes out when ${r.left_threshold ?? 1} session${(r.left_threshold ?? 1) === 1 ? ' is' : 's are'} left`;
  const d = r.offset_days || 0;
  const h = r.offset_hours || 0;
  const bits = [];
  if (d) bits.push(`${d} day${d === 1 ? '' : 's'}`);
  if (h) bits.push(`${h} hour${h === 1 ? '' : 's'}`);
  const before = bits.length ? `${bits.join(' and ')} before the session` : 'on the day of the session';
  return r.kind === 'day_before' ? `${before}, from ${String(h).padStart(2, '0')}:00` : `Any run inside the ${before}`;
};

const fill = (txt, v) => PH.reduce((s, k) => s.split(`{${k}}`).join(v[k] == null ? '' : v[k]), txt);

export async function notifySettingsPage() {
  const [{ data: rowsRaw }, { data: profsRaw }, { data: up }, { data: pkgs }] = await Promise.all([
    sb.from('notification_settings').select('*').order('sort'),
    sb.from('profiles').select('id,full_name,email,phone,role,status').eq('role', 'player').order('full_name').limit(500),
    sb.from('sessions').select('title,starts_at,coach_id').eq('status', 'scheduled').gte('starts_at', new Date().toISOString()).order('starts_at').limit(1),
    sb.from('packages').select('name,price,sessions').limit(1),
  ]);
  const rows = rowsRaw || [];
  const players = (profsRaw || []).filter((p) => p.status !== 'archived');
  const prof = Object.fromEntries((profsRaw || []).map((p) => [p.id, p]));
  const sess = (up || [])[0];
  const pkg = (pkgs || [])[0];
  const fmt = (ts, o) => (ts ? new Date(ts).toLocaleDateString('en-GB', { timeZone: 'Africa/Cairo', ...o }) : '');
  const fmtT = (ts) => (ts ? new Date(ts).toLocaleTimeString('en-US', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' }) : '');
  const SAMPLE = {
    player: players[0]?.full_name || 'Yassin',
    session: sess?.title || 'Group training',
    sno: '12',
    date: sess ? fmt(sess.starts_at, { weekday: 'short', day: 'numeric', month: 'short' }) : 'Fri 11 Dec',
    time: sess ? fmtT(sess.starts_at) : '7:00 PM',
    coach: (sess && prof[sess.coach_id]?.full_name) || 'omar shehata',
    package: pkg?.name || '8 sessions',
    amount: pkg ? String(pkg.price || '') : '1,200',
    balance: '450',
    sessions: String(pkg?.sessions || 8),
    left: '1',
  };

  const node = document.createElement('div');
  node.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div class="between" style="align-items:flex-start"><div><h3 style="margin:0">Send to one player</h3>
        <p class="tiny muted" style="margin:4px 0 0">Pick a player, write it, check who it reaches, then send.</p></div>
        <span style="color:var(--accent);display:flex;flex:none">${icon('megaphone', 20)}</span></div>
      <button class="btn lime" id="sendone" style="margin-top:12px">${icon('plus', 15)} Write a message</button>
    </div>
    <h3 style="margin:0 0 4px">What players get</h3>
    <p class="tiny muted" style="margin:0 0 12px">Switch one off and the app stops sending it. Change the timing or the words and the app follows. Nothing changes until you save.</p>
    <div class="list" id="nslist"></div>`;

  const list = node.querySelector('#nslist');
  const paint = () => {
    list.innerHTML = rows.map((r) => `<button class="item" data-t="${esc(r.type)}" style="width:100%;text-align:left">
      <span class="body" style="flex:1;min-width:0"><b>${esc(r.label)}</b><span>${esc(timingText(r))}</span></span>
      <span class="badge ${r.enabled ? 'g' : 'r'}">${r.enabled ? 'On' : 'Off'}</span></button>`).join('');
    list.querySelectorAll('[data-t]').forEach((b) => {
      b.onclick = () => edit(rows.find((x) => x.type === b.dataset.t));
    });
  };
  paint();

  function edit(r) {
    const timed = r.kind !== 'event';
    const m = openModal({
      title: r.label,
      hint: timingText(r),
      body: `
        <label class="field"><span>Sending</span><select class="inp" id="ns-en">
          <option value="1"${r.enabled ? ' selected' : ''}>On</option>
          <option value="0"${r.enabled ? '' : ' selected'}>Off</option></select></label>
        ${r.kind === 'state' ? `<label class="field"><span>Sessions left</span><input class="inp" id="ns-left" type="number" min="1" max="30" value="${r.left_threshold ?? 1}"></label>` : ''}
        ${timed ? `<div class="grid2" style="gap:12px">
          <label class="field"><span>Days before</span><input class="inp" id="ns-days" type="number" min="0" max="60" value="${r.offset_days || 0}"></label>
          <label class="field"><span>Hours before</span><input class="inp" id="ns-hours" type="number" min="0" max="23" value="${r.offset_hours || 0}"></label></div>` : ''}
        <label class="field"><span>Title</span><input class="inp" id="ns-title" value="${esc(r.title)}"></label>
        <label class="field"><span>Message</span><textarea class="inp" id="ns-body" rows="4">${esc(r.body)}</textarea></label>
        <div class="tiny muted" style="margin:0 0 6px">Tap to add a placeholder:</div>
        <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:12px">${PH.map((k) => `<button type="button" class="btn xs ghost" data-ph="${k}">{${k}}</button>`).join('')}</div>
        <div class="card tight" style="background:var(--panel2)"><div class="tiny muted" style="margin-bottom:4px">Preview with real values</div>
          <b id="pv-t" style="display:block;font-size:14px;margin-bottom:2px"></b><div id="pv-b" style="font-size:13px;color:var(--dim)"></div></div>`,
      actions: [
        { label: 'Cancel', cls: 'ghost' },
        { label: 'Send me a test', cls: 'ghost', onClick: async (n) => {
          const t = n.querySelector('#ns-title').value.trim();
          const b = n.querySelector('#ns-body').value.trim();
          if (!t || !b) { toast('Title and message are needed', 'bad'); return false; }
          const { error } = await sb.rpc('send_player_notification', { p_player: uid(), p_title: fill(t, SAMPLE), p_body: fill(b, SAMPLE) });
          if (error) { toast(error.message, 'bad'); return false; }
          toast('Sent to you. Open Notifications to see it.', 'good');
        } },
        { label: 'Save', cls: 'lime', onClick: async (n) => {
          const title = n.querySelector('#ns-title').value.trim();
          const body = n.querySelector('#ns-body').value.trim();
          if (!title || !body) { toast('Title and message are needed', 'bad'); return false; }
          const patch = { enabled: n.querySelector('#ns-en').value === '1', title, body, updated_at: new Date().toISOString(), updated_by: uid() };
          if (r.kind === 'state') patch.left_threshold = Number(n.querySelector('#ns-left').value) || 1;
          if (r.kind !== 'event') {
            patch.offset_days = Math.max(0, Number(n.querySelector('#ns-days').value) || 0);
            patch.offset_hours = Math.max(0, Number(n.querySelector('#ns-hours').value) || 0);
          }
          if (title !== r.title || body !== r.body) patch.custom = true;
          const { error } = await sb.from('notification_settings').update(patch).eq('type', r.type);
          if (error) { toast(error.message, 'bad'); return false; }
          Object.assign(r, patch);
          toast('Saved. The app follows this from now on.', 'good');
          paint();
        } },
      ],
    });
    const bt = m.node.querySelector('#ns-title');
    const bb = m.node.querySelector('#ns-body');
    const pvT = m.node.querySelector('#pv-t');
    const pvB = m.node.querySelector('#pv-b');
    const prev = () => { pvT.textContent = fill(bt.value, SAMPLE); pvB.textContent = fill(bb.value, SAMPLE); };
    bt.oninput = prev; bb.oninput = prev; prev();
    m.node.querySelectorAll('[data-ph]').forEach((b) => {
      b.onclick = () => { const at = bb.selectionStart ?? bb.value.length; bb.value = bb.value.slice(0, at) + `{${b.dataset.ph}}` + bb.value.slice(at); bb.focus(); prev(); };
    });
  }

  node.querySelector('#sendone').onclick = () => {
    if (!players.length) { toast('No players yet', 'bad'); return; }
    const m = openModal({
      title: 'Send to one player',
      hint: 'It lands in their notifications, and pushes to their phone if they turned notifications on.',
      body: `
        <label class="field"><span>Player</span><select class="inp" id="sd-p">${players.map((p) => `<option value="${p.id}" data-q="${esc((p.full_name || '') + ' ' + (p.email || '') + ' ' + (p.phone || ''))}">${esc(p.full_name || p.email || p.phone || 'Player')}</option>`).join('')}</select></label>
        <label class="field"><span>Start from a template</span><select class="inp" id="sd-tpl">
          <option value="">Nothing, I will write it</option>
          ${rows.map((r) => `<option value="${esc(r.type)}">${esc(r.label)}</option>`).join('')}</select></label>
        <label class="field"><span>Title</span><input class="inp" id="sd-title" placeholder="e.g. Court change tonight"></label>
        <label class="field"><span>Message</span><textarea class="inp" id="sd-body" rows="4" placeholder="Write it the way you would say it"></textarea></label>
        <div class="tiny muted" id="sd-to"></div>`,
      actions: [
        { label: 'Cancel', cls: 'ghost' },
        { label: 'Review and send', cls: 'lime', onClick: async (n) => {
          const pid = n.querySelector('#sd-p').value;
          const title = n.querySelector('#sd-title').value.trim();
          const body = n.querySelector('#sd-body').value.trim();
          if (!title || !body) { toast('Title and message are needed', 'bad'); return false; }
          const p = prof[pid] || {};
          const who = p.full_name || p.email || 'this player';
          let devices = 0;
          try { const { count } = await sb.from('user_push_subscriptions').select('id', { count: 'exact', head: true }).eq('user_id', pid); devices = count || 0; } catch {}
          const channel = devices ? `In the app, and push to their phone (${devices} device${devices === 1 ? '' : 's'})` : 'In the app only. Their phone is not set up for push.';
          openModal({
            title: 'Send this?',
            hint: 'Check the player and the exact words before it goes.',
            body: `<div class="card tight" style="background:var(--panel2);margin-bottom:12px">
                <div class="tiny muted">To</div><b style="display:block;font-size:15px;margin-bottom:6px">${esc(who)}</b>
                <div class="tiny" style="color:var(--dim)">${esc(channel)}</div></div>
              <div class="card tight"><b style="display:block;font-size:15px;margin-bottom:4px">${esc(title)}</b>
                <div style="font-size:13.5px;color:var(--dim);white-space:pre-wrap">${esc(body)}</div></div>`,
            actions: [
              { label: 'Back', cls: 'ghost' },
              { label: 'Send now', cls: 'lime', onClick: async () => {
                const { error } = await sb.rpc('send_player_notification', { p_player: pid, p_title: title, p_body: body });
                if (error) { toast(error.message, 'bad'); return false; }
                toast(`Sent to ${who}`, 'good');
                m.close();
                refresh();
              } },
            ],
          });
          return false;
        } },
      ],
    });
    const pSel = m.node.querySelector('#sd-p');
    searchSelect(pSel, { placeholder: 'Search by name or phone' });
    const tSel = m.node.querySelector('#sd-tpl');
    const toLine = m.node.querySelector('#sd-to');
    const who = () => {
      const p = prof[pSel.value] || {};
      return `To: ${p.full_name || p.email || 'player'}${p.phone ? ' · ' + p.phone : ''}`;
    };
    const sync = () => { toLine.textContent = who(); };
    pSel.onchange = sync; sync();
    tSel.onchange = () => {
      const r = rows.find((x) => x.type === tSel.value);
      if (!r) return;
      const p = prof[pSel.value] || {};
      const v = { ...SAMPLE, player: p.full_name || SAMPLE.player };
      m.node.querySelector('#sd-title').value = fill(r.title, v);
      m.node.querySelector('#sd-body').value = fill(r.body, v);
    };
  };

  return { title: 'Notifications', sub: 'What players get, when, and the words', node };
}
