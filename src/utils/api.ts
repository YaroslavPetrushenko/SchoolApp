const API_BASE = 'http://localhost:3001/api';

async function request(path: string, options: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem('schoolapp_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return fetch(`${API_BASE}${path}`, { ...options, headers, credentials: 'include' });
}

async function getJSON(path: string): Promise<any> {
  const res = await request(path);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Ошибка ${res.status}`);
  }
  return res.json();
}

async function postJSON(path: string, body: any): Promise<any> {
  const res = await request(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Ошибка ${res.status}`);
  }
  return res.json();
}

async function patchJSON(path: string, body: any): Promise<any> {
  const res = await request(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Ошибка ${res.status}`);
  }
  return res.json();
}

async function delJSON(path: string): Promise<any> {
  const res = await request(path, { method: 'DELETE' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Ошибка ${res.status}`);
  }
  return res.json();
}

export { getJSON, postJSON, patchJSON, delJSON };

export const api = {
  get: getJSON,
  post: postJSON,
  patch: patchJSON,
  delete: delJSON,
};

export { API_BASE };
