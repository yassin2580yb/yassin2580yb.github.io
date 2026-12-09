import { icon, toast } from './ui.js?v=1796840303';
import { passkeySupported, hasPasskey, registerPasskey } from './db.js?v=1796840303';

/* Shared Face ID / passkey block: shown on the player profile and in the staff menu. */
export function passkeyCardHTML() {
  if (!passkeySupported()) return '';
  return `<div class="card" id="pkcard">
    <div class="between" style="align-items:flex-start"><div>
      <h3 style="margin:0 0 4px">Face ID / passkey</h3>
      <p class="hint">Sign in with Face ID or your fingerprint instead of typing your password. Your password keeps working as a backup.</p>
    </div><span class="badge n" id="pkbadge">Checking…</span></div>
    <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
      <button class="btn lime sm" id="pkadd">${icon('user', 15)} Add this device</button>
    </div>
    <p class="hint" id="pkhint" style="margin-top:10px">If Face ID stops working, delete the old passkey in your phone's Passwords for yassin2580yb.github.io, then add it again here.</p>
  </div>`;
}

export async function wirePasskeyCard(root) {
  const card = (root || document).querySelector('#pkcard');
  if (!card) return;
  const badge = card.querySelector('#pkbadge');
  const paint = (on) => { badge.textContent = on ? 'On' : 'Off'; badge.className = 'badge ' + (on ? 'g' : 'n'); };
  const refresh = async () => { try { paint(await hasPasskey()); } catch { paint(false); } };
  refresh();
  card.querySelector('#pkadd').onclick = async (ev) => {
    const b = ev.currentTarget;
    const label = b.innerHTML;
    b.disabled = true; b.textContent = 'Waiting for Face ID…';
    try {
      await registerPasskey();
      toast('Passkey saved. Next time tap Sign in with Face ID.', 'good');
      await refresh();
    } catch (err) {
      toast(err.message || 'The passkey was not saved', 'bad');
    }
    b.disabled = false; b.innerHTML = label;
  };
}
