const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'it_club_secret_key_2026';

// สร้างโฟลเดอร์เก็บไฟล์อัปโหลดหลักฐาน
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// ตั้งค่า CORS ให้รองรับ Frontend (Cloudflare Pages / Workers / localhost)
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.length === 0) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        origin.endsWith('.pages.dev') ||
        origin.endsWith('.workers.dev')
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  })
);

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// เสิร์ฟไฟล์รูปภาพหลักฐาน
app.use('/uploads', express.static(uploadDir));

// Route พื้นฐานสำหรับเช็กสถานะ API
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'swdtc-it-activities-api' });
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected' });
  } catch (err) {
    console.error('[DB Health Error]', err);
    res.status(500).json({ ok: false, db: 'disconnected', error: err.message });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `ev_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

const useSsl = process.env.DB_SSL !== 'false';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 4000,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'test',
  waitForConnections: true,
  connectionLimit: 10,
  ...(useSsl
    ? {
        ssl: {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false'
        }
      }
    : {})
});

const nowStr = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

async function addLog(actor, role, action, detail) {
  try {
    await pool.query(
      'INSERT INTO system_logs (actor, role, action, detail, created_at) VALUES (?, ?, ?, ?, ?)',
      [actor || 'System', role || '-', action, detail, nowStr()]
    );
  } catch (_) {}
}

async function notifyRole(role, title, message) {
  const [targets] = await pool.query('SELECT id FROM users WHERE role = ? AND active = TRUE', [role]);
  for (const u of targets) {
    await pool.query(
      'INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, ?, ?, ?)',
      [u.id, title, message, nowStr()]
    );
  }
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'คุณยังไม่ได้เข้าสู่ระบบ กรุณาล็อกอินก่อน' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'หมดเวลาการเชื่อมต่อ กรุณาเข้าสู่ระบบใหม่อีกครั้ง' });
  }
}

// ==================== AUTH & USERS ====================
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ? LIMIT 1', [username]);
    const user = rows[0];
    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'รหัสผ่านหรือชื่อผู้ใช้ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' });
    }
    if (!user.active) {
      return res.status(403).json({ message: 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' });
    }
    const { password: _, ...safeUser } = user;
    safeUser.active = Boolean(safeUser.active);
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, full_name: user.full_name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    await addLog(user.full_name, user.role, 'เข้าสู่ระบบ', `เข้าสู่ระบบด้วยบัญชี ${user.username}`);
    res.json({ token, user: safeUser });
  } catch (err) {
    console.error('[Login Error]', err);
    let msg = err.message;
    if (msg.includes('caching_sha2_password') || msg.includes('allowPublicKeyRetrieval')) {
      msg = 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาติดต่อผู้ดูแลระบบ';
    }
    res.status(500).json({ message: msg });
  }
});

app.get('/api/auth/users', authMiddleware, async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, username, full_name, role, student_code, class_room, phone, email, avatar_url, active FROM users ORDER BY id ASC'
  );
  res.json(rows.map((u) => ({ ...u, active: Boolean(u.active) })));
});

app.post('/api/auth/users', authMiddleware, async (req, res) => {
  try {
    const {
      username,
      password,
      full_name,
      role = 'student',
      student_code = '',
      class_room = '',
      phone = '',
      email = ''
    } = req.body;
    const defaultPass = password || (role === 'student' ? '1234' : 'teacher123');
    await pool.query(
      'INSERT INTO users (username, password, full_name, role, student_code, class_room, phone, email, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)',
      [username, defaultPass, full_name, role, student_code, class_room, phone, email]
    );
    await addLog(req.user.full_name, req.user.role, 'เพิ่มผู้ใช้งาน', `สร้างบัญชี ${full_name} (${role})`);
    res.json({ message: 'สร้างบัญชีผู้ใช้งานเรียบร้อยแล้ว' });
  } catch (err) {
    res.status(400).json({ message: err.code === 'ER_DUP_ENTRY' ? 'ชื่อผู้ใช้งานนี้มีอยู่ในระบบแล้ว' : err.message });
  }
});

app.put('/api/auth/users/:id', authMiddleware, async (req, res) => {
  try {
    const { full_name, student_code, class_room, phone, email, role, active } = req.body;
    const [curRows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!curRows[0]) return res.status(404).json({ message: 'ไม่พบผู้ใช้งาน' });
    const cur = curRows[0];

    await pool.query(
      'UPDATE users SET full_name=?, student_code=?, class_room=?, phone=?, email=?, role=?, active=? WHERE id=?',
      [
        full_name ?? cur.full_name,
        student_code ?? cur.student_code,
        class_room ?? cur.class_room,
        phone ?? cur.phone,
        email ?? cur.email,
        role ?? cur.role,
        active === undefined ? cur.active : Boolean(active),
        req.params.id
      ]
    );
    await addLog(req.user.full_name, req.user.role, 'แก้ไขข้อมูลผู้ใช้', `แก้ไขข้อมูล ID ${req.params.id}`);
    res.json({ message: 'อัปเดตข้อมูลเรียบร้อยแล้ว' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/auth/users/:id/role', authMiddleware, async (req, res) => {
  await pool.query('UPDATE users SET role = ? WHERE id = ?', [req.body.role, req.params.id]);
  await addLog(req.user.full_name, req.user.role, 'เปลี่ยนสิทธิ์ผู้ใช้', `เปลี่ยนสิทธิ์ ID ${req.params.id} เป็น ${req.body.role}`);
  res.json({ message: 'อัปเดตสิทธิ์ผู้ใช้งานสำเร็จ' });
});

app.delete('/api/auth/users/:id', authMiddleware, async (req, res) => {
  await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
  await addLog(req.user.full_name, req.user.role, 'ลบผู้ใช้งาน', `ลบบัญชี ID ${req.params.id}`);
  res.json({ message: 'ลบบัญชีผู้ใช้งานเรียบร้อยแล้ว' });
});

app.put('/api/auth/profile', authMiddleware, async (req, res) => {
  const { full_name, student_code, class_room, phone, email, avatar_url } = req.body;
  await pool.query(
    'UPDATE users SET full_name=?, student_code=?, class_room=?, phone=?, email=?, avatar_url=? WHERE id=?',
    [full_name, student_code || '', class_room || '', phone || '', email || '', avatar_url || '', req.user.id]
  );
  const [rows] = await pool.query(
    'SELECT id, username, full_name, role, student_code, class_room, phone, email, avatar_url, active FROM users WHERE id = ?',
    [req.user.id]
  );
  res.json({ message: 'บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว', user: rows[0] });
});

app.put('/api/auth/password', authMiddleware, async (req, res) => {
  const { old_password, new_password } = req.body;
  const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
  if (!rows[0] || rows[0].password !== old_password) {
    return res.status(400).json({ message: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' });
  }
  await pool.query('UPDATE users SET password = ? WHERE id = ?', [new_password, req.user.id]);
  res.json({ message: 'เปลี่ยนรหัสผ่านสำเร็จ' });
});

// ==================== ACTIVITIES ====================
app.get('/api/activities', authMiddleware, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM activities ORDER BY activity_date DESC, id DESC');
  res.json(rows.map((a) => ({ ...a, is_makeup: Boolean(a.is_makeup) })));
});

app.post('/api/activities', authMiddleware, async (req, res) => {
  const {
    title,
    category,
    status = 'open',
    activity_date,
    activity_time,
    deadline_date,
    max_participants = 40,
    hours = 3,
    location,
    organizer,
    description,
    objectives = '',
    cover_image = '',
    is_makeup = false
  } = req.body;

  await pool.query(
    `INSERT INTO activities (title, category, status, activity_date, activity_time, deadline_date, max_participants, hours, location, organizer, description, objectives, cover_image, is_makeup)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      title,
      category,
      status,
      activity_date,
      activity_time,
      deadline_date || activity_date,
      max_participants,
      hours,
      location,
      organizer,
      description,
      objectives,
      cover_image,
      Boolean(is_makeup)
    ]
  );
  await notifyRole('student', '📢 กิจกรรมชมรมใหม่', `เปิดรับสมัครกิจกรรม "${title}" วันที่ ${activity_date}`);
  await addLog(req.user.full_name, req.user.role, 'ประกาศกิจกรรม', `สร้างกิจกรรม "${title}"`);
  res.json({ message: 'ประกาศกิจกรรมเรียบร้อยแล้ว' });
});

