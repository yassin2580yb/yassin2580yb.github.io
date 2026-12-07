import { CFG } from './config.js?v=1796916001';
import { sb, state, rpc } from './db.js?v=1796916001';
import { toast, isIOS, standalone } from './ui.js?v=1796916001';

const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
let msgApi = null;
let reg = null;

export const pushState = { supported: false, permission: 'default', token: null, busy: false, statusLoaded: false, hasToken: false };

export function platform() {
  const ua = navigator.userAgent;
  if (isIOS()) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'web';
}

async function swReg() {
  if (reg) return reg;
  reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
  return reg;
}

async function firebase() {
  if (msgApi) return msgApi;
  const { initializeApp, getApps } = await import(FB + 'firebase-app.js');
  const m = await import(FB + 'firebase-messaging.js');
  const app = getApps().length ? getApps()[0] : initializeApp(CFG.FIREBASE);
  msgApi = { app, ...m };
  return msgApi;
}

export async function detect() {
  pushState.permission = typeof Notification !== 'undefined' ? Notification.permission : 'denied';
  try {
    const m = await firebase();
    pushState.supported = await m.isSupported();
  } catch (e) {
    pushState.supported = false;
  }
  // is a token already stored for this account? (any device)
  try {
    const uid = state.session?.user?.id;
    if (uid) {
      const { data } = await sb.from('user_push_subscriptions').select('id').eq('user_id', uid).limit(1);
      pushState.hasToken = !!(data && data.length);
    }
  } catch (e) { console.warn('push status', e.message); }
  if (pushState.permission === 'granted' && pushState.supported) {
    // refresh the token quietly so a rotated token stays valid
    try { await register(true); } catch (e) { console.warn('push refresh', e.message); }
  }
  pushState.statusLoaded = true;
  // the card is decided from server truth, so repaint once we know
  try { window.dispatchEvent(new CustomEvent('vamos-refresh')); } catch (e) {}
  return pushState;
}

export async function register(quiet = false) {
  const m = await firebase();
  const registration = await swReg();
  await navigator.serviceWorker.ready;
  const token = await m.getToken(m.getMessaging(m.app), {
    vapidKey: CFG.VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
  if (!token) throw new Error('Could not create a notification token on this device.');
  // only count as registered once the server actually stored it
  await rpc('register_push_token', { p_token: token, p_platform: platform(), p_ua: navigator.userAgent });
  pushState.token = token;
  if (!quiet) toast('Notifications enabled on this device', 'good');
  return token;
}

export async function enable() {
  if (pushState.busy) return;
  pushState.busy = true;
  try {
    if (isIOS() && !standalone()) {
      throw new Error('On iPhone, add Vamos to your Home Screen first, then open it from there and enable notifications.');
    }
    if (typeof Notification === 'undefined') throw new Error('This browser cannot show notifications.');
    // must start inside the tap gesture on Safari
    const req = Notification.requestPermission();
    const m = await firebase();
    const ok = await m.isSupported();
    if (!ok) throw new Error('This browser does not support web push.');
    const perm = await req;
    pushState.permission = perm;
    if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Notifications are blocked for this site. Enable them in your browser settings, then try again.' : 'Notification permission was not granted.');
    await register();
    return true;
  } finally {
    pushState.busy = false;
  }
}

export async function disable() {
  try {
    const m = await firebase();
    if (pushState.token) { try { await m.deleteToken(m.getMessaging(m.app)); } catch {} }
    if (pushState.token) await rpc('unregister_push_token', { p_token: pushState.token });
    pushState.token = null;
    toast('Notifications turned off on this device');
  } catch (e) { toast(e.message || 'Could not turn notifications off', 'bad'); }
}

export async function foreground() {
  try {
    const m = await firebase();
    m.onMessage(m.getMessaging(m.app), (payload) => {
      const d = payload.data || {};
      toast((d.title || 'Vamos') + (d.body ? ' · ' + d.body : ''));
      window.dispatchEvent(new CustomEvent('vamos-push', { detail: d }));
    });
  } catch (e) { console.warn('fg messaging', e.message); }
}

navigator.serviceWorker?.addEventListener?.('message', () => {});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'vamos-open' && e.data.link) {
      const l = String(e.data.link);
      location.hash = l.startsWith('#') ? l.slice(1) : l;
    }
  });
}
