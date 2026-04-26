const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  documents: {
    list: () => request('/documents'),
    upload: (file) => {
      const form = new FormData();
      form.append('file', file);
      return request('/documents', { method: 'POST', body: form });
    },
    delete: (id) => request(`/documents/${id}`, { method: 'DELETE' }),
  },
  chat: {
    listSessions: () => request('/chat/sessions'),
    createSession: (title) =>
      request('/chat/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      }),
    deleteSession: (id) => request(`/chat/sessions/${id}`, { method: 'DELETE' }),
    getMessages: (sessionId) => request(`/chat/sessions/${sessionId}/messages`),
    sendMessage: (sessionId, question) =>
      request(`/chat/sessions/${sessionId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      }),
  },
};