app.put('/api/activities/:id', authMiddleware, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM activities WHERE id = ?', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'ไม่พบกิจกรรม' });
  const cur = rows[0];
  const b = req.body;

  await pool.query(
    `UPDATE activities SET title=?, category=?, status=?, activity_date=?, activity_time=?, deadline_date=?, max_participants=?, hours=?, location=?, organizer=?, description=?, objectives=?, cover_image=?, is_makeup=? WHERE id=?`,
    [
      b.title ?? cur.title,
      b.category ?? cur.category,
      b.status ?? cur.status,
      b.activity_date ?? cur.activity_date,
      b.activity_time ?? cur.activity_time,
      b.deadline_date ?? cur.deadline_date,
      b.max_participants ?? cur.max_participants,
      b.hours ?? cur.hours,
      b.location ?? cur.location,
      b.organizer ?? cur.organizer,
      b.description ?? cur.description,
      b.objectives ?? cur.objectives,
      b.cover_image !== undefined ? b.cover_image : cur.cover_image,
      b.is_makeup !== undefined ? Boolean(b.is_makeup) : Boolean(cur.is_makeup),
      req.params.id
    ]
  );
  await addLog(req.user.full_name, req.user.role, 'แก้ไขกิจกรรม', `แก้ไขกิจกรรม ID ${req.params.id}`);
  res.json({ message: 'บันทึกการแก้ไขกิจกรรมเรียบร้อยแล้ว' });
});

