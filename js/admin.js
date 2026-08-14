const adminToken = getAdminToken();
if (!adminToken) window.location.href = 'admin-login.html';

document.getElementById('logoutBtn').addEventListener('click', () => {
  clearAdminSession();
  window.location.href = 'admin-login.html';
});

// ---- Map setup ----
const map = L.map('map').setView([20.5937, 78.9629], 4); // default: India
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

const markers = {};   // userId -> L.marker
let usersById = {};   // userId -> user object (from REST + live updates)
let selectedUserId = null;

// ---- Load registered users ----
async function loadUsers() {
  try {
    const users = await apiRequest('/api/admin/users', { token: adminToken });
    usersById = {};
    users.forEach((u) => (usersById[u._id] = u));
    renderUserList();

    // Drop a marker for anyone who already has a last known location
    users.forEach((u) => {
      if (u.lastLocation && u.lastLocation.lat != null) {
        upsertMarker(u._id, u.lastLocation.lat, u.lastLocation.lng, u.name);
      }
    });
  } catch (err) {
    if (err.message.includes('token') || err.message.includes('Admin')) {
      clearAdminSession();
      window.location.href = 'admin-login.html';
    }
    console.error(err);
  }
}

function renderUserList() {
  const container = document.getElementById('userList');
  container.innerHTML = '';

  Object.values(usersById).forEach((u) => {
    const item = document.createElement('div');
    item.className = 'user-item' + (u._id === selectedUserId ? ' selected' : '');
    item.innerHTML = `
      <div class="name">${escapeHtml(u.name)}</div>
      <div class="email">${escapeHtml(u.email)}</div>
      <span class="badge ${u.isSharing ? 'online' : ''}">${u.isSharing ? 'Sharing live' : 'Offline'}</span>
    `;
    item.addEventListener('click', () => selectUser(u._id));
    container.appendChild(item);
  });
}

function selectUser(userId) {
  selectedUserId = userId;
  renderUserList();

  const marker = markers[userId];
  if (marker) {
    map.setView(marker.getLatLng(), 15);
    marker.openPopup();
  }
}

function upsertMarker(userId, lat, lng, name) {
  if (markers[userId]) {
    markers[userId].setLatLng([lat, lng]);
  } else {
    markers[userId] = L.marker([lat, lng]).addTo(map).bindPopup(name || 'User');
  }
  if (userId === selectedUserId) {
    map.setView([lat, lng], map.getZoom() < 14 ? 15 : map.getZoom());
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---- Live updates via Socket.io ----
const socket = io(API_BASE_URL, { auth: { token: adminToken } });

socket.on('connect_error', (err) => {
  console.error('Admin socket error:', err.message);
});

socket.on('location:update', ({ userId, lat, lng, updatedAt }) => {
  const name = usersById[userId] ? usersById[userId].name : 'User';
  upsertMarker(userId, lat, lng, name);

  if (usersById[userId]) {
    usersById[userId].isSharing = true;
    usersById[userId].lastLocation = { lat, lng, updatedAt };
    renderUserList();
  }
});

socket.on('user:online', ({ userId }) => {
  if (usersById[userId]) {
    usersById[userId].isSharing = true;
    renderUserList();
  }
});

socket.on('user:offline', ({ userId }) => {
  if (usersById[userId]) {
    usersById[userId].isSharing = false;
    renderUserList();
  }
});

loadUsers();
