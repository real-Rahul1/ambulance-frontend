// Small helpers shared by the user + admin pages.
// Tokens are kept in localStorage and sent as a Bearer token on every
// API/Socket.io call — this avoids cross-site cookie issues when the
// frontend and backend are deployed on different domains.

function saveUserSession(token, user) {
  localStorage.setItem('userToken', token);
  localStorage.setItem('userInfo', JSON.stringify(user));
}

function getUserToken() {
  return localStorage.getItem('userToken');
}

function getUserInfo() {
  const raw = localStorage.getItem('userInfo');
  return raw ? JSON.parse(raw) : null;
}

function clearUserSession() {
  localStorage.removeItem('userToken');
  localStorage.removeItem('userInfo');
}

function saveAdminSession(token) {
  localStorage.setItem('adminToken', token);
}

function getAdminToken() {
  return localStorage.getItem('adminToken');
}

function clearAdminSession() {
  localStorage.removeItem('adminToken');
}

// Wrapper around fetch that adds the API base URL and, if present, a
// Bearer token. Throws with the server's error message on failure.
async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}