app.delete('/api/activities/:id', authMiddleware, async (req, res) => {
  await pool.query('DELETE FROM activities WHERE id = ?', [req.params.id]);
  await pool.query('DELETE FROM enrollments WHERE activity_id = ?', [req.params.id]);
  await pool.query('DELETE FROM participations WHERE activity_id = ?', [req.params.id]);
  await addLog(req.user.full_name, req.user.role, 'ลบกิจกรรม', `ลบกิจกรรม ID ${req.params.id}`);
  res.json({ message: 'ลบกิจกรรมเรียบร้อยแล้ว' });
});

// ==================== ENROLLMENTS & PARTICIPATIONS ====================
app.get('/api/activities/enrollments', authMiddleware, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM enrollments');
  res.json(rows);
});

app.post('/api/activities/:id/enroll', authMiddleware, async (req, res) => {
  try {
    await pool.query('INSERT IGNORE INTO enrollments (activity_id, student_id) VALUES (?, ?)', [req.params.id, req.user.id]);
    res.json({ message: 'สมัครเข้าร่วมกิจกรรมเรียบร้อยแล้ว' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.get('/api/activities/participations', authMiddleware, async (req, res) => {
  let sql = `
    SELECT p.*, u.full_name AS student_name, u.student_code,
           a.title AS activity_title, a.hours
    FROM participations p
    JOIN users u ON p.student_id = u.id
    JOIN activities a ON p.activity_id = a.id
  `;
  const params = [];
  if (req.user.role === 'student') {
    sql += ' WHERE p.student_id = ?';
    params.push(req.user.id);
  }
  sql += ' ORDER BY p.submitted_at DESC, p.id DESC';
  const [rows] = await pool.query(sql, params);
  res.json(rows);
});

app.post('/api/activities/:id/participate', authMiddleware, upload.single('evidence'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'กรุณาแนบไฟล์รูปภาพหลักฐาน' });
    const evidenceUrl = `/uploads/${req.file.filename}`;
    const note = req.body.note || '';

    await pool.query('INSERT IGNORE INTO enrollments (activity_id, student_id) VALUES (?, ?)', [req.params.id, req.user.id]);
    const [existing] = await pool.query('SELECT id FROM participations WHERE activity_id = ? AND student_id = ?', [
      req.params.id,
      req.user.id
    ]);

    if (existing[0]) {
      await pool.query(
        'UPDATE participations SET evidence_url=?, note=?, status="pending", reject_reason=NULL, submitted_at=? WHERE id=?',
        [evidenceUrl, note, nowStr(), existing[0].id]
      );
    } else {
      await pool.query(
        'INSERT INTO participations (activity_id, student_id, evidence_url, note, status, submitted_at) VALUES (?, ?, ?, ?, "pending", ?)',
        [req.params.id, req.user.id, evidenceUrl, note, nowStr()]
      );
    }

    await notifyRole('teacher', '📥 มีหลักฐานใหม่รอตรวจสอบ', `${req.user.full_name} ส่งหลักฐานการเข้าร่วมกิจกรรม`);
    res.json({ message: 'ส่งหลักฐานการเข้าร่วมกิจกรรมสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/activities/participations/:id/review', authMiddleware, async (req, res) => {
  const { status, reject_reason } = req.body;
  await pool.query(
    'UPDATE participations SET status=?, reject_reason=?, reviewed_by=? WHERE id=?',
    [status, reject_reason || null, req.user.full_name, req.params.id]
  );

  const [pRows] = await pool.query(
    'SELECT p.student_id, a.title FROM participations p JOIN activities a ON p.activity_id = a.id WHERE p.id = ?',
    [req.params.id]
  );
  if (pRows[0]) {
    const msg =
      status === 'approved'
        ? `หลักฐานกิจกรรม "${pRows[0].title}" ได้รับการอนุมัติแล้ว`
        : `หลักฐานกิจกรรม "${pRows[0].title}" ไม่ผ่านการอนุมัติ (${reject_reason || 'กรุณาส่งใหม่'})`;
    await pool.query(
      'INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, ?, ?, ?)',
      [
        pRows[0].student_id,
        status === 'approved' ? '✅ อนุมัติหลักฐานแล้ว' : '❌ หลักฐานไม่ผ่านการอนุมัติ',
        msg,
        nowStr()
      ]
    );
  }

  await addLog(req.user.full_name, req.user.role, 'ตรวจหลักฐาน', `พิจารณาหลักฐาน ID ${req.params.id} เป็น ${status}`);
  res.json({ message: 'บันทึกผลการตรวจสอบเรียบร้อยแล้ว' });
});

// ==================== NOTIFICATIONS ====================
app.get('/api/notifications', authMiddleware, async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50',
    [req.user.id]
  );
  res.json(rows.map((n) => ({ ...n, is_read: Boolean(n.is_read) })));
});

app.put('/api/notifications/read-all', authMiddleware, async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ?', [req.user.id]);
  res.json({ message: 'อ่านทั้งหมดแล้ว' });
});

app.put('/api/notifications/:id/read', authMiddleware, async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.json({ message: 'รับทราบแล้ว' });
});

// ==================== ADMIN SETTINGS, LOGS & BACKUP ====================
app.get('/api/admin/settings', authMiddleware, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM settings WHERE id = 1');
  res.json(rows[0] || {});
});

app.put('/api/admin/settings', authMiddleware, async (req, res) => {
  const { club_name, academic_year, semester, required_hours, max_upload_mb } = req.body;
  await pool.query(
    'UPDATE settings SET club_name=?, academic_year=?, semester=?, required_hours=?, max_upload_mb=? WHERE id=1',
    [club_name, academic_year, semester, required_hours, max_upload_mb]
  );
  await addLog(req.user.full_name, req.user.role, 'ตั้งค่าระบบ', 'อัปเดตการตั้งค่าชมรม');
  res.json({ message: 'บันทึกการตั้งค่าระบบเรียบร้อยแล้ว' });
});

app.get('/api/admin/logs', authMiddleware, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM system_logs ORDER BY id DESC LIMIT 100');
  res.json(rows);
});

