const API_URL = import.meta.env.VITE_API_URL || '';

export async function api(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  if (response.status === 204) return null;

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || `Request failed (${response.status})`);
  return payload;
}

export function uploadResume(file, token) {
  const body = new FormData();
  body.append('resume', file);
  return api('/profile/resume', { method: 'POST', body, token });
}

export async function openResume(path, token) {
  const preview = window.open('about:blank', '_blank');
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    preview?.close();
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || 'Unable to open this resume');
  }
  const blobUrl = URL.createObjectURL(await response.blob());
  if (preview) preview.location = blobUrl;
  else {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = 'resume.pdf';
    link.click();
  }
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}
