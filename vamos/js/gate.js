/* Waiting-list gate. While WAITLIST_GATE is true in config.js, the whole app sits behind this
   screen: people can only put their name down. The small Admin button at the bottom asks for
   one password and goes straight into the dashboard. Flip the switch in config.js to open the app. */
import { esc, icon, toast } from './ui.js?v=1796858906';
import { signUp, signOut, signInWithGoogle } from './db.js?v=1796858906';
import { GATE_PASSWORD } from './config.js?v=1796858906';

const KEY = 'vamos.gate';
const LIST = 'vamos.gate.list';
export const gateUnlocked = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
export const unlockGate = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };
export const lockGate = () => { try { localStorage.removeItem(KEY); } catch (e) {} };

export function gateScreen() {
  const root = document.createElement('div');
  root.className = 'gate';
  root.innerHTML = `
    <div class="gate-scrim" aria-hidden="true"></div>
    <div class="gate-in">
      <img class="gate-logo" src="img/logo.png" alt="Vamos">
      <span class="kicker">Opening soon</span>
      <h1 class="disp gate-h">The courts are<br><em>almost ready</em></h1>
      <p class="gate-sub">Vamos padel academy opens its doors soon. Put your name down now and you are first in line for a slot.</p>

      <button class="btn ghost wide gate-g" type="button" id="gog"><svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-2.8-.4-4H24v7.6h12c-.2 2-1.5 5-4.4 7l6.7 5.2c4-3.7 6.8-9.1 6.8-15.8z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-6.9-5.4c-1.9 1.3-4.4 2.2-7.6 2.2-5.8 0-10.7-3.8-12.5-9.1l-7.2 5.5C8 41.2 15.4 46 24 46z"/><path fill="#FBBC05" d="M11.5 28.4c-.5-1.4-.7-2.9-.7-4.4s.3-3 .7-4.4l-7.2-5.6C2.8 17.1 2 20.4 2 24s.8 6.9 2.3 10z"/><path fill="#EA4335" d="M24 9.5c4.1 0 6.9 1.8 8.5 3.3l6.2-6C35 3.2 29.9 1 24 1 15.4 1 8 5.8 4.3 14l7.2 5.6C13.3 13.3 18.2 9.5 24 9.5z"/></svg>Continue with Google</button>
      <div class="gate-or"><span>or with your email</span></div>

      <form class="gate-card" id="gf" autocomplete="on">
        <label class="field"><span>Your name</span><input class="inp" id="nm" required autocomplete="name" placeholder="Full name"></label>
        <label class="field"><span>Phone</span><input class="inp" id="ph" type="tel" inputmode="tel" required autocomplete="tel" placeholder="01xxxxxxxxx"></label>
        <label class="field"><span>Email</span><input class="inp" id="em" type="email" required autocomplete="email" placeholder="you@email.com"></label>
        <label class="field"><span>Password</span><input class="inp" id="pw" type="password" required minlength="6" autocomplete="new-password" placeholder="At least 6 characters"></label>
        <p class="err" id="er"></p>
        <button class="btn lime wide" type="submit" id="sb">Save my place</button>
      </form>
      <p class="gate-note">Nothing to pay now. We message you the moment booking opens.</p>

      <button class="gate-admin" id="adm" type="button">Admin</button>
    </div>`;

  const done = (name) => {
    const first = String(name || '').trim().split(/\s+/)[0] || 'you';
    try { localStorage.setItem(LIST, first); } catch (e) {}
    root.querySelector('.gate-card').outerHTML = `
      <div class="gate-card gate-done">
        <div class="gate-tick">${icon('check', 22) || '✓'}</div>
        <b>You are on the list, ${esc(first)}</b>
        <p>We saved your place. Keep an eye on your phone: the academy messages you as soon as the courts open.</p>
      </div>`;
    // a saved place means no second route in: the Google button and the divider go with the form
    root.querySelectorAll('.gate-g,.gate-or').forEach(n => n.remove());
    const note = root.querySelector('.gate-note');
    if (note) note.textContent = 'One place per person. Ask a friend to sign up from their own phone.';
  };

  const wireAdmin = () => {
      root.querySelector('#adm').onclick = () => {
      const m = document.createElement('div');
      m.className = 'gate-modal';
      m.innerHTML = `
        <form class="gate-card" id="af">
          <b style="font-size:15px">Admin</b>
          <label class="field" style="margin-top:10px"><span>Password</span><input class="inp" id="ap" type="password" autocomplete="current-password" placeholder="Password"></label>
          <p class="err" id="ae"></p>
          <div class="row" style="gap:8px;margin-top:4px">
            <button class="btn ghost grow" type="button" id="ac">Cancel</button>
            <button class="btn lime grow" type="submit" id="ao">Unlock</button>
          </div>
        </form>`;
      root.appendChild(m);
      const close = () => m.remove();
      m.querySelector('#ac').onclick = close;
      m.querySelector('#ap').focus();
      m.querySelector('#af').onsubmit = async (e) => {
        e.preventDefault();
        const pw = m.querySelector('#ap').value;
        const ae = m.querySelector('#ae'); const ao = m.querySelector('#ao');
        if (pw !== GATE_PASSWORD) { ae.textContent = 'Wrong password'; return; }
        // the password only lifts the curtain: the app then asks for a normal sign-in
        unlockGate();
        close();
        location.hash = '#/login';
        window.dispatchEvent(new CustomEvent('vamos-refresh'));
      };
    };
  };

  // already on the list: the form never comes back for this phone
  let saved = null;
  try { saved = localStorage.getItem(LIST); } catch (e) {}
  if (saved) { done(saved); wireAdmin(); return root; }

  root.querySelector('#gog').onclick = async () => {
    const g = root.querySelector('#gog'); const er = root.querySelector('#er');
    g.disabled = true; er.textContent = '';
    try { await signInWithGoogle(); }
    catch (err) { g.disabled = false; er.textContent = err.message || 'Could not open Google'; }
  };

  // back from Google: the account exists, so the gate shows the saved-place card instead of the form
  let justDone = null;
  try { justDone = sessionStorage.getItem('vamos.gate.done'); sessionStorage.removeItem('vamos.gate.done'); } catch (e) {}
  if (justDone) { done(justDone === '1' ? '' : justDone); wireAdmin(); return root; }

  root.querySelector('#gf').onsubmit = async (e) => {
    e.preventDefault();
    const btn = root.querySelector('#sb'); const er = root.querySelector('#er');
    const nm = root.querySelector('#nm').value.trim();
    const ph = root.querySelector('#ph').value.trim();
    const em = root.querySelector('#em').value.trim();
    const pw = root.querySelector('#pw').value;
    btn.disabled = true; btn.textContent = 'Saving…'; er.textContent = '';
    try {
      await signUp(em, pw, nm, ph);
      // the gate gives no access: close the session straight away
      try { await signOut(); } catch (err) {}
      done(nm);
    } catch (err) {
      // the account can still be created while the session is withheld (email confirmation on):
      // that is still a saved place, so say so instead of showing a scary error
      if (/confirm your account/i.test(err.message || '')) { done(nm); return; }
      er.textContent = err.message || 'Could not save your place';
      btn.disabled = false; btn.textContent = 'Save my place';
    }
  };

  wireAdmin();

  return root;
}