app.get('/api/admin/backup', authMiddleware, async (req, res) => {
  const [users] = await pool.query('SELECT * FROM users');
  const [activities] = await pool.query('SELECT * FROM activities');
  const [enrollments] = await pool.query('SELECT * FROM enrollments');
  const [participations] = await pool.query('SELECT * FROM participations');
  const [settings] = await pool.query('SELECT * FROM settings');
  res.json({ exported_at: nowStr(), users, activities, enrollments, participations, settings });
});

app.post('/api/admin/restore', authMiddleware, async (req, res) => {
  res.json({ message: 'รับไฟล์สำรองข้อมูลเรียบร้อยแล้ว' });
});

app.post('/api/admin/reset', authMiddleware, async (req, res) => {
  await pool.query('TRUNCATE TABLE participations');
  await pool.query('TRUNCATE TABLE enrollments');
  await pool.query('TRUNCATE TABLE notifications');
  await addLog(req.user.full_name, req.user.role, 'รีเซ็ตระบบ', 'ล้างข้อมูลการเข้าร่วมกิจกรรมทั้งหมด');
  res.json({ message: 'รีเซ็ตข้อมูลกิจกรรมและการเข้าร่วมเรียบร้อยแล้ว' });
});

app.listen(PORT, () => {
  console.log(`IT Club Server running on http://localhost:${PORT}`);
});