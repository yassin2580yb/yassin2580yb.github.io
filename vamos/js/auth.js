import { signIn, signUp, state, signInWithGoogle, signInPasskey, passkeySupported, isStandalone } from './db.js?v=1796246851';
import { esc, icon, go, toast } from './ui.js?v=1796246851';

function art() {
  return `<div class="authart"><img src="img/f3.jpg" alt="">
    <div class="c"><span class="kicker">Vamos Padel Academy</span>
    <div class="disp" style="font-size:52px;margin-top:14px;line-height:.86">CAME FOR PADEL.<br><span class="lime">STAYED FOR<br>THE PEOPLE.</span></div>
    <p class="muted" style="max-width:340px;margin-top:16px;line-height:1.6;font-size:14px">Book sessions, pay with InstaPay and read your coach's notes, all from your phone.</p></div></div>`;
}

const G = `<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2.5 24 .5 14.6.5 6.5 5.9 2.6 13.7l7.8 6.1C12.3 13.7 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.2 7-17.6z"/><path fill="#FBBC05" d="M10.4 28.2a14.5 14.5 0 0 1 0-8.4l-7.8-6.1a23.9 23.9 0 0 0 0 20.6l7.8-6.1z"/><path fill="#34A853" d="M24 47.5c6.2 0 11.5-2.1 15.5-5.6l-7.6-5.9c-2.1 1.4-4.8 2.3-7.9 2.3-6.4 0-11.7-4.2-13.6-10.1l-7.8 6.1C6.5 42.1 14.6 47.5 24 47.5z"/></svg>`;

function socialBlock() {
  const pk = passkeySupported();
  const standalone = isStandalone();
  return `<div class="socials">
    <button class="btn ghost wide social" id="gbtn">${G}<span>Continue with Google</span></button>
    ${pk && !standalone ? `<button class="btn ghost wide social" id="pkbtn"><span class="pki">◎</span><span>Sign in with Face ID</span></button>` : ''}
    ${pk && standalone ? `<p class="pknote">Face ID sign-in works in Safari. In this home-screen app, sign in with Google or your email.</p>` : ''}
    <div class="or"><span>or use your email</span></div>
  </div>`;
}

export function login(params) {
  const root = document.createElement('div');
  root.className = 'authwrap';
  root.innerHTML = `${art()}
    <div class="authform"><div class="authbox">
      <img class="logo" src="img/logo.png" alt="Vamos">
      <h1>Welcome back</h1>
      <p class="sub">Sign in to book, pay and track your progress.</p>
      ${socialBlock()}
      <form id="f">
        <label class="field"><span>Email</span><input class="inp" id="em" type="email" autocomplete="email" required placeholder="you@email.com"></label>
        <label class="field"><span>Password</span><input class="inp" id="pw" type="password" autocomplete="current-password" required placeholder="••••••••"></label>
        <p class="err" id="er"></p>
        <button class="btn lime wide" type="submit" id="sb">Sign in</button>
      </form>
      <p class="alt">New here? <a href="#/signup">Create an account</a></p>
      <p class="alt" style="margin-top:8px"><a href="#" id="fp" class="tiny" style="color:var(--dim)">Forgot your password?</a></p>
      <p class="alt" style="margin-top:22px"><a href="#/" style="color:var(--dim)">← Back to the academy</a></p>
    </div></div>`;

  const f = root.querySelector('#f');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = root.querySelector('#sb'), er = root.querySelector('#er');
    btn.disabled = true; btn.textContent = 'Signing in…'; er.textContent = '';
    try {
      const me = await signIn(root.querySelector('#em').value, root.querySelector('#pw').value);
      const next = params?.get('next');
      const dest = next || (me?.role === 'admin' || me?.role === 'coach' ? '/staff' : '/app');
      location.hash = '#' + dest;
      window.dispatchEvent(new CustomEvent('vamos-auth'));
    } catch (err) {
      er.textContent = err.message;
      btn.disabled = false; btn.textContent = 'Sign in';
    }
  };
  const gb = root.querySelector('#gbtn');
  gb.onclick = async () => {
    gb.disabled = true;
    try { await signInWithGoogle(); }
    catch (err) { toast(err.message || 'Google sign-in did not start', 'bad'); gb.disabled = false; }
  };
  const pkb = root.querySelector('#pkbtn');
  if (pkb) pkb.onclick = async () => {
    pkb.disabled = true;
    try {
      await signInPasskey();
      const next = params?.get('next');
      const dest = next || destFor();
      location.hash = '#' + dest;
      window.dispatchEvent(new CustomEvent('vamos-auth'));
    } catch (err) {
      toast(err.message, 'bad');
      pkb.disabled = false;
    }
  };

  root.querySelector('#fp').onclick = async (e) => {
    e.preventDefault();
    const em = root.querySelector('#em').value.trim();
    if (!em) return toast('Type your email first, then tap again', 'bad');
    const { error } = await (await import('./db.js?v=1796246851')).sb.auth.resetPasswordForEmail(em);
    toast(error ? error.message : 'If that email has an account, a reset link is on its way.', error ? 'bad' : 'good');
  };
  return root;
}

export function signup() {
  const root = document.createElement('div');
  root.className = 'authwrap';
  root.innerHTML = `${art()}
    <div class="authform"><div class="authbox">
      <img class="logo" src="img/logo.png" alt="Vamos">
      <h1>Join the academy</h1>
      <p class="sub">Create your account. The academy approves new players, usually the same day.</p>
      <button class="btn ghost wide social" id="gbtn" style="margin-bottom:16px">${G}<span>Sign up with Google</span></button>
      <div class="or" style="margin-bottom:16px"><span>or with your details</span></div>
      <form id="f">
        <label class="field"><span>Full name</span><input class="inp" id="nm" required autocomplete="name" placeholder="Your name"></label>
        <label class="field"><span>Email</span><input class="inp" id="em" type="email" required autocomplete="email" placeholder="you@email.com"></label>
        <label class="field"><span>Phone</span><input class="inp" id="ph" type="tel" required autocomplete="tel" inputmode="tel" placeholder="01xxxxxxxxx"></label>
        <label class="field"><span>Password</span><input class="inp" id="pw" type="password" required minlength="6" autocomplete="new-password" placeholder="At least 6 characters"></label>
        <p class="err" id="er"></p>
        <button class="btn lime wide" type="submit" id="sb">Create account</button>
      </form>
      <p class="alt">Already have an account? <a href="#/login">Sign in</a></p>
      <p class="alt" style="margin-top:22px"><a href="#/" style="color:var(--dim)">← Back to the academy</a></p>
    </div></div>`;

  const gb2 = root.querySelector('#gbtn');
  gb2.onclick = async () => {
    gb2.disabled = true;
    try { await signInWithGoogle(); }
    catch (err) { toast(err.message || 'Google sign-in did not start', 'bad'); gb2.disabled = false; }
  };

  root.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const btn = root.querySelector('#sb'), er = root.querySelector('#er');
    btn.disabled = true; btn.textContent = 'Creating…'; er.textContent = '';
    try {
      const me = await signUp(root.querySelector('#em').value, root.querySelector('#pw').value, root.querySelector('#nm').value, root.querySelector('#ph').value);
      window.dispatchEvent(new CustomEvent('vamos-auth'));
      location.hash = me?.role === 'admin' ? '#/staff' : '#/app';
    } catch (err) {
      er.textContent = err.message;
      btn.disabled = false; btn.textContent = 'Create account';
    }
  };
  return root;
}

export function pending() {
  const root = document.createElement('div');
  root.className = 'authwrap';
  root.innerHTML = `${art()}
    <div class="authform"><div class="authbox">
      <img class="logo" src="img/logo.png" alt="Vamos">
      <h1>Almost in</h1>
      <p class="sub" style="margin-bottom:18px">Your account is created, ${esc((state.me?.full_name || '').split(' ')[0] || '')}. The academy reviews new players before their first session.</p>
      <div class="card" style="padding:18px">
        <div class="row" style="gap:12px"><span style="color:var(--lime)">${icon('clock', 20)}</span><div><b style="font-size:14px">Waiting for approval</b><div class="small muted" style="margin-top:2px">You'll get a notification the moment you're approved. Usually the same day.</div></div></div>
      </div>
      <div class="row" style="gap:10px;margin-top:18px">
        <button class="btn ghost grow" id="reload">Check again</button>
        <button class="btn ghost" id="out">Sign out</button>
      </div>
      <p class="alt" style="margin-top:18px"><a href="#/" style="color:var(--dim)">← Back to the academy</a></p>
    </div></div>`;
  root.querySelector('#reload').onclick = () => window.dispatchEvent(new CustomEvent('vamos-auth'));
  root.querySelector('#out').onclick = async () => { await (await import('./db.js?v=1796246851')).signOut(); go('#/'); };
  return root;
}


function destFor() {
  if (state.me?.must_change_password) return '/set-password';
  return ['admin', 'operations', 'coach'].includes(state.me?.role) ? '/staff' : '/app';
}

export function setPasswordPage() {
  const root = document.createElement('div');
  root.className = 'authwrap';
  root.innerHTML = `<div class="authform"><div class="authbox">
    <img class="logo" src="img/logo.png" alt="Vamos">
    <h1>Set your password</h1>
    <p class="sub">Pick a password only you know, at least 8 characters. You will use it to sign in from now on.</p>
    <form id="f">
      <label class="field"><span>New password</span><input class="inp" id="p1" type="password" autocomplete="new-password" required minlength="8" placeholder="••••••••"></label>
      <label class="field"><span>Repeat it</span><input class="inp" id="p2" type="password" autocomplete="new-password" required minlength="8" placeholder="••••••••"></label>
      <p class="err" id="er"></p>
      <button class="btn lime wide" type="submit" id="sb">Save and continue</button>
    </form>
    <p class="alt" style="margin-top:18px"><a href="#" id="skip" style="color:var(--dim)">I will do it later</a></p>
  </div></div>`;
  const er = root.querySelector('#er');
  root.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const p1 = root.querySelector('#p1').value, p2 = root.querySelector('#p2').value;
    er.textContent = '';
    if (p1.length < 8) { er.textContent = 'Use at least 8 characters.'; return; }
    if (p1 !== p2) { er.textContent = 'The two passwords do not match.'; return; }
    const btn = root.querySelector('#sb'); btn.disabled = true;
    try {
      const { sb } = await import('./db.js?v=1796246851');
      const { error } = await sb.rpc('set_my_password', { p_password: p1 });
      if (error) throw error;
      if (state.me) state.me.must_change_password = false;
      toast('Password saved', 'good');
      location.hash = '#' + destFor();
    } catch (err) {
      er.textContent = err.message || 'Could not save the password';
      btn.disabled = false;
    }
  };
  root.querySelector('#skip').onclick = (e) => { e.preventDefault(); location.hash = '#/'; };
  return root;
}
