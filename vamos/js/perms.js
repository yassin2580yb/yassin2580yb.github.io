import { sb, state } from './db.js?v=1796301896';

let perms = new Set();
let loadedFor = null;

export async function loadPerms(force = false) {
  const id = state.session?.user?.id;
  if (!id) { perms = new Set(); loadedFor = null; return perms; }
  if (!force && loadedFor === id) return perms;
  const { data, error } = await sb.rpc('effective_permissions');
  perms = new Set(error ? [] : (data || []));
  loadedFor = id;
  return perms;
}

export const permsReady = () => loadedFor === state.session?.user?.id;
export const can = (p) => (state.me?.role === 'admin' ? true : perms.has(p));
export const canAny = (...ps) => ps.some((p) => can(p));
export const canAll = (...ps) => ps.every((p) => can(p));
export const roleOf = () => state.me?.role || 'player';
export const isAdmin = () => roleOf() === 'admin';
export const isCoach = () => roleOf() === 'coach';
export const isOperations = () => roleOf() === 'operations';
export const isStaffRole = () => ['admin', 'operations', 'coach'].includes(roleOf());
export const myPerms = () => Array.from(perms);
