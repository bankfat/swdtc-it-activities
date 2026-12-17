/* Lightweight multilingual layer for IT Club Portal.
- Add or edit phrases in dictionaries below. Original Thai text is kept in memory
- so users can switch languages repeatedly without reloading the page.
 */
(function () {
  'use strict';

  const dictionaries = {
    en: {
      'ระบบบันทึกการเข้าร่วมกิจกรรม': 'Activity Attendance System',
      'ระบบบันทึกการเข้าร่วมกิจกรรมภายในชมรมเทคโนโลยีสารสนเทศ': 'IT Club Activity Attendance System',
      'ยินดีต้อนรับ': 'Welcome', 'ยินดีต้อนรับกลับมา': 'Welcome back',
      'เข้าสู่ระบบ': 'Log in', 'ออกจากระบบ': 'Log out',
      'เข้าสู่ระบบด้วยบัญชีผู้ใช้งานของคุณ': 'Log in with your account',
      'ชื่อผู้ใช้ (Username)': 'Username', 'รหัสผ่าน (Password)': 'Password',
      'กรอกชื่อผู้ใช้ของคุณ': 'Enter your username',
      'เมนูนักเรียน': 'Student Menu', 'เมนูครู': 'Teacher Menu', 'เมนูผู้ดูแลระบบ': 'Administrator Menu',
      'กิจกรรมที่เปิดรับสมัคร': 'Open Activities', 'ปฏิทินกิจกรรมชมรม': 'Club Activity Calendar',
      'กิจกรรมของฉัน & สถานะ': 'My Activities & Status', 'กิจกรรมที่ค้าง': 'Pending Activities',
      'กิจกรรมแก้และกำหนดการ': 'Make-up Activities & Schedule',
      'ประวัติการเข้าร่วมกิจกรรม': 'Participation History', 'การแจ้งเตือน': 'Notifications',
      'โปรไฟล์ส่วนตัว': 'My Profile', 'หน้าหลัก': 'Dashboard', 'จัดการนักเรียน': 'Manage Students',
      'จัดการสมาชิก': 'Manage Members', 'จัดการกิจกรรม': 'Manage Activities',
      'ตรวจสอบหลักฐาน': 'Review Evidence', 'รายงาน': 'Reports', 'ตั้งค่า': 'Settings',
      'รอตรวจสอบ': 'Pending Review', 'อนุมัติแล้ว': 'Approved', 'ไม่อนุมัติ': 'Rejected',
      'รับทราบ': 'Acknowledge', 'อ่านแล้ว': 'Read', 'ค้นหา': 'Search', 'ค้นหา...': 'Search...',
      'บันทึก': 'Save', 'ยกเลิก': 'Cancel', 'แก้ไข': 'Edit', 'ลบ': 'Delete', 'เพิ่ม': 'Add',
      'รายละเอียดกิจกรรม': 'Activity Details', 'รายละเอียด': 'Details', 'วัตถุประสงค์ของกิจกรรม': 'Activity Objectives',
      'วันที่จัดกิจกรรม': 'Activity Date', 'เวลา': 'Time', 'สถานที่': 'Location',
      'รับจำนวนสูงสุด': 'Maximum Participants', 'วันปิดรับสมัคร': 'Registration Deadline',
      'ผู้รับผิดชอบ': 'Organizer', 'ชั่วโมง': 'hours', 'คน': 'people',
      'เปิดรับสมัคร': 'Open for Registration', 'ปิดรับสมัคร': 'Registration Closed',
      'เสร็จสิ้นแล้ว': 'Completed', 'นักเรียน': 'Student', 'ครู': 'Teacher', 'แอดมิน': 'Admin',
      'สำหรับนักเรียน': 'For Students', 'สำหรับครูที่ปรึกษา': 'For Advisors',
      'สาขาวิชาเทคโนโลยีสารสนเทศ': 'Information Technology Department',
      'ชมรมเทคโนโลยีสารสนเทศ': 'Information Technology Club',
      'ชื่อผู้ใช้งาน: รหัสประจำตัวนักเรียน': 'Username: Student ID',
      'รหัสผ่าน: วัน/เดือน/ปีเกิด': 'Password: Date of Birth',
      'ดาวน์โหลดไฟล์สำรองข้อมูล (.json)': 'Download Backup (.json)',
      'นำเข้าไฟล์กู้คืนข้อมูล': 'Import Backup', 'รีเซ็ตข้อมูลเริ่มต้น': 'Reset Data'
    },
    ch: {
      'ระบบบันทึกการเข้าร่วมกิจกรรม': '活动参与记录系统',
      'ระบบบันทึกการเข้าร่วมกิจกรรมภายในชมรมเทคโนโลยีสารสนเทศ': '信息技术社团活动参与记录系统',
      'ยินดีต้อนรับ': '欢迎', 'ยินดีต้อนรับกลับมา': '欢迎回来',
      'เข้าสู่ระบบ': '登录', 'ออกจากระบบ': '退出登录',
      'เข้าสู่ระบบด้วยบัญชีผู้ใช้งานของคุณ': '请使用您的账户登录',
      'ชื่อผู้ใช้ (Username)': '用户名', 'รหัสผ่าน (Password)': '密码',
      'กรอกชื่อผู้ใช้ของคุณ': '请输入用户名',
      'เมนูนักเรียน': '学生菜单', 'เมนูครู': '教师菜单', 'เมนูผู้ดูแลระบบ': '管理员菜单',
      'กิจกรรมที่เปิดรับสมัคร': '开放报名的活动', 'ปฏิทินกิจกรรมชมรม': '社团活动日历',
      'กิจกรรมของฉัน & สถานะ': '我的活动与状态', 'กิจกรรมที่ค้าง': '待完成活动',
      'กิจกรรมแก้และกำหนดการ': '补做活动与日程',
      'ประวัติการเข้าร่วมกิจกรรม': '参与活动记录', 'การแจ้งเตือน': '通知',
      'โปรไฟล์ส่วนตัว': '个人资料', 'หน้าหลัก': '主页', 'จัดการนักเรียน': '学生管理',
      'จัดการสมาชิก': '成员管理', 'จัดการกิจกรรม': '活动管理',
      'ตรวจสอบหลักฐาน': '审核证明材料', 'รายงาน': '报告', 'ตั้งค่า': '设置',
      'รอตรวจสอบ': '待审核', 'อนุมัติแล้ว': '已批准', 'ไม่อนุมัติ': '未批准',
      'รับทราบ': '已知悉', 'อ่านแล้ว': '已读', 'ค้นหา': '搜索', 'ค้นหา...': '搜索...',
      'บันทึก': '保存', 'ยกเลิก': '取消', 'แก้ไข': '编辑', 'ลบ': '删除', 'เพิ่ม': '添加',
      'รายละเอียดกิจกรรม': '活动详情', 'รายละเอียด': '详情', 'วัตถุประสงค์ของกิจกรรม': '活动目标',
      'วันที่จัดกิจกรรม': '活动日期', 'เวลา': '时间', 'สถานที่': '地点',
      'รับจำนวนสูงสุด': '最多参与人数', 'วันปิดรับสมัคร': '报名截止日期',
      'ผู้รับผิดชอบ': '负责人', 'ชั่วโมง': '小时', 'คน': '人',
      'เปิดรับสมัคร': '开放报名', 'ปิดรับสมัคร': '停止报名',
      'เสร็จสิ้นแล้ว': '已完成', 'นักเรียน': '学生', 'ครู': '教师', 'แอดมิน': '管理员',
      'สำหรับนักเรียน': '学生入口', 'สำหรับครูที่ปรึกษา': '指导教师入口',
      'สาขาวิชาเทคโนโลยีสารสนเทศ': '信息技术系',
      'ชมรมเทคโนโลยีสารสนเทศ': '信息技术社团',
      'ชื่อผู้ใช้งาน: รหัสประจำตัวนักเรียน': '用户名：学生编号',
      'รหัสผ่าน: วัน/เดือน/ปีเกิด': '密码：出生日期',
      'ดาวน์โหลดไฟล์สำรองข้อมูล (.json)': '下载备份文件（.json）',
      'นำเข้าไฟล์กู้คืนข้อมูล': '导入备份文件', 'รีเซ็ตข้อมูลเริ่มต้น': '重置数据'
    }
  };

  // ข้อมูลธงและชื่อภาษาสำหรับแสดงบนปุ่ม
  const langMeta = {
    th: { flag: '../shared/Flag_of_Thailand.svg.webp', label: 'ไทย' },
    en: { flag: '../shared/Flag_of_United_Kingdom.svg', label: 'English' },
    ch: { flag: '../shared/Flag_of_China.svg', label: '中文' }
  };

  const originalText = new WeakMap();
  const originalAttrs = new WeakMap();
  let currentLanguage = localStorage.getItem('itclub-language') || 'th';
  let translating = false;

  function translateString(value, lang) {
    if (!value || lang === 'th') return value;
    const dict = dictionaries[lang] || dictionaries.en;
    const trimmed = value.trim();
    if (dict[trimmed]) return value.replace(trimmed, dict[trimmed]);
    
    let result = value;
    Object.keys(dict).sort((a, b) => b.length - a.length).forEach(key => {
      if (result.includes(key)) result = result.split(key).join(dict[key]);
    });
    return result;
  }

  function translateNode(node, lang) {
    // ข้ามการแปลภายในตัวปุ่มเลือกภาษาเอง เพื่อไม่ให้ชื่อภาษาเพี้ยน
    if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('itclub-language-switch')) {
      return;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      if (!originalText.has(node)) originalText.set(node, node.nodeValue);
      const source = originalText.get(node);
      const translated = translateString(source, lang);
      if (node.nodeValue !== translated) node.nodeValue = translated;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const attrs = ['placeholder', 'title', 'aria-label'];
    let saved = originalAttrs.get(node);
    if (!saved) { saved = {}; originalAttrs.set(node, saved); }
    attrs.forEach(attr => {
      if (node.hasAttribute(attr)) {
        if (!(attr in saved)) saved[attr] = node.getAttribute(attr);
        const next = translateString(saved[attr], lang);
        if (node.getAttribute(attr) !== next) node.setAttribute(attr, next);
      }
    });
    if (node.tagName === 'OPTION') {
      if (!saved.optionText) saved.optionText = node.textContent;
      node.textContent = translateString(saved.optionText, lang);
    }
    Array.from(node.childNodes).forEach(child => translateNode(child, lang));
  }

  function updatePickerUI(lang) {
    const languageFlag = document.getElementById('languageFlag');
    const languageText = document.getElementById('languageText');

    const languageData = {
        th: {
            text: 'ไทย',
            flag: '../shared/Flag_of_Thailand.svg.webp'
        },
        en: {
            text: 'English',
            flag: '../shared/en.svg.webp'
        },
        ch: {
            text: '中文',
            flag: '../shared/china.svg.webp'
        }
    };

    const selected = languageData[lang] || languageData.th;

    if (languageFlag) {
        languageFlag.src = selected.flag;
    }

    if (languageText) {
        languageText.textContent = selected.text;
    }
}

  function applyLanguage(lang) {
    currentLanguage = ['th', 'en', 'ch'].includes(lang) ? lang : 'th';
    localStorage.setItem('itclub-language', currentLanguage);
    document.documentElement.lang = currentLanguage === 'ch' ? 'zh-CN' : currentLanguage;
    
    translating = true;
    translateNode(document.body, currentLanguage);
    translating = false;

    updatePickerUI(currentLanguage);
    document.dispatchEvent(new CustomEvent('itclub:languagechange', { detail: { language: currentLanguage } }));
  }

  function addPicker() {
    // แสดงเฉพาะหน้า Login
    if (!document.body || document.body.dataset.page !== 'login') {
      return;
    }

    // ป้องกันการสร้างซ้ำ
    if (document.getElementById('languageBtn')) {
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'itclub-language-switch';

  wrap.innerHTML = `
  <button type="button" class="language-btn" id="languageBtn">
    <img id="languageFlag"
         src="../shared/Flag_of_Thailand.svg.webp"
         alt="Language Flag">

    <span id="languageText">ไทย</span>
    <span1>⌄</span1>
  </button>

  <div class="language-menu" id="languageMenu">
    <button type="button" data-lang="th">
      <img src="../shared/Flag_of_Thailand.svg.webp" alt=""> ไทย
    </button>

    <button type="button" data-lang="en">
      <img src="../shared/en.svg.webp" alt=""> English
    </button>

    <button type="button" data-lang="ch">
      <img src="../shared/china.svg.webp" alt=""> 中文
    </button>
  </div>
`;


function updateLanguageButton(lang) {
  languageFlag.src = languageData[lang].flag;
  languageText.textContent = languageData[lang].text;
}

    const languageBtn = wrap.querySelector('#languageBtn');
    const languageMenu = wrap.querySelector('#languageMenu');

    // เปิด/ปิดเมนูเมื่อคลิกปุ่ม
    languageBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      languageMenu.classList.toggle('show');
    });

    // ปิดเมนูอัตโนมัติเมื่อคลิกพื้นที่อื่นบนหน้าจอ
    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) {
        languageMenu.classList.remove('show');
      }
    });

    // เลือกภาษา
    languageMenu.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
        const lang = button.dataset.lang;
        languageMenu.classList.remove('show');
        applyLanguage(lang);
    });
});

    document.body.appendChild(wrap);
    updatePickerUI(currentLanguage); // อัปเดตธงและชื่อภาษาให้ตรงกับค่าที่บันทึกไว้
  }

  function start() {
    addPicker();
    applyLanguage(currentLanguage);
    const observer = new MutationObserver(records => {
      if (translating || currentLanguage === 'th') return;
      translating = true;
      records.forEach(record => {
        if (record.type === 'childList') record.addedNodes.forEach(node => translateNode(node, currentLanguage));
        else if (record.type === 'characterData') translateNode(record.target, currentLanguage);
      });
      translating = false;
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  window.ITClubI18n = { setLanguage: applyLanguage, getLanguage: () => currentLanguage, dictionaries };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();