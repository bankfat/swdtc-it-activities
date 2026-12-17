function safeSaveUserStorage(userObj) {
  if (!userObj) return;
  try {
    localStorage.setItem('user', JSON.stringify(userObj));
  } catch (e) {
    const liteUser = { ...userObj, avatar_url: '' };
    try {
      localStorage.setItem('user', JSON.stringify(liteUser));
    } catch (_) {}
  }
}

async function signIn(username, password) {
  const result = await api('/auth/login', json('POST', { username, password }));
  localStorage.setItem('token', result.token);
  safeSaveUserStorage(result.user);
  return result.user;
}

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

function updateCurrentUser(partial) {
  const cur = currentUser();
  if (!cur) return null;
  const updated = { ...cur, ...partial };
  safeSaveUserStorage(updated);
  return updated;
}

function signOut(redirectToLogin = false) {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  if (redirectToLogin) {
    window.location.href = '../index.html';
  }
}

function requireRole(allowedRoles) {
  const token = localStorage.getItem('token');
  const user = currentUser();
  if (!token || !user || !allowedRoles.includes(user.role)) {
    window.location.href = '../index.html';
    return null;
  }
  return user;
}
