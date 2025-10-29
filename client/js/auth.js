// auth.js
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const identifier = document.getElementById('identifier').value;
  const password = document.getElementById('password').value;
  const res = await fetch('/api/auth/login', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ identifier, password })
  });
  const data = await res.json();
  if (data.requireOtp) {
    // prompt user to enter OTP (implement OTP UI or redirect)
    window.location.href = '/otp.html?method=' + data.method + '&id=' + data.tempId;
  } else if (data.token) {
    localStorage.setItem('token', data.token);
    window.location.href = data.role === 'admin' ? 'admin-dashboard.html' : 'resident-dashboard.html';
  } else {
    alert(data.message || 'Login failed');
  }
});
