const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include', // send cookies
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg =
      data?.error ||
      (Array.isArray(data?.errors) ? data.errors.map(e => e.msg).join(', ') : null) ||
      'Erro desconhecido';
    throw new Error(msg);
  }

  return data;
}

export const api = {
  login:    (email, password)    => apiFetch('/api/auth/login',    { method: 'POST', body: { email, password } }),
  register: (name, email, pass)  => apiFetch('/api/auth/register', { method: 'POST', body: { name, email, password: pass } }),
  logout:   ()                   => apiFetch('/api/auth/logout',   { method: 'POST' }),
  refresh:  ()                   => apiFetch('/api/auth/refresh',  { method: 'POST' }),
  me:       ()                   => apiFetch('/api/user/me'),
};
