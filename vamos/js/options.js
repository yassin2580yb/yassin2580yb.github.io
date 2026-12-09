import { sb, state } from './db.js?v=1796840075';
import { esc, toast, fmtDay, rel } from './ui.js?v=1796840075';

const uid = () => state.session.user.id;
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));

export async function optionsPage() {
  const { data, error } = await sb.from('option_requests').select('*').order('created_at', { ascending: false });
  const rows = data || [];
  const node = document.createElement('div');
  node.innerHTML = `
    <div class="card" style="margin-bottom:14px">
      <span class="kicker">Write it down</span>
      <h2 style="margin:6px 0 4px">Request a new option</h2>
      <p class="tiny muted" style="margin:0 0 12px">Anything you want added to the app. It stays here so you do not forget it. Nobody else can see this page.</p>
      <textarea class="inp" id="opt" rows="3" placeholder="e.g. Send a WhatsApp reminder from the player page" style="width:100%;resize:vertical;min-height:74px"></textarea>
      <div class="row" style="gap:8px;margin-top:10px;align-items:center">
        <button class="btn lime sm" id="save">Save</button>
        ${error ? `<span class="tiny" style="color:#ffa3a3">${esc(error.message)}</span>` : ''}
      </div>
    </div>
    <div class="card">
      <h3 style="margin:0 0 10px">What you asked for (${rows.length})</h3>
      <div class="list">${rows.length ? rows.map((r) => `<div class="item">
        <div class="body"><b style="white-space:normal">${esc(r.text)}</b>
          <span>${esc(fmtDay(r.created_at))} · ${esc(rel(r.created_at))}</span></div></div>`).join('')
        : `<div class="empty"><b>Nothing yet</b>Write the first one above.</div>`}</div>
    </div>`;
  node.querySelector('#save').onclick = async () => {
    const el = node.querySelector('#opt');
    const t = el.value.trim();
    if (!t) { toast('Write the option first', 'bad'); return; }
    const btn = node.querySelector('#save');
    btn.disabled = true;
    const { error: e2 } = await sb.from('option_requests').insert({ created_by: uid(), text: t });
    btn.disabled = false;
    if (e2) { toast(e2.message, 'bad'); return; }
    toast('Saved', 'good');
    refresh();
  };
  return { title: 'Request new option', sub: 'What you want added, written down', node };
}
