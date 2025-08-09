const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const mysql = require('mysql2');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configure your MySQL credentials here or use environment variables
const DB = {
  host: process.env.DB_HOST || 'sql303.infinityfree.com',
  user: process.env.DB_USER || 'if0_39519570',
  password: process.env.DB_PASS || 'LAMftQklMvDWly',
  database: process.env.DB_NAME || 'if0_39519570_chat12',
  multipleStatements: true
};

const pool = mysql.createPool(DB);

// --- Register endpoint
app.post('/register', async (req, res) => {
  try {
    const { nickname, email, password } = req.body;
    if (!nickname || !password) return res.status(400).json({ error: 'nickname and password required' });
    // check email or nickname exists
    const [exist] = await pool.promise().query('SELECT id FROM users WHERE email = ? OR nickname = ?', [email, nickname]);
    if (exist.length > 0) return res.status(400).json({ error: 'Nickname or email already registered' });
    const hash = await bcrypt.hash(password, 10);
    await pool.promise().query('INSERT INTO users (nickname, email, password) VALUES (?, ?, ?)', [nickname, email || null, hash]);
    res.json({ message: 'Registered successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// --- Login endpoint
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });
    const [rows] = await pool.promise().query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(400).json({ error: 'User not found' });
    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });
    // return minimal user info (no password)
    res.json({ message: 'Login successful', user: { id: user.id, nickname: user.nickname, email: user.email, coins: user.coins, is_admin: user.is_admin } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// --- Admin login (checks users table is_admin flag)
app.post('/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });
    const [rows] = await pool.promise().query('SELECT * FROM users WHERE email = ? AND is_admin = 1', [email]);
    if (rows.length === 0) return res.status(400).json({ error: 'Admin not found' });
    const admin = rows[0];
    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(400).json({ error: 'Invalid admin credentials' });
    res.json({ message: 'Admin login successful', user: { id: admin.id, nickname: admin.nickname, email: admin.email, is_admin: admin.is_admin } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// --- Simple message saving and socket relay ---
app.post('/message', async (req, res) => {
  try {
    const { nickname, content } = req.body;
    if (!nickname || !content) return res.status(400).json({ error: 'Bad data' });
    // find user id
    const [rows] = await pool.promise().query('SELECT id FROM users WHERE nickname = ?', [nickname]);
    const userId = rows.length ? rows[0].id : null;
    await pool.promise().query('INSERT INTO messages (user_id, content) VALUES (?, ?)', [userId, content]);
    io.emit('message', { nickname, content, created_at: new Date() });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// WebSocket
io.on('connection', (socket) => {
  console.log('socket connected');
  socket.on('chat message', (msg) => {
    io.emit('chat message', msg);
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Server running on port', PORT));
