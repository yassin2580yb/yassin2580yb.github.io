import { CFG } from './config.js?v=1796911000';

export const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'vamos-auth',
    experimental: { passkey: true },
  },
});

export const state = { session: null, me: null, settings: {}, unread: 0 };

export async function boot() {
  const { data } = await sb.auth.getSession();
  state.session = data.session || null;
  if (state.session) await loadMe();
  return state.session;
}

export async function loadMe() {
  if (!state.session) { state.me = null; return null; }
  const { data, error } = await sb.from('profiles').select('*').eq('id', state.session.user.id).single();
  if (error) { console.warn('profile', error.message); state.me = null; return null; }
  state.me = data;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(friendly(error.message));
  state.session = data.session;
  await loadMe();
  return state.me;
}

export async function signUp(email, password, fullName, phone) {
  const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim(), phone: (phone || '').trim() } } });
  if (error) throw new Error(friendly(error.message));
  if (!data.session) throw new Error('Check your email to confirm your account, then sign in.');
  state.session = data.session;
  await loadMe();
  return state.me;
}

function baseUrl() {
  let p = location.pathname.replace(/index\.html$/, '');
  if (!p.endsWith('/')) p = p.replace(/[^/]*$/, '');
  return location.origin + p;
}

export async function signInWithGoogle() {
  const redirectTo = baseUrl();
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw new Error(friendly(error.message));
}

export const isStandalone = () =>
  (window.navigator.standalone === true) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);

export const passkeySupported = () =>
  window.isSecureContext === true &&
  typeof window.PublicKeyCredential !== 'undefined' &&
  !!(navigator.credentials && navigator.credentials.get && navigator.credentials.create) &&
  typeof sb.auth.signInWithPasskey === 'function';

export async function signInPasskey() {
  try {
    const { data, error } = await sb.auth.signInWithPasskey();
    if (error) throw error;
    state.session = data.session;
    await loadMe();
    return state.me;
  } catch (err) { throw new Error(passkeyMsg(err)); }
}

export async function registerPasskey() {
  try {
    const { data, error } = await sb.auth.registerPasskey();
    if (error) throw error;
    return data;
  } catch (err) { throw new Error(passkeyMsg(err)); }
}

export async function hasPasskey() {
  try {
    const { data, error } = await sb.auth.passkey.list();
    return !error && (data || []).length > 0;
  } catch { return false; }
}

export async function markOnboarded() {
  if (!state.session) return;
  const { error } = await sb.from('profiles').update({ onboarded_at: new Date().toISOString() }).eq('id', state.session.user.id);
  if (error) console.warn('onboard', error.message);
  if (state.me) state.me.onboarded_at = new Date().toISOString();
}

function passkeyMsg(err) {
  const name = (err && err.name) || '';
  const raw = String((err && (err.message || err.error_description)) || err || '').trim();
  const s = raw.toLowerCase();
  try { console.warn('[passkey]', name, raw, 'origin=' + location.origin); } catch {}
  if (name === 'SecurityError' || s.includes('relying party') || s.includes('rpid') || s.includes('rp id') || s.includes('registrable domain'))
    return 'Passkey domain mismatch: this page is ' + location.origin + ' but the passkey domain is not yassin2580yb.github.io.';
  if (name === 'InvalidStateError') return 'This device already has a passkey for that account. Use it, or sign in with your password.';
  if (name === 'NotSupportedError' || s.includes('not supported')) return 'This browser cannot use passkeys. Sign in with your password.';
  if (name === 'NotAllowedError' || s.includes('not allowed') || s.includes('timed out') || s.includes('cancel') || s.includes('abort'))
    return 'Face ID was dismissed or timed out. Tap again, or sign in with your password.';
  if (s.includes('passkey support is disabled') || s.includes('passkeys are disabled')) return 'Passkeys are switched off in the Supabase auth settings.';
  if (s.includes('credential verification failed') || (err && err.code === 'webauthn_verification_failed'))
    return 'This Face ID passkey is not registered with the academy any more. Delete it in your phone Passwords for yassin2580yb.github.io, sign in with your password, then add Face ID again from your profile.';
  if (s.includes('invalid') || s.includes('verif') || s.includes('challenge')) return 'The server rejected the passkey (' + raw.slice(0, 90) + ').';
  return raw ? (name ? name + ': ' : '') + raw.slice(0, 120) : 'Passkey sign-in failed for an unknown reason.';
}

export async function signOut() {
  try { await sb.auth.signOut(); } catch {}
  state.session = null; state.me = null; state.unread = 0;
}

function friendly(m = '') {
  const s = m.toLowerCase();
  if (s.includes('invalid login')) return 'Wrong email or password.';
  if (s.includes('already registered') || s.includes('already been registered')) return 'This email already has an account. Try signing in.';
  if (s.includes('password should be')) return 'Password must be at least 6 characters.';
  if (s.includes('unable to validate email')) return 'That email address does not look right.';
  if (s.includes('rate limit') || s.includes('too many')) return 'Too many attempts. Wait a minute and try again.';
  return m;
}

export async function loadSettings() {
  const { data } = await sb.from('settings').select('key,value');
  const o = {}; (data || []).forEach((r) => { o[r.key] = r.value; });
  state.settings = o; return o;
}
export const setting = (k, dflt = '') => (state.settings[k] ?? dflt);

export async function unreadCount() {
  if (!state.session) return 0;
  const { count } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('read', false);
  state.unread = count || 0;
  return state.unread;
}

export async function rpc(name, args) {
  const { data, error } = await sb.rpc(name, args);
  if (error) throw new Error(friendly(error.message));
  return data;
}
