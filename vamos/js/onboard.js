import { state, markOnboarded, passkeySupported, registerPasskey } from './db.js?v=1796383600';
import { esc, icon, go, toast, isIOS, standalone } from './ui.js?v=1796383600';
import { enable as enablePush, pushState } from './push.js?v=1796383600';

// Android install prompt can fire before any user gesture; keep it for later.
let bip = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); bip = e; });
window.addEventListener('appinstalled', () => { bip = null; });

const isAndroid = () => /Android/i.test(navigator.userAgent);
const isSafari = () => isIOS() && /Safari/i.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(navigator.userAgent);

function shareGlyph() {
  return `<span class="glyph"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></span>`;
}
function dotsGlyph() {
  return `<span class="glyph"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></span>`;
}
function menuGlyph() {
  return `<span class="glyph"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></span>`;
}

function a2hsStep() {
  if (standalone()) {
    return {
      id: 'a2hs', title: 'You are on the Home Screen', done: true,
      body: `<p class="muted">Vamos is running as an app on this phone. Notifications work from here.</p>`,
      primary: 'Continue',
    };
  }
  if (isIOS() && isSafari()) {
    return {
      id: 'a2hs',
      title: 'Add Vamos to your Home Screen',
      body: `<p class="muted">On iPhone, notifications only work once Vamos sits on your Home Screen as an app. It takes ten seconds.</p>
        <ol class="onb-steps">
          <li>${shareGlyph()}<div><b>Tap Share</b><span>The square with the arrow, in Safari's bottom bar.</span></div></li>
          <li>${dotsGlyph()}<div><b>Scroll and tap “Add to Home Screen”</b><span>It is in the list under the share sheet.</span></div></li>
          <li><span class="glyph">${icon('check', 20)}</span><div><b>Tap Add</b><span>Then open Vamos from your Home Screen.</span></div></li>
        </ol>`,
      primary: 'I added it, continue',
      secondary: 'Later',
    };
  }
  if (isIOS()) {
    return {
      id: 'a2hs',
      title: 'Open Vamos in Safari to install it',
      body: `<p class="muted">This browser on iPhone cannot install apps. Open this page in Safari, then use Share → Add to Home Screen.</p>
        <div class="onb-tip">${dotsGlyph()}<div><b>Tap the ••• menu, then “Open in Safari”</b></div></div>`,
      primary: 'Continue anyway',
      secondary: 'Later',
    };
  }
  if (isAndroid()) {
    return {
      id: 'a2hs',
      title: 'Add Vamos to your Home Screen',
      body: `<p class="muted">Install Vamos so it opens like an app and can send you notifications.</p>
        ${bip ? `<p class="muted tiny">Tap the button and confirm.</p>` : `<div class="onb-tip">${menuGlyph()}<div><b>Open the browser menu (⋮)</b><span>Then tap “Install app” or “Add to Home screen”.</span></div></div>`}`,
      primary: bip ? 'Install Vamos' : 'Continue',
      secondary: 'Later',
      action: bip ? 'install' : null,
    };
  }
  return {
    id: 'a2hs',
    title: 'Install Vamos on your computer',
    body: `<p class="muted">In Chrome or Edge, click the install icon at the right of the address bar to open Vamos in its own window.</p>`,
    primary: 'Continue',
  };
}

function notifStep() {
  const iosBlocked = isIOS() && !standalone();
  return {
    id: 'notif',
    title: 'Turn on notifications',
    body: `<p class="muted">This is how the academy reaches you: session confirmed, session in an hour, payment received, your coach's evaluation.</p>
      <div class="onb-list">
        <div>${icon('check', 16)}<span>Booking confirmed or cancelled</span></div>
        <div>${icon('check', 16)}<span>Reminder an hour before your session</span></div>
        <div>${icon('check', 16)}<span>Payment received and balance updated</span></div>
        <div>${icon('check', 16)}<span>New evaluation from your coach</span></div>
      </div>
      ${iosBlocked ? `<div class="onb-warn">On iPhone, notifications need Vamos on your Home Screen first. Open Vamos from your Home Screen once, and it will ask you there.</div>` : ''}`,
    primary: iosBlocked ? 'Got it, continue' : 'Turn on notifications',
    secondary: iosBlocked ? null : 'Not now',
    action: iosBlocked ? null : 'push',
  };
}

