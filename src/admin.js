// The admin sign-in separates the customer side from the admin side of the demo.
// It is not real security: the whole app runs in the browser, so anyone who reads
// the JavaScript can find the password, and every visitor's data lives only in
// their own browser anyway. Real admin accounts would need a server.

export const DEMO_ADMIN_PASSWORD = 'admin123';
const SESSION_KEY = 'starCineplex.admin';

export function checkAdminPassword(password) {
  return password === DEMO_ADMIN_PASSWORD;
}

// The sign-in lasts until the tab is closed (sessionStorage), so a reload keeps it.
export function loadAdminSession() {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false; // site data blocked: start signed out
  }
}

export function saveAdminSession(signedIn) {
  try {
    if (signedIn) window.sessionStorage.setItem(SESSION_KEY, '1');
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // site data blocked: the sign-in still works until the page is reloaded
  }
}
