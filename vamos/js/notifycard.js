import { pushState, enable, register } from './push.js?v=1796840303';
import { esc, icon, openModal, isIOS, standalone, toast } from './ui.js?v=1796840303';
import { state } from './db.js?v=1796840303';

/* The card is deliberately not dismissible. It stays on the dashboard on every
   sign-in until notifications are actually set up for this person: permission
   granted AND a push token stored for their account. Only then does it stop. */
export function shouldShow() {
  if (!state.session) return false;
  const granted = pushState.permission === 'granted' ||
    (typeof Notification !== 'undefined' && Notification.permission === 'granted');
  if (!granted) return true;                                  // not enabled yet: keep asking
  if (pushState.token) return false;                          // set up on this device
  if (!pushState.statusLoaded) return false;                   // wait for the account check, no flash
  return !pushState.hasToken;                                 // set up on another device
}

export function notifyCardHTML() {
  if (!shouldShow()) return '';
  const iosTab = isIOS() && !standalone();
  const grantedNoToken = pushState.permission === 'granted';
  const denied = !grantedNoToken && pushState.permission === 'denied';
  const unsupported = !pushState.supported && !iosTab;
  const title = iosTab
    ? 'Turn on notifications'
    : grantedNoToken
      ? 'Finish turning on notifications'
      : denied
        ? 'Notifications are blocked'
        : unsupported
          ? 'Notifications are not available here'
          : 'Turn on notifications';
  const line = iosTab
    ? 'iPhone only shows notifications for Vamos when it is opened from your Home Screen. Add it once, then enable notifications inside the app.'
    : grantedNoToken
      ? 'Your browser allows notifications but this device is not registered yet. Tap below to finish.'
      : denied
        ? 'Your browser is blocking notifications for this site. Allow them in the browser settings for yassin2580yb.github.io, then come back.'
        : unsupported
          ? 'This browser cannot show notifications. On iPhone, add Vamos to your Home Screen and open it from the icon. On a computer, use Chrome, Edge or Firefox.'
          : 'New bookings, confirmed payments and session reminders reach you even when the app is closed.';
  const label = iosTab ? 'Show me how' : grantedNoToken ? 'Try again' : 'Enable notifications';
  return `<div class="card" id="notify-card" style="margin-bottom:16px;display:flex;gap:14px;align-items:flex-start;border-color:rgba(88,168,200,.28);background:linear-gradient(180deg,rgba(88,168,200,.07),rgba(88,168,200,.02))">
    <span style="width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(88,168,200,.14);color:var(--accent);flex:none">${icon('bell', 18)}</span>
    <div class="grow"><b style="font-size:14.5px">${esc(title)}</b>
      <p class="small muted" style="margin:4px 0 0;line-height:1.5">${esc(line)}</p>
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn xs lime" id="n-enable">${esc(label)}</button></div></div></div>`;
}

export function wireNotifyCard(node, after) {
  const card = node.querySelector('#notify-card');
  if (!card) return;
  const en = node.querySelector('#n-enable');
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
      card.remove();
      after && after();
    } catch (e) {
      toast(e.message || 'Could not enable notifications', 'bad');
      en.disabled = false;
    }
  };
}
