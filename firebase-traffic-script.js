// Firebase Traffic Control
import { auth, db } from './firebase-config.js';
import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
  collection, 
  addDoc, 
  serverTimestamp,
  query,
  orderBy,
  limit,
  getDocs
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// page load
window.onload = function() {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = 'login.html';
    } else {
      console.log('Authenticated user:', user.email);
      loadRecentLogs();
    }
  });
};
window.handleLogout = function() {
  signOut(auth).then(() => {
    sessionStorage.removeItem('isAuthenticated');
    sessionStorage.removeItem('userEmail');
    console.log('User signed out');
    window.location.href = 'login.html';
  }).catch((error) => {
    console.error('Logout error:', error);
    alert('Error logging out. Please try again.');
  });
};
let trafficState = {
  sector1: 'red',
  sector2: 'red',
  sector3: 'red',
  sector4: 'red'
};
window.sendAlert = async function() {
  const input = document.getElementById('emergencyInput');
  const emergency = input.value.trim();

  if (!emergency) {
    alert('Please describe the emergency');
    return;
  }
  const log = document.getElementById('agentLog');
  log.innerHTML = `> Processing: "${emergency}"...<br>` + log.innerHTML;
  const fromMatch = emergency.match(/sector\s*(\d)/i);
  const toMatch = emergency.match(/to\s*sector\s*(\d)/i);

  if (fromMatch && toMatch) {
    const fromSector = parseInt(fromMatch[1]);
    const toSector = parseInt(toMatch[1]);
    clearAllLights();
    await createPath(fromSector, toSector);
    log.innerHTML = `> ✓ Path created: Sector ${fromSector} → Sector ${toSector}<br>` + log.innerHTML;
    await saveEmergencyLog(emergency, fromSector, toSector, 'success');

  } else {
    log.innerHTML = `> ❌ Could not parse route. Use format: "Fire Truck in Sector X needs to go to Sector Y"<br>` + log.innerHTML;
    await saveEmergencyLog(emergency, null, null, 'failed');
  }
  input.value = '';
};
async function createPath(from, to) {
  setLightColor(from, 'green');
  setLightColor(to, 'green');

  await sleep(5000);
  clearAllLights();
}
function setLightColor(sector, color) {
  const light = document.querySelector(`#sector${sector} .traffic-light`);
  const statusText = document.querySelector(`#sector${sector} .status-text`);

  if (!light || !statusText) return;
  light.classList.remove('red', 'green');
  light.classList.add(color);
  statusText.textContent = color === 'green' ? 'MOVING' : 'STOPPED';
  trafficState[`sector${sector}`] = color;
}
function clearAllLights() {
  for (let i = 1; i <= 4; i++) {
    setLightColor(i, 'red');
  }
}
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
async function saveEmergencyLog(description, fromSector, toSector, status) {
  try {
    const user = auth.currentUser;
    const docRef = await addDoc(collection(db, 'emergencyLogs'), {
      description: description,
      fromSector: fromSector,
      toSector: toSector,
      status: status,
      userId: user ? user.uid : 'anonymous',
      userEmail: user ? user.email : 'anonymous',
      timestamp: serverTimestamp(),
      trafficState: { ...trafficState }
    });

    console.log('Emergency log saved with ID:', docRef.id);
   //update
    const log = document.getElementById('agentLog');
    log.innerHTML = `> 💾 Saved to database (ID: ${docRef.id.substring(0, 8)}...)<br>` + log.innerHTML;

  } catch (error) {
    console.error('Error saving log:', error);
    const log = document.getElementById('agentLog');
    log.innerHTML = `> ❌ Error saving to database: ${error.message}<br>` + log.innerHTML;
  }
}
async function loadRecentLogs() {
  try {
    const q = query(
      collection(db, 'emergencyLogs'), 
      orderBy('timestamp', 'desc'), 
      limit(5)
    );

    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      const log = document.getElementById('agentLog');
      log.innerHTML = '> Loading recent activity...<br>' + log.innerHTML;

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const timeStr = data.timestamp ? new Date(data.timestamp.toDate()).toLocaleTimeString() : 'N/A';
        log.innerHTML += `> [${timeStr}] ${data.description} - ${data.status}<br>`;
      });
    }
  } catch (error) {
    console.error('Error loading logs:', error);
    const log = document.getElementById('agentLog');
    log.innerHTML = `> ⚠️ Could not load recent logs<br>` + log.innerHTML;
  }
}

console.log('Firebase Traffic Controller loaded');