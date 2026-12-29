export const getToken = () => localStorage.getItem('token');
export const setToken = (t) => (t ? localStorage.setItem('token', t) : localStorage.removeItem('token'));

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(getToken() ? { Authorization: 'Bearer ' + getToken() } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // An expired or suspended session logs the user out instead of failing on every page
    const expired = getToken() && ((res.status === 401 && /token|User not found|Authentication/i.test(data.error || '')) || (res.status === 403 && data.error === 'Account suspended'));
    if (expired) window.dispatchEvent(new Event('session-expired'));
    const error = new Error(data.error || (res.status === 429 ? 'Too many attempts, please wait a few minutes' : 'Request failed'));
    error.status = res.status;
    throw error;
  }
  return data;
}
