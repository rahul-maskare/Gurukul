import { API_URL } from './config.js';
export async function api(action, body = {}) {
  const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...body, action, token: sessionStorage.token }) });
  const out = await res.json();
  if (!out.ok) throw new Error(out.error);
  return out.data;
}
