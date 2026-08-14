const token = getUserToken();
const user = getUserInfo();

if (!token || !user) {
  window.location.href = 'index.html';
}

document.getElementById('greeting').textContent = `Hi, ${user.name}`;

const statusPill = document.getElementById('statusPill');
const statusText = document.getElementById('statusText');
const toggleBtn = document.getElementById('toggleShare');
const errorMsg = document.getElementById('errorMsg');

let socket = null;
let watchId = null;
let sharing = false;

document.getElementById('logoutBtn').addEventListener('click', () => {
  stopSharing();
  clearUserSession();
  window.location.href = 'index.html';
});

toggleBtn.addEventListener('click', () => {
  if (sharing) {
    stopSharing();
  } else {
    startSharing();
  }
});

function startSharing() {
  errorMsg.textContent = '';

  if (!navigator.geolocation) {
    errorMsg.textContent = 'Geolocation is not supported by this browser.';
    return;
  }

  // Connect the socket, authenticated with the same JWT used for REST calls.
  socket = io(API_BASE_URL, { auth: { token } });

  socket.on('connect_error', (err) => {
    errorMsg.textContent = `Connection error: ${err.message}`;
    stopSharing();
  });

  watchId = navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude, accuracy } = position.coords;
      updateDisplay(latitude, longitude, accuracy, new Date());

      if (socket && socket.connected) {
        socket.emit('location:update', { lat: latitude, lng: longitude, accuracy });
      }
    },
    (err) => {
      errorMsg.textContent = `Location error: ${err.message}`;
    },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
  );

  sharing = true;
  toggleBtn.textContent = 'Stop Sharing Location';
  statusPill.classList.add('active');
  statusText.textContent = 'Sharing live';
}

function stopSharing() {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  sharing = false;
  toggleBtn.textContent = 'Start Sharing Location';
  statusPill.classList.remove('active');
  statusText.textContent = 'Not sharing';
}

function updateDisplay(lat, lng, accuracy, updatedAt) {
  document.getElementById('lat').textContent = lat.toFixed(6);
  document.getElementById('lng').textContent = lng.toFixed(6);
  document.getElementById('accuracy').textContent = `${Math.round(accuracy)} m`;
  document.getElementById('updatedAt').textContent = updatedAt.toLocaleTimeString();
}

// Stop the geolocation watch (but keep the account logged in) if the tab is closed.
window.addEventListener('beforeunload', () => {
  if (socket) socket.disconnect();
});
