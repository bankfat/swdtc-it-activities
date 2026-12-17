CREATE DATABASE IF NOT EXISTS it_club_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE it_club_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role ENUM('student', 'teacher', 'Admin') NOT NULL DEFAULT 'student',
  student_code VARCHAR(50),
  class_room VARCHAR(50),
  phone VARCHAR(50),
  email VARCHAR(150),
  avatar_url LONGTEXT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  status ENUM('open', 'closed', 'completed') DEFAULT 'open',
  activity_date VARCHAR(20),
  activity_time VARCHAR(50),
  deadline_date VARCHAR(20),
  max_participants INT DEFAULT 40,
  hours INT DEFAULT 3,
  location VARCHAR(255),
  organizer VARCHAR(255),
  description TEXT,
  objectives TEXT,
  cover_image LONGTEXT,
  is_makeup BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  activity_id INT NOT NULL,
  student_id INT NOT NULL,
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_enroll (activity_id, student_id)
);

CREATE TABLE IF NOT EXISTS participations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  activity_id INT NOT NULL,
  student_id INT NOT NULL,
  evidence_url LONGTEXT,
  note TEXT,
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  reject_reason TEXT,
  reviewed_by VARCHAR(255),
  submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor VARCHAR(255),
  role VARCHAR(50),
  action VARCHAR(100),
  detail TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings (
  id INT PRIMARY KEY DEFAULT 1,
  club_name VARCHAR(255) DEFAULT 'ชมรมเทคโนโลยีสารสนเทศ',
  academic_year VARCHAR(20) DEFAULT '2569',
  semester VARCHAR(10) DEFAULT '2',
  required_hours INT DEFAULT 12,
  max_upload_mb INT DEFAULT 15
);

INSERT IGNORE INTO settings (id, club_name, academic_year, semester, required_hours, max_upload_mb)
VALUES (1, 'ชมรมเทคโนโลยีสารสนเทศ', '2569', '2', 12, 15);

-- บัญชีเริ่มต้นสำหรับทดสอบ (รหัสผ่านตามที่กำหนด)
INSERT IGNORE INTO users (username, password, full_name, role, student_code, class_room, phone, email) VALUES
('admin', 'admin123', 'ผู้ดูแลระบบชมรม IT', 'Admin', 'ADM-01', 'ฝ่ายบริหาร', '080-000-0001', 'admin@itclub.ac.th'),
('teacher1', 'teacher123', 'อ.สมชาย ใจดี', 'teacher', 'TCH-01', 'ครูที่ปรึกษา', '080-000-0002', 'teacher@itclub.ac.th'),
CREATE DATABASE IF NOT EXISTS it_club_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE it_club_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role ENUM('student', 'teacher', 'Admin') NOT NULL DEFAULT 'student',
  student_code VARCHAR(50),
  class_room VARCHAR(50),
  phone VARCHAR(50),
  email VARCHAR(150),
  avatar_url LONGTEXT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  status ENUM('open', 'closed', 'completed') DEFAULT 'open',
  activity_date VARCHAR(20),
  activity_time VARCHAR(50),
  deadline_date VARCHAR(20),
  max_participants INT DEFAULT 40,
  hours INT DEFAULT 3,
  location VARCHAR(255),
  organizer VARCHAR(255),
  description TEXT,
  objectives TEXT,
  cover_image LONGTEXT,
  is_makeup BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  activity_id INT NOT NULL,
  student_id INT NOT NULL,
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_enroll (activity_id, student_id)
);

CREATE TABLE IF NOT EXISTS participations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  activity_id INT NOT NULL,
  student_id INT NOT NULL,
  evidence_url LONGTEXT,
  note TEXT,
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  reject_reason TEXT,
  reviewed_by VARCHAR(255),
  submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor VARCHAR(255),
  role VARCHAR(50),
  action VARCHAR(100),
  detail TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings (
  id INT PRIMARY KEY DEFAULT 1,
  club_name VARCHAR(255) DEFAULT 'ชมรมเทคโนโลยีสารสนเทศ',
  academic_year VARCHAR(20) DEFAULT '2569',
  semester VARCHAR(10) DEFAULT '2',
  required_hours INT DEFAULT 12,
  max_upload_mb INT DEFAULT 15
);

INSERT IGNORE INTO settings (id, club_name, academic_year, semester, required_hours, max_upload_mb)
VALUES (1, 'ชมรมเทคโนโลยีสารสนเทศ', '2569', '2', 12, 15);

-- บัญชีเริ่มต้นสำหรับทดสอบ (รหัสผ่านตามที่กำหนด)
INSERT IGNORE INTO users (username, password, full_name, role, student_code, class_room, phone, email) VALUES
('admin', 'admin123', 'ผู้ดูแลระบบชมรม IT', 'Admin', 'ADM-01', 'ฝ่ายบริหาร', '080-000-0001', 'admin@itclub.ac.th'),
('teacher1', 'teacher123', 'อ.สมชาย ใจดี', 'teacher', 'TCH-01', 'ครูที่ปรึกษา', '080-000-0002', 'teacher@itclub.ac.th'),
('66010101', '30/12/2545', 'นายกิตติพงศ์ รักเรียน', 'student', '66010101', 'ปวช.2/1', '081-234-5678', '66010101@itclub.ac.th');