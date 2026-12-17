# IT Club Activity System (v9 — Static HTML Sidebar Architecture)

ระบบบันทึกและบริหารจัดการการเข้าร่วมกิจกรรมภายในชมรมเทคโนโลยีสารสนเทศ

## โครงสร้างไฟล์ (แยก Sidebar ไว้ใน HTML ของแต่ละบทบาทอย่างชัดเจน)
- `index.html`, `login.css`, `login.js` — หน้าเข้าสู่ระบบ
- `student/student.html`, `student/student.css`, `student/student.js` — หน้าและเมนู Sidebar ของนักเรียน
- `teacher/teacher.html`, `teacher/teacher.css`, `teacher/teacher.js` — หน้าและเมนู Sidebar ของครูที่ปรึกษา
- `admin/admin.html`, `admin/admin.css`, `admin/admin.js` — หน้าและเมนู Sidebar ของผู้ดูแลระบบ
- `shared/common.css`, `shared/ui.js`, `shared/api.js`, `shared/auth.js`, `shared/config.js` — สไตล์หลักและฟังก์ชันควบคุมการทำงาน

## การเชื่อมต่อระบบ
- Frontend เชื่อมต่อกับ Node.js Backend ผ่าน `shared/config.js`
- ตั้งค่า `API_URL` และ `SERVER_URL` ให้ตรงกับที่อยู่และพอร์ตของ Backend ก่อนใช้งาน
- โปรเจกต์นี้ไม่มีบัญชีผู้ใช้หรือข้อมูลกิจกรรมตัวอย่าง ต้องเตรียมข้อมูลจริงผ่าน Backend และฐานข้อมูล
