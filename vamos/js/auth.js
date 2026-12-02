import { signIn, signUp, state } from './db.js';
import { esc, icon, go, toast } from './ui.js';

function art() {
  return `<div class="authart"><img src="img/f3.jpg" alt="">
    <div class="c"><span class="kicker">Vamos Padel Academy</span>
    <div class="disp" style="font-size:52px;margin-top:14px;line-height:.86">CAME FOR PADEL.<br><span class="lime">STAYED FOR<br>THE PEOPLE.</span></div>
    <p class="muted" style="max-width:340px;margin-top:16px;line-height:1.6;font-size:14px">Book sessions, pay with InstaPay and read your coach's notes, all from your phone.</p></div></div>`;
}

export function login(params) {
  const root = document.createElement('div');
  root.className = 'authwrap';
  root.innerHTML = `${art()}
    <div class="authform"><div class="authbox">
      <img class="logo" src="img/logo.png" alt="Vamos">
      <h1>Welcome back</h1>
      <p class="sub">Sign in to book, pay and track your progress.</p>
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
  root.querySelector('#fp').onclick = async (e) => {
    e.preventDefault();
    const em = root.querySelector('#em').value.trim();
    if (!em) return toast('Type your email first, then tap again', 'bad');
    const { error } = await (await import('./db.js')).sb.auth.resetPasswordForEmail(em);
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
  root.querySelector('#out').onclick = async () => { await (await import('./db.js')).signOut(); go('#/'); };
  return root;
}
