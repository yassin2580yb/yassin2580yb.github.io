/* First-run steps that sit in front of the waiting list: put the app on the home screen,
   then turn on notifications. Order is install, notifications, sign-up. Both steps can be
   skipped; the switch that turns the whole gate off lives in config.js. */
import { isIOS, standalone } from './ui.js?v=1796858906';
import { INSTALL_SKIPPABLE } from './config.js?v=1796858906';

const KI = 'vamos.install', KN = 'vamos.notif';
const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const put = (k) => { try { localStorage.setItem(k, '1'); } catch (e) {} };
const refresh = () => window.dispatchEvent(new CustomEvent('vamos-refresh'));

export const installDone = () => standalone() || get(KI) === '1';
export const notifDone = () => get(KN) === '1' || typeof Notification === 'undefined' || Notification.permission !== 'default';

export function introStep() {
  if (!installDone()) return 'install';
  if (!notifDone()) return 'notify';
  return null;
}

const SHARE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M12 16V4"/><path d="M8 8l4-4 4 4"/><path d="M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/></svg>';

function frame(kicker, head, sub, card, onSkip) {
  const root = document.createElement('div');
  root.className = 'gate';
  root.innerHTML = `<div class="gate-scrim" aria-hidden="true"></div>
    <div class="gate-in">
      <img class="gate-logo" src="img/logo.png" alt="Vamos">
      <span class="kicker">${kicker}</span>
      <h1 class="disp gate-h">${head}</h1>
      <p class="gate-sub">${sub}</p>
      ${card}
      ${INSTALL_SKIPPABLE && onSkip ? '<button class="gate-skip" id="sk" type="button">Continue in the browser</button>' : ''}
    </div>`;
  const sk = root.querySelector('#sk');
  if (sk) sk.onclick = onSkip;
  window.scrollTo(0, 0);
  return root;
}

export function installScreen() {
  const ios = isIOS();
  const card = ios ? `
      <div class="gate-card">
        <b class="gate-b">Add Vamos to your home screen</b>
        <ol class="gate-steps">
          <li><span>1</span><div>Tap the ${SHARE} Share button in the Safari toolbar.</div></li>
          <li><span>2</span><div>Scroll down and tap <b>Add to Home Screen</b>.</div></li>
          <li><span>3</span><div>Tap <b>Add</b> in the corner.</div></li>
        </ol>
        <button class="btn ghost wide" id="added" type="button">I have added it</button>
        <p class="gate-hint" id="hh"></p>
      </div>`
    : `
      <div class="gate-card">
        <b class="gate-b">One tap on your home screen</b>
        <p class="gate-copy">No store and nothing to download. The academy app sits next to your other apps and opens full screen.</p>
        <button class="btn lime wide" id="do" type="button">Install the app</button>
        <p class="gate-hint" id="hh"></p>
      </div>`;

  const skip = () => { put(KI); refresh(); };
  const root = frame('Step 1 of 2', 'Put Vamos on<br><em>your home screen</em>',
    'Bookings and reminders in one tap. On iPhone, notifications only work once the app is on your home screen.', card, skip);

  const hh = root.querySelector('#hh');
  if (ios) {
    root.querySelector('#added').onclick = () => {
      if (standalone()) { put(KI); refresh(); return; }
      if (hh) hh.textContent = 'Open Vamos from the icon on your home screen and this step will be done.';
    };
  } else {
    const b = root.querySelector('#do');
    b.onclick = async () => {
      const ev = window.__vamosInstall;
      if (!ev) {
        if (hh) hh.textContent = 'Open your browser menu and choose "Add to Home screen".';
        return;
      }
      b.disabled = true; b.textContent = 'Installing…';
      try {
        ev.prompt();
        const choice = await ev.userChoice;
        window.__vamosInstall = null;
        if (choice && choice.outcome === 'accepted') { put(KI); refresh(); return; }
        b.disabled = false; b.textContent = 'Install the app';
        if (hh) hh.textContent = 'You can install any time from your browser menu.';
      } catch (e) {
        b.disabled = false; b.textContent = 'Install the app';
        if (hh) hh.textContent = 'Open your browser menu and choose "Add to Home screen".';
      }
    };
  }
  return root;
}

export function notifyScreen() {
  const needsInstall = isIOS() && !standalone();
  const card = needsInstall ? `
      <div class="gate-card">
        <b class="gate-b">Notifications on iPhone need the home-screen app</b>
        <p class="gate-copy">Open Vamos from your home screen and this step asks for notifications there. Nothing is lost: the waiting list is right after this.</p>
        <button class="btn lime wide" id="go" type="button">Continue</button>
      </div>`
    : `
      <div class="gate-card">
        <b class="gate-b">One message, when the courts open</b>
        <p class="gate-copy">A single message the moment booking opens, and a reminder before your session. Nothing else.</p>
        <button class="btn lime wide" id="perm" type="button">Turn on notifications</button>
        <p class="gate-hint" id="hh"></p>
      </div>`;

  const skip = () => { put(KN); refresh(); };
  const root = frame('Step 2 of 2', 'Never miss<br><em>a court</em>',
    'The academy opens soon. Notifications are how you hear about it first.', card, skip);

  if (needsInstall) {
    root.querySelector('#go').onclick = () => { put(KN); refresh(); };
    return root;
  }
  const b = root.querySelector('#perm');
  const hh = root.querySelector('#hh');
  b.onclick = async () => {
    b.disabled = true; b.textContent = 'Asking…';
    let perm = 'denied';
    try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; }
    put(KN);
    if (perm === 'granted') { refresh(); return; }
    b.disabled = false; b.textContent = 'Continue';
    b.onclick = () => refresh();
    if (hh) hh.textContent = 'Notifications are off. You can turn them on later from your profile.';
  };
  return root;
}