function passkeyStep() {
  return {
    id: 'passkey',
    title: 'Skip the password next time',
    body: `<p class="muted">Save a passkey and you sign in with Face ID or your fingerprint, no password to remember. Your password keeps working as a backup.</p>
      <div class="onb-list">
        <div>${icon('check', 16)}<span>Works on this phone and on your laptop</span></div>
        <div>${icon('check', 16)}<span>Nothing to remember, nothing to leak</span></div>
      </div>`,
    primary: 'Use Face ID / fingerprint',
    secondary: 'Not now',
    action: 'passkey',
  };
}

export function welcome() {
  const root = document.createElement('div');
  root.className = 'onb';
  const steps = [];
  if (!standalone()) steps.push(a2hsStep());
  steps.push(notifStep());
  if (passkeySupported()) steps.push(passkeyStep());
  steps.push({
    id: 'done',
    title: 'You are in',
    body: `<p class="muted">Your academy is on your phone now. Book a slot, pay with InstaPay, and read what your coach says after each session.</p>`,
    primary: 'Go to my academy',
  });

  let i = 0;
  const first = (state.me?.full_name || '').split(' ')[0];

  function paint() {
    const s = steps[i];
    root.innerHTML = `
      <div class="onb-top">
        <img src="img/logo.png" alt="Vamos">
        <div class="onb-prog">${steps.map((_, k) => `<span class="${k <= i ? 'on' : ''}"></span>`).join('')}</div>
        <button class="onb-skip" id="skip">Skip</button>
      </div>
      <div class="onb-body">
        <div class="onb-count">${i + 1} of ${steps.length}${first ? ' · ' + esc(first) : ''}</div>
        <h1 class="disp">${s.title}</h1>
        ${s.body}
      </div>
      <div class="onb-foot">
        <button class="btn lime wide" id="go">${s.primary}</button>
        ${s.secondary ? `<button class="btn ghost wide" id="later" style="margin-top:10px">${s.secondary}</button>` : ''}
      </div>`;

    root.querySelector('#skip').onclick = finish;
    const gb = root.querySelector('#go');
    gb.onclick = async () => {
      if (s.action === 'push') {
        gb.disabled = true; gb.textContent = 'Turning on…';
        try {
          await enablePush();
          next();
        } catch (err) {
          toast(err.message || 'Could not turn on notifications', 'bad');
          gb.disabled = false; gb.textContent = s.primary;
        }
        return;
      }
      if (s.action === 'passkey') {
        gb.disabled = true; gb.textContent = 'Waiting for Face ID…';
        try {
          await registerPasskey();
          toast('Passkey saved', 'good');
          next();
        } catch (err) {
          toast(err.message || 'Passkey was not saved', 'bad');
          gb.disabled = false; gb.textContent = s.primary;
        }
        return;
      }
      if (s.action === 'install' && bip) {
        try {
          bip.prompt();
          const res = await bip.userChoice;
          bip = null;
          if (res && res.outcome === 'accepted') { next(); return; }
        } catch {}
        next();
        return;
      }
      next();
    };
    const later = root.querySelector('#later');
    if (later) later.onclick = next;
  }

  function next() {
    if (i >= steps.length - 1) return finish();
    i += 1;
    paint();
  }

  async function finish() {
    await markOnboarded();
    go(state.me?.role === 'admin' || state.me?.role === 'coach' ? '#/staff' : '#/app');
    window.dispatchEvent(new CustomEvent('vamos-auth'));
  }

  paint();
  return root;
}
