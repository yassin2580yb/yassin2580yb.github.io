import { CFG } from './config.js?v=1796247369';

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
  typeof window.PublicKeyCredential !== 'undefined' && !!(navigator.credentials && navigator.credentials.get) && typeof sb.auth.signInWithPasskey === 'function';

export async function signInPasskey() {
  const { data, error } = await sb.auth.signInWithPasskey();
  if (error) throw new Error(passkeyMsg(error.message));
  state.session = data.session;
  await loadMe();
  return state.me;
}

export async function registerPasskey() {
  const { data, error } = await sb.auth.registerPasskey();
  if (error) throw new Error(passkeyMsg(error.message));
  return data;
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

function passkeyMsg(m = '') {
  const s = m.toLowerCase();
  if (s.includes('passkeys are disabled') || s.includes('passkey support is disabled')) return 'Passkeys are not switched on for this academy yet. Sign in with your password.';
  if (s.includes('cancel') || s.includes('abort') || s.includes('not allowed')) return 'No passkey was used. You can still sign in with your password.';
  if (s.includes('not supported')) return 'This browser cannot use passkeys. Sign in with your password instead.';
  return m;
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
