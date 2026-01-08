import { auth } from './firebase-config.js';
import { 
  signInWithEmailAndPassword, 
  setPersistence, 
  browserSessionPersistence,
  browserLocalPersistence,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const remember = document.getElementById('remember').checked;
  const errorMessage = document.getElementById('errorMessage');
  const loginButton = document.querySelector('.login-button');

 errorMessage.classList.remove('show');

  loginButton.textContent = 'Signing in...';
  loginButton.disabled = true;
  const persistence = remember ? browserLocalPersistence : browserSessionPersistence;

  setPersistence(auth, persistence)
    .then(() => {
      return signInWithEmailAndPassword(auth, email, password);
    })
    .then((userCredential) => {
      const user = userCredential.user;
      console.log('User signed in:', user.email);

      loginButton.textContent = '✓ Login Successful!';
      loginButton.style.backgroundColor = '#00e676';

      sessionStorage.setItem('isAuthenticated', 'true');
      sessionStorage.setItem('userEmail', user.email);

      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1000);
    })
    .catch((error) => {
      console.error('Login error:', error);

      let errorMsg = '';
      switch(error.code) {
        case 'auth/invalid-email':
          errorMsg = '❌ Invalid email format';
          break;
        case 'auth/user-disabled':
          errorMsg = '❌ This account has been disabled';
          break;
        case 'auth/user-not-found':
          errorMsg = '❌ No account found with this email';
          break;
        case 'auth/wrong-password':
          errorMsg = '❌ Incorrect password';
          break;
        case 'auth/invalid-credential':
          errorMsg = '❌ Invalid email or password';
          break;
        default:
          errorMsg = '❌ Login failed. Please try again';
      }
      errorMessage.textContent = errorMsg;
      errorMessage.classList.add('show');
      loginButton.textContent = 'Sign In';
      loginButton.disabled = false;
      loginButton.style.backgroundColor = '#e94560';
      document.getElementById('password').value = '';
    });
}

window.onload = function() {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      console.log('User already logged in:', user.email);
      sessionStorage.setItem('isAuthenticated', 'true');
      sessionStorage.setItem('userEmail', user.email);
      window.location.href = 'index.html';
    }
  });
};
window.handleLogin = handleLogin;
document.addEventListener('DOMContentLoaded', function() {
  const inputs = document.querySelectorAll('input');
  inputs.forEach(input => {
    input.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        handleLogin(e);
      }
    });
  });
});