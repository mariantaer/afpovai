const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

const logoutBtn = document.getElementById('logoutBtn');
logoutBtn?.addEventListener('click', () => {
  localStorage.removeItem('token');
  window.location.href = 'index.html';
});

const isAdmin = location.pathname.includes('admin-dashboard');

// 🧠 Helper: fetch API
async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: body ? JSON.stringify(body) : undefined
  });
  return res.json();
}

if (isAdmin) {
  // === Admin Dashboard ===
  (async function loadSummary() {
    const data = await api('/api/admin/summary');
    document.getElementById('summaryData').innerHTML = `
      Residents: ${data.residents} | Documents: ${data.documents} | Appointments: ${data.appointments}
    `;
  })();

  // Announcements
  const form = document.getElementById('announceForm');
  const list = document.getElementById('announceList');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    await api('/api/admin/announcements', 'POST', {
      title: form.title.value, content: form.content.value
    });
    form.reset();
    loadAnnouncements();
  });

  async function loadAnnouncements() {
    const rows = await api('/api/admin/announcements');
    list.innerHTML = rows.map(a => `
      <li><b>${a.title}</b> — ${a.content}
      <button onclick="deleteAnn(${a.id})">🗑</button></li>
    `).join('');
  }
  window.deleteAnn = async id => {
    await api(`/api/admin/announcements/${id}`, 'DELETE');
    loadAnnouncements();
  };
  loadAnnouncements();

  // Document requests
  (async function loadRequests() {
    const data = await api('/api/admin/requests');
    document.getElementById('requestsTable').innerHTML = `
      <tr><th>Resident</th><th>Document</th><th>Status</th><th>Action</th></tr>
      ${data.map(r => `
        <tr>
          <td>${r.name}</td><td>${r.doc_type}</td><td>${r.status}</td>
          <td>
            <button onclick="updateReq(${r.id},'approved')">Approve</button>
            <button onclick="updateReq(${r.id},'rejected')">Reject</button>
          </td>
        </tr>`).join('')}
    `;
  })();
  window.updateReq = async (id, status) => {
    await api(`/api/admin/requests/${id}`, 'PUT', { status });
    location.reload();
  };

  // Appointments
  (async function loadAppointments() {
    const data = await api('/api/admin/appointments');
    document.getElementById('appointmentsTable').innerHTML = `
      <tr><th>Resident</th><th>Title</th><th>Date</th><th>Status</th></tr>
      ${data.map(a => `
        <tr><td>${a.name}</td><td>${a.title}</td><td>${a.appointment_date}</td><td>${a.status}</td></tr>
      `).join('')}
    `;
  })();

  // Residents
  (async function loadResidents() {
    const data = await api('/api/admin/residents');
    document.getElementById('residentsTable').innerHTML = `
      <tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th></tr>
      ${data.map(r => `<tr><td>${r.id}</td><td>${r.name}</td><td>${r.email}</td><td>${r.phone}</td></tr>`).join('')}
    `;
  })();

} else {
  // === Resident Dashboard ===
  (async function loadProfile() {
    const me = await api('/api/resident/me');
    document.getElementById('profileInfo').innerHTML = `
      Name: ${me.name}<br>Email: ${me.email}<br>Phone: ${me.phone}
    `;
  })();

  // Document request
  const docForm = document.getElementById('docForm');
  docForm.addEventListener('submit', async e => {
    e.preventDefault();
    await api('/api/resident/request-document', 'POST', { doc_type: docForm.docType.value });
    loadRequests();
  });
  async function loadRequests() {
    const rows = await api('/api/resident/requests');
    document.getElementById('myRequests').innerHTML = rows.map(r =>
      `<li>${r.doc_type} - ${r.status}</li>`).join('');
  }
  loadRequests();

  // Appointments
  const apptForm = document.getElementById('apptForm');
  apptForm.addEventListener('submit', async e => {
    e.preventDefault();
    await api('/api/resident/appointments', 'POST', {
      title: apptForm.apptTitle.value,
      appointment_date: apptForm.apptDate.value
    });
    loadAppointments();
  });
  async function loadAppointments() {
    const rows = await api('/api/resident/appointments');
    document.getElementById('myAppointments').innerHTML = rows.map(a =>
      `<li>${a.title} - ${a.appointment_date} (${a.status})</li>`).join('');
  }
  loadAppointments();
}
