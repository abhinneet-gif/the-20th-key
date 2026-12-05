// Authenticated calls to the game Worker. The browser never decides coins, levels or answers.

import { CONFIG } from './config.js';
import { auth, getAppCheckToken } from './firebase-config.js';

export class ApiError extends Error {
  constructor(code, message, status, extra = {}) {
    super(message);
    this.code = code;
    this.status = status;
    Object.assign(this, extra);
  }
}

let serverOffsetMs = 0;
/** Server time estimate, so countdowns do not trust a wrong device clock. */
export const serverNow = () => Date.now() + serverOffsetMs;

async function send(path, { method = 'GET', body, authed = true, forceRefresh = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authed) {
    const user = auth.currentUser;
    if (!user) throw new ApiError('UNAUTHENTICATED', 'Sign in to continue.', 401);
    headers.Authorization = `Bearer ${await user.getIdToken(forceRefresh)}`;
  }
  const ac = await getAppCheckToken();
  if (ac) headers['X-Firebase-AppCheck'] = ac;

  let res;
  try {
    res = await fetch(`${CONFIG.apiBase}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('NETWORK', 'The path to the jungle is lost. Check your connection.', 0);
  }
  let data = null;
  try { data = await res.json(); } catch { /* fallthrough */ }
  if (!res.ok || !data || data.ok === false) {
    const e = (data && data.error) || {};
    throw new ApiError(e.code || 'HTTP_' + res.status, e.message || 'Something went wrong. Try again.', res.status, e);
  }
  if (typeof data.serverTimeMs === 'number') serverOffsetMs = data.serverTimeMs - Date.now();
  return data;
}

export async function api(path, opts = {}) {
  try {
    return await send(path, opts);
  } catch (e) {
    // A token may have just expired or the email may have just been verified: refresh once.
    if (e.code === 'UNAUTHENTICATED' && opts.authed !== false && auth.currentUser && !opts.forceRefresh) {
      return send(path, { ...opts, forceRefresh: true });
    }
    throw e;
  }
}

export const Api = {
  state: () => api('/v1/state'),
  register: (payload) => api('/v1/register', { method: 'POST', body: payload }),
  checkName: (name) => api('/v1/names/check', { method: 'POST', body: { name }, authed: false }),
  coinHistory: (limit = 20) => api(`/v1/coins/history?limit=${limit}`),
  changeAvatar: (avatarId) => api('/v1/avatar', { method: 'POST', body: { avatarId } }),
};
