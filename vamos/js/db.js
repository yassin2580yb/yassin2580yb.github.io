import { CFG } from './config.js';

export const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'vamos-auth' },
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
