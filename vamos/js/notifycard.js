import { pushState, enable, register } from './push.js?v=1796246851';
import { esc, icon, toast, openModal, isIOS, standalone } from './ui.js?v=1796246851';
import { state } from './db.js?v=1796246851';

const key = () => `vamos-notif-dismiss:${state.session?.user?.id || 'anon'}`;

export function shouldShow() {
  if (typeof Notification === 'undefined') return true;
  if (pushState.permission === 'denied') return false;
  if (pushState.permission === 'granted' && pushState.token) return false;
  if (localStorage.getItem(key()) === '1') return false;
  return true;
}

export function notifyCardHTML() {
  if (!shouldShow()) return '';
  const iosTab = isIOS() && !standalone();
  const grantedNoToken = pushState.permission === 'granted';
  const unsupported = !pushState.supported && !iosTab;
  const title = grantedNoToken ? 'Finish turning on notifications' : 'Turn on notifications';
  const line = iosTab
    ? 'iPhone only shows notifications for Vamos when it is opened from your Home Screen. Add it once, then enable notifications inside the app.'
    : unsupported
      ? 'This browser cannot show notifications. On iPhone, add Vamos to your Home Screen and open it from the icon. On a computer, use Chrome, Edge or Firefox.'
      : 'New bookings, confirmed payments and session reminders reach you even when the app is closed.';
  const label = iosTab ? 'Show me how' : grantedNoToken ? 'Try again' : 'Enable notifications';
  return `<div class="card" id="notify-card" style="margin-bottom:16px;display:flex;gap:14px;align-items:flex-start;border-color:rgba(212,240,0,.28);background:linear-gradient(180deg,rgba(212,240,0,.07),rgba(212,240,0,.02))">
    <span style="width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(212,240,0,.14);color:var(--lime);flex:none">${icon('bell', 18)}</span>
    <div class="grow"><b style="font-size:14.5px">${esc(title)}</b>
      <p class="small muted" style="margin:4px 0 0;line-height:1.5">${esc(line)}</p>
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn xs lime" id="n-enable">${esc(label)}</button>
        <button class="btn xs ghost" id="n-later">Not now</button></div></div></div>`;
}

export function wireNotifyCard(node, after) {
  const card = node.querySelector('#notify-card');
  if (!card) return;
  const en = node.querySelector('#n-enable');
  const later = node.querySelector('#n-later');
  later.onclick = () => { localStorage.setItem(key(), '1'); card.remove(); };
  en.onclick = async () => {
    if (isIOS() && !standalone()) {
      openModal({
        title: 'Add Vamos to your Home Screen',
        hint: 'iPhone only shows web notifications for apps installed on the Home Screen.',
        body: `<ol class="steps" style="margin:0;padding:0">
          <li>Open this page in <b>Safari</b>.</li>
          <li>Tap the <b>Share</b> button at the bottom of the screen.</li>
          <li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>
          <li>Close Safari, open <b>Vamos</b> from your Home Screen, and tap Enable notifications there.</li>
        </ol>`,
      });
      return;
    }
    en.disabled = true;
    try {
      if (pushState.permission === 'granted') await register();
      else await enable();
      localStorage.removeItem(key());
      toast('Notifications on for this device', 'good');
      card.remove();
      after && after();
    } catch (e) {
      toast(e.message || 'Could not enable notifications', 'bad');
      en.disabled = false;
    }
  };
}
