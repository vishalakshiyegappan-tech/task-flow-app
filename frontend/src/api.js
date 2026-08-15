// Thin wrapper around fetch. Every function here either resolves with
// parsed JSON or throws an Error with a message pulled from the backend's
// { error: "..." } response, so callers can show that message directly.

async function request(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch (networkErr) {
    // fetch itself threw - the server is unreachable, no internet, etc.
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return null;

  let body = null;
  try {
    body = await res.json();
  } catch {
    // Non-JSON response (e.g. the backend crashed and returned nothing).
  }

  if (!res.ok) {
    throw new Error((body && body.error) || `Request failed (${res.status})`);
  }

  return body;
}

export function getBoard(boardId, priority) {
  const qs = priority ? `?priority=${encodeURIComponent(priority)}` : '';
  return request(`/api/boards/${boardId}${qs}`);
}

export function createTask(task) {
  return request('/api/tasks', { method: 'POST', body: JSON.stringify(task) });
}

export function updateTask(taskId, updates) {
  return request(`/api/tasks/${taskId}`, { method: 'PUT', body: JSON.stringify(updates) });
}

export function moveTask(taskId, columnId) {
  return request(`/api/tasks/${taskId}/move`, {
    method: 'PATCH',
    body: JSON.stringify({ column_id: columnId }),
  });
}

export function deleteTask(taskId) {
  return request(`/api/tasks/${taskId}`, { method: 'DELETE' });
}
