function redirectByRole(user) {
  if (!user || !user.role) throw new Error('ไม่พบข้อมูลสิทธิ์ผู้ใช้งาน');

  if (user.role === 'student') {
    window.location.href = 'student/student.html';
    return;
  }
  if (user.role === 'teacher') {
    window.location.href = 'teacher/teacher.html';
    return;
  }
  if (user.role === 'Admin') {
    window.location.href = 'admin/admin.html';
    return;
  }
  throw new Error(`สิทธิ์ผู้ใช้งานไม่ถูกต้อง (${user.role})`);
}

document.querySelector('#loginForm').onsubmit = async (e) => {
  e.preventDefault();
  const errEl = document.querySelector('#loginError');
  const btn = document.querySelector('#loginBtn');
  errEl.textContent = '';
  btn.disabled = true;

  try {
    const username = document.querySelector('#username').value.trim();
    const password = document.querySelector('#password').value;
    const user = await signIn(username, password);
    redirectByRole(user);
  } catch (err) {
    errEl.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
};

const existingUser = currentUser();
if (localStorage.getItem('token') && existingUser) {
  try {
    redirectByRole(existingUser);
  } catch {
    signOut();
  }
}
