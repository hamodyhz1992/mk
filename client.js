const API = window.location.origin;

const authPopup = document.getElementById('auth-popup');
const chatDiv = document.getElementById('chat');
const messagesEl = document.getElementById('messages');

document.getElementById('btn-register').onclick = async () => {
  const nickname = document.getElementById('nick').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const err = document.getElementById('auth-error');
  err.textContent = '';
  if (!nickname || !password) { err.textContent = 'اكمل الحقول'; return; }
  try {
    const res = await fetch(API + '/register', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ nickname, email, password }) });
    const data = await res.json();
    if (!res.ok) { err.textContent = data.error || 'خطأ'; return; }
    alert('تم التسجيل بنجاح، سجل دخول الآن');
  } catch (e) {
    err.textContent = 'تعذر الاتصال بالسيرفر';
  }
};

document.getElementById('btn-login').onclick = async () => {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const err = document.getElementById('auth-error');
  err.textContent = '';
  if (!email || !password) { err.textContent = 'اكمل الحقول'; return; }
  try {
    const res = await fetch(API + '/login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ email, password }) });
    const data = await res.json();
    if (!res.ok) { err.textContent = data.error || 'خطأ'; return; }
    // login successful
    authPopup.style.display = 'none';
    chatDiv.style.display = 'block';
    // connect socket
    setupSocket(data.user.nickname);
  } catch (e) { err.textContent = 'تعذر الاتصال بالسيرفر'; }
};

document.getElementById('btn-admin-login').onclick = async () => {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const err = document.getElementById('auth-error');
  err.textContent = '';
  if (!email || !password) { err.textContent = 'اكمل الحقول'; return; }
  try {
    const res = await fetch(API + '/admin-login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ email, password }) });
    const data = await res.json();
    if (!res.ok) { err.textContent = data.error || 'خطأ'; return; }
    authPopup.style.display = 'none';
    chatDiv.style.display = 'block';
    document.getElementById('btn-admin-panel').style.display = 'inline-block';
    setupSocket(data.user.nickname);
  } catch (e) { err.textContent = 'تعذر الاتصال بالسيرفر'; }
};

function setupSocket(nickname) {
  const socket = io();
  document.getElementById('btn-send').onclick = async () => {
    const msg = document.getElementById('message-input').value.trim();
    if (!msg) return;
    // send via REST so it's saved
    await fetch('/message', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ nickname, content: msg }) });
    document.getElementById('message-input').value = '';
  };
  socket.on('chat message', (m) => {
    const div = document.createElement('div');
    div.textContent = m;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  });
  socket.on('message', (m) => {
    const div = document.createElement('div');
    div.textContent = m.nickname + ': ' + m.content;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  });
}

document.getElementById('btn-logout').onclick = () => location.reload();
