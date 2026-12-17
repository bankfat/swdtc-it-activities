function safe(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return SERVER_URL + encodeURI(url);
}

function statusBadge(s) {
  const map = {
    pending:   { label: 'รอตรวจสอบ', icon: '⏳' },
    approved:  { label: 'อนุมัติแล้ว', icon: '✓' },
    rejected:  { label: 'ไม่อนุมัติ', icon: '✕' },
    open:      { label: 'เปิดรับสมัคร', icon: '🟢' },
    closed:    { label: 'ปิดรับสมัคร', icon: '🔴' },
    completed: { label: 'เสร็จสิ้นแล้ว', icon: '🏁' }
  };
  const info = map[s] || { label: s, icon: '•' };
  return `<span class="tag ${safe(s)}">${info.icon} ${info.label}</span>`;
}

function showToast(message, type = 'success') {
  const container = document.querySelector('#toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${type === 'error' ? '⚠️' : '✅'}</span><span>${safe(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 250);
  }, 3200);
}

function openImageModal(url, title = 'รูปภาพกิจกรรม / หลักฐาน') {
  const modal = document.querySelector('#imageModal');
  if (!modal) return;
  document.querySelector('#modalTitle').textContent = title;
  document.querySelector('#modalImg').src = resolveMediaUrl(url);
  modal.classList.remove('hidden');
}

function closeModal() {
  const modal = document.querySelector('#imageModal');
  if (!modal) return;
  modal.classList.add('hidden');
  document.querySelector('#modalImg').src = '';
}

function openActivityDetailModal(activity, extraHtml = '') {
  let modal = document.querySelector('#activityDetailModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'activityDetailModal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
      <div class="modal-backdrop" onclick="closeActivityDetailModal()"></div>
      <div class="modal-box detail-modal-box">
        <div class="modal-header">
          <h4 id="detailModalTitle">รายละเอียดกิจกรรม</h4>
          <button class="btn-icon" onclick="closeActivityDetailModal()">✕</button>
        </div>
        <div class="modal-form-body" id="detailModalBody"></div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  document.querySelector('#detailModalTitle').textContent = activity.title;
  document.querySelector('#detailModalBody').innerHTML = `
    ${activity.cover_image ? `
      <div class="detail-cover-wrap">
        <img src="${resolveMediaUrl(activity.cover_image)}" alt="${safe(activity.title)}">
      </div>
    ` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
      <span class="tag ${activity.is_makeup ? 'makeup' : ''}">${safe(activity.category || (activity.is_makeup ? 'กิจกรรมแก้ / ชดเชย' : 'กิจกรรมชมรม'))}</span>
      ${statusBadge(activity.status || 'open')}
      <span class="tag">🕒 ${activity.hours} ชั่วโมง</span>
    </div>
    <div class="detail-grid">
      <div class="detail-box"><small>📅 วันที่จัดกิจกรรม</small><strong>${safe(activity.activity_date)}</strong></div>
      <div class="detail-box"><small>⏰ เวลา</small><strong>${safe(activity.activity_time || '13:00 - 16:00 น.')}</strong></div>
      <div class="detail-box"><small>📍 สถานที่</small><strong>${safe(activity.location)}</strong></div>
      <div class="detail-box"><small>👥 รับจำนวนสูงสุด</small><strong>${activity.max_participants || 40} คน</strong></div>
      <div class="detail-box"><small>⏳ วันปิดรับสมัคร</small><strong>${safe(activity.deadline_date || activity.activity_date)}</strong></div>
      <div class="detail-box"><small>🧑‍💼 ผู้รับผิดชอบ</small><strong>${safe(activity.organizer || 'ครูที่ปรึกษาชมรม')}</strong></div>
    </div>
    <div style="margin-top:16px">
      <h4 style="margin:0 0 6px;font-size:14.5px">รายละเอียดกิจกรรม</h4>
      <p style="margin:0;color:var(--ink-soft);font-size:14px;line-height:1.65">${safe(activity.description || '-')}</p>
    </div>
    ${activity.objectives ? `
      <div style="margin-top:14px;background:#f8fafc;padding:14px;border-radius:12px;border:1px solid var(--line)">
        <h4 style="margin:0 0 6px;font-size:14px">🎯 วัตถุประสงค์ของกิจกรรม</h4>
        <div style="white-space:pre-line;font-size:13.5px;color:var(--ink-soft);line-height:1.6">${safe(activity.objectives)}</div>
      </div>
    ` : ''}
    ${extraHtml}
  `;
  modal.classList.remove('hidden');
}

function closeActivityDetailModal() {
  const m = document.querySelector('#activityDetailModal');
  if (m) m.classList.add('hidden');
}

function bindUserInfo(user) {
  const initials = (user.full_name || user.username || 'U').trim().charAt(0).toUpperCase();
  const avatarEl = document.querySelector('#userAvatar');
  const nameEl = document.querySelector('#userFullName');
  const subEl = document.querySelector('#userSubInfo');
  const greetEl = document.querySelector('#bannerGreeting');

  if (avatarEl) {
    if (user.avatar_url) {
      avatarEl.innerHTML = `<img src="${resolveMediaUrl(user.avatar_url)}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    } else {
      avatarEl.textContent = initials;
    }
  }
  if (nameEl) {
    nameEl.textContent = user.full_name;
    nameEl.title = user.full_name;
  }
  if (subEl) subEl.textContent = user.student_code || user.username;
  if (greetEl) greetEl.textContent = `👋 สวัสดี, ${user.full_name}`;

  const logoutBtn = document.querySelector('#logoutBtn');
  if (logoutBtn) {
    logoutBtn.onclick = () => signOut(true);
  }
  initSidebarResponsive();
}

function initSidebarResponsive() {
  const dash = document.querySelector('#dashboardLayout') || document.querySelector('.dashboard');
  const sidebar = document.querySelector('#appSidebar') || document.querySelector('.sidebar');
  if (!dash || !sidebar || dash.dataset.sidebarReady) return;
  dash.dataset.sidebarReady = '1';

  const backdrop = document.querySelector('#sidebarBackdrop');
  const collapseBtn = document.querySelector('#sidebarCollapseBtn');
  const hamburgerBtn = document.querySelector('#mobileHamburgerBtn');

  // ปิดเมนู Drawer เมื่อคลิกพื้นหลังมืดบนมือถือ/แท็บเล็ต
  if (backdrop) {
    backdrop.addEventListener('click', () => {
      dash.classList.remove('sidebar-mobile-open');
    });
  }

  // ปุ่มย่อ / ขยาย Sidebar (บน Desktop/Tablet ย่อเหลือเฉพาะไอคอน, บน Mobile ปิด/เปิด Drawer)
  if (collapseBtn) {
    collapseBtn.addEventListener('click', () => {
      if (window.innerWidth <= 920) {
        dash.classList.toggle('sidebar-mobile-open');
      } else {
        dash.classList.toggle('sidebar-collapsed');
        localStorage.setItem('it_sidebar_collapsed', dash.classList.contains('sidebar-collapsed') ? '1' : '0');
      }
    });
  }

  // ปุ่ม Hamburger Menu บนมือถือ/แท็บเล็ต
  if (hamburgerBtn) {
    hamburgerBtn.addEventListener('click', () => {
      dash.classList.toggle('sidebar-mobile-open');
    });
  }

  // ปิด Drawer อัตโนมัติเมื่อเลือกเมนูบนหน้าจอเล็ก
  sidebar.querySelectorAll('.nav button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (window.innerWidth <= 920) {
        dash.classList.remove('sidebar-mobile-open');
      }
    });
  });

  // คืนค่าสถานะย่อ Sidebar เมื่อรีเฟรชหน้า
  if (window.innerWidth > 920) {
    if (window.innerWidth <= 1180 || localStorage.getItem('it_sidebar_collapsed') === '1') {
      dash.classList.add('sidebar-collapsed');
    }
  }
}

function updateBadgeCount(selector, count) {
  const el = document.querySelector(selector);
  if (!el) return;
  if (count > 0) {
    el.textContent = count;
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

// ตรวจสอบไฟล์รูปภาพ (JPG, JPEG, PNG, WebP)
function validateImageFile(file, maxMb = 15) {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!file) return 'กรุณาเลือกไฟล์รูปภาพ';
  if (!allowed.includes(file.type)) {
    return 'รองรับเฉพาะไฟล์รูปภาพ JPG, JPEG, PNG และ WebP เท่านั้น';
  }
  if (file.size > maxMb * 1024 * 1024) {
    return `ขนาดไฟล์รูปภาพต้องไม่เกิน ${maxMb}MB`;
  }
  return null;
}

// ตัวช่วยสร้าง Dropzone อัปโหลดรูปภาพ + Preview + เปลี่ยน/ลบรูป
function setupImageDropzone(containerId, options = {}) {
  const wrap = document.getElementById(containerId);
  if (!wrap) return null;

  let currentDataUrl = options.initialUrl || '';
  let currentFile = null;
  const maxMb = options.maxMb || 15;
  const labelText = options.label || 'ลากและวางไฟล์รูปภาพที่นี่ หรือคลิกเพื่อเลือกรูปภาพ';

  function render() {
    wrap.innerHTML = `
      <div class="dropzone ${currentDataUrl ? 'has-preview' : ''}">
        <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" class="dz-input hidden">
        ${currentDataUrl ? `
          <div class="dz-preview">
            <img src="${resolveMediaUrl(currentDataUrl)}" alt="ตัวอย่างรูปภาพ">
            <div class="dz-actions">
              <button type="button" class="btn btn-sm light dz-change">🔄 เปลี่ยนรูป</button>
              <button type="button" class="btn btn-sm danger dz-remove">🗑️ ลบรูป</button>
            </div>
          </div>
        ` : `
          <div class="dz-placeholder">
            <div class="dz-icon">🖼️</div>
            <strong>${safe(labelText)}</strong>
            <span class="muted">รองรับไฟล์ JPG, JPEG, PNG, WebP (ขนาดไม่เกิน ${maxMb}MB)</span>
          </div>
        `}
      </div>
    `;

    const dz = wrap.querySelector('.dropzone');
    const input = wrap.querySelector('.dz-input');

    const handleFiles = async (files) => {
      const f = files?.[0];
      if (!f) return;
      const err = validateImageFile(f, maxMb);
      if (err) {
        showToast(err, 'error');
        return;
      }
      currentFile = f;
      currentDataUrl = await fileToDataURL(f);
      render();
      if (options.onChange) options.onChange(currentDataUrl, currentFile);
    };

    dz.onclick = (e) => {
      if (e.target.closest('.dz-remove')) return;
      input.click();
    };
    input.onchange = (e) => handleFiles(e.target.files);

    dz.ondragover = (e) => {
      e.preventDefault();
      dz.classList.add('dragover');
    };
    dz.ondragleave = () => dz.classList.remove('dragover');
    dz.ondrop = (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      handleFiles(e.dataTransfer.files);
    };

    const rmBtn = wrap.querySelector('.dz-remove');
    if (rmBtn) {
      rmBtn.onclick = (e) => {
        e.stopPropagation();
        currentFile = null;
        currentDataUrl = '';
        render();
        if (options.onChange) options.onChange('', null);
      };
    }
  }

  render();
  return {
    getDataUrl: () => currentDataUrl,
    getFile: () => currentFile,
    clear: () => { currentFile = null; currentDataUrl = ''; render(); }
  };
}

// ============================================================================
// ระบบปฏิทินกิจกรรมรายเดือน + รายการที่กำลังจะมาถึง (ใช้ร่วมกันทุก Role)
// ============================================================================
let calendarState = { year: 2026, month: 10 }; // month 0-indexed (10 = พฤศจิกายน 2026)

function renderCalendarView(area, activities, onSelectActivityCallback = null) {
  const monthNames = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const dayNames = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

  const { year, month } = calendarState;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const upcoming = activities
    .filter(a => a.status === 'open')
    .sort((a, b) => String(a.activity_date).localeCompare(String(b.activity_date)));

  let cellsHtml = '';
  for (let i = 0; i < firstDay; i++) {
    cellsHtml += `<div class="cal-cell empty"></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayActs = activities.filter(a => String(a.activity_date).slice(0, 10) === dateStr);
    const isToday = dateStr === '2026-11-22';
    cellsHtml += `
      <div class="cal-cell ${dayActs.length ? 'has-events' : ''} ${isToday ? 'today' : ''}" data-cal-date="${dateStr}">
        <div class="cal-day-num">${d}</div>
        <div class="cal-events">
          ${dayActs.map(a => `
            <div class="cal-event-pill ${a.is_makeup ? 'makeup' : ''}" title="${safe(a.title)}">
              ${safe(a.title)}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  area.innerHTML = `
    <div class="calendar-layout">
      <section class="panel">
        <div class="section-head">
          <h3>📅 ปฏิทินกิจกรรมชมรม — ${monthNames[month]} ${year + 543}</h3>
          <div class="actions">
            <button class="btn btn-sm light" id="calPrevBtn">◀ เดือนก่อน</button>
            <button class="btn btn-sm light" id="calTodayBtn">วันนี้</button>
            <button class="btn btn-sm light" id="calNextBtn">เดือนถัดไป ▶</button>
          </div>
        </div>

        <div class="cal-grid-wrap">
          <div class="cal-weekdays">
            ${dayNames.map(n => `<div>${n}</div>`).join('')}
          </div>
          <div class="cal-grid">
            ${cellsHtml}
          </div>
        </div>
        <p class="muted" style="margin-top:12px">* คลิกที่วันที่ที่มีกิจกรรมเพื่อดูรายละเอียดและภาพประกอบกิจกรรม</p>
      </section>

      <section class="panel">
        <div class="section-head">
          <h3>🚀 กิจกรรมที่กำลังจะมาถึง (${upcoming.length})</h3>
        </div>
        ${upcoming.length === 0 ? `<div class="empty-state">ไม่มีกิจกรรมที่กำลังจะมาถึง</div>` : `
          <div class="upcoming-list">
            ${upcoming.map(a => `
              <div class="upcoming-item" data-up-act="${a.id}">
                <div class="upcoming-date-box">
                  <strong>${String(a.activity_date).slice(8, 10)}</strong>
                  <span>${monthNames[Number(String(a.activity_date).slice(5, 7)) - 1]?.slice(0, 6) || ''}</span>
                </div>
                <div style="min-width:0;flex:1">
                  <div style="font-weight:600;font-size:14px;margin-bottom:3px">${safe(a.title)}</div>
                  <div class="muted">⏰ ${safe(a.activity_time || '')} • 📍 ${safe(a.location)}</div>
                  <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
                    <span class="tag ${a.is_makeup ? 'makeup' : ''}">${a.hours} ชม.</span>
                    ${statusBadge(a.status)}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </section>
    </div>
  `;

  document.querySelector('#calPrevBtn').onclick = () => {
    calendarState.month--;
    if (calendarState.month < 0) { calendarState.month = 11; calendarState.year--; }
    renderCalendarView(area, activities, onSelectActivityCallback);
  };
  document.querySelector('#calNextBtn').onclick = () => {
    calendarState.month++;
    if (calendarState.month > 11) { calendarState.month = 0; calendarState.year++; }
    renderCalendarView(area, activities, onSelectActivityCallback);
  };
  document.querySelector('#calTodayBtn').onclick = () => {
    calendarState = { year: 2026, month: 10 };
    renderCalendarView(area, activities, onSelectActivityCallback);
  };

  area.querySelectorAll('[data-cal-date]').forEach(cell => {
    cell.onclick = () => {
      const dateStr = cell.dataset.calDate;
      const dayActs = activities.filter(a => String(a.activity_date).slice(0, 10) === dateStr);
      if (dayActs.length === 0) {
        showToast(`ไม่มีกิจกรรมในวันที่ ${dateStr}`, 'info');
        return;
      }
      if (dayActs.length === 1) {
        if (onSelectActivityCallback) onSelectActivityCallback(dayActs[0]);
        else openActivityDetailModal(dayActs[0]);
      } else {
        openActivityDetailModal(dayActs[0], `
          <div style="margin-top:16px;border-top:1px solid var(--line);padding-top:12px">
            <strong>กิจกรรมอื่นในวันเดียวกัน (${dayActs.length} กิจกรรม):</strong>
            <div style="display:grid;gap:8px;margin-top:8px">
              ${dayActs.map(x => `<button class="btn btn-sm light" style="justify-content:flex-start" onclick='openActivityDetailModal(${JSON.stringify(x).replace(/'/g, "&#39;")})'>📅 ${safe(x.title)} (${safe(x.activity_time || '')})</button>`).join('')}
            </div>
          </div>
        `);
      }
    };
  });

  area.querySelectorAll('[data-up-act]').forEach(el => {
    el.onclick = () => {
      const act = activities.find(x => Number(x.id) === Number(el.dataset.upAct));
      if (!act) return;
      if (onSelectActivityCallback) onSelectActivityCallback(act);
      else openActivityDetailModal(act);
    };
  });
}

// ============================================================================
// หน้าโปรไฟล์ร่วม (แก้ไขข้อมูลส่วนตัว + เปลี่ยนรูปโปรไฟล์ + เปลี่ยนรหัสผ่าน)
// ============================================================================
function renderSharedProfileView(area, extraBadgeText = '') {
  const me = currentUser();
  area.innerHTML = `
    <div class="profile-grid">
      <section class="panel">
        <div class="section-head">
          <h3>👤 ข้อมูลส่วนตัวและรูปโปรไฟล์</h3>
          ${extraBadgeText ? `<span class="tag">${safe(extraBadgeText)}</span>` : ''}
        </div>

        <form id="sharedProfileForm" class="form-grid">
          <div class="wide">
            <label>รูปภาพโปรไฟล์ (JPG, JPEG, PNG, WebP)</label>
            <div id="profileAvatarDropzone"></div>
          </div>
          <div>
            <label>ชื่อผู้ใช้ (Username)</label>
            <input value="${safe(me.username)}" disabled>
          </div>
          <div>
            <label>รหัสประจำตัว</label>
            <input name="student_code" value="${safe(me.student_code || '')}">
          </div>
          <div class="wide">
            <label>ชื่อ - นามสกุล *</label>
            <input name="full_name" value="${safe(me.full_name || '')}" required>
          </div>
          <div>
            <label>ระดับชั้น / แผนก</label>
            <input name="class_room" value="${safe(me.class_room || '')}">
          </div>
          <div>
            <label>เบอร์โทรศัพท์</label>
            <input name="phone" value="${safe(me.phone || '')}">
          </div>
          <div class="wide">
            <label>อีเมล</label>
            <input name="email" type="email" value="${safe(me.email || '')}">
          </div>
          <div class="wide">
            <button class="btn btn-theme btn-lg" type="submit">บันทึกข้อมูลโปรไฟล์</button>
          </div>
        </form>
      </section>

      <div style="display:grid;gap:22px;align-content:start">
        <section class="panel">
          <div class="section-head">
            <h3>🪪 ข้อมูลบัญชีผู้ใช้งาน</h3>
          </div>
          <div class="account-info-list">
            <div><span class="muted">สถานะบัญชี</span><span class="tag approved">✓ ใช้งานปกติ</span></div>
            <div><span class="muted">สิทธิ์ในระบบ</span><strong>${safe(me.role)}</strong></div>
            <div><span class="muted">Username</span><code>${safe(me.username)}</code></div>
            <div><span class="muted">รหัสประจำตัว</span><strong>${safe(me.student_code || '-')}</strong></div>
          </div>
        </section>

        <section class="panel">
          <div class="section-head">
            <h3>🔐 เปลี่ยนรหัสผ่าน</h3>
          </div>
          <form id="changePasswordForm" class="form-grid">
            <div class="wide">
              <label>รหัสผ่านปัจจุบัน *</label>
              <input name="old_password" type="password" required placeholder="กรอกรหัสผ่านเดิม">
            </div>
            <div class="wide">
              <label>รหัสผ่านใหม่ *</label>
              <input name="new_password" type="password" required placeholder="อย่างน้อย 4 ตัวอักษร">
            </div>
            <div class="wide">
              <label>ยืนยันรหัสผ่านใหม่ *</label>
              <input name="confirm_password" type="password" required placeholder="กรอกรหัสผ่านใหม่อีกครั้ง">
            </div>
            <div class="wide">
              <button class="btn btn-theme btn-lg" type="submit">อัปเดตรหัสผ่านใหม่</button>
            </div>
          </form>
        </section>
      </div>
    </div>
  `;

  const avatarDz = setupImageDropzone('profileAvatarDropzone', {
    initialUrl: me.avatar_url || '',
    maxMb: 5,
    label: 'ลากและวางรูปโปรไฟล์ที่นี่ หรือคลิกเพื่อเลือกรูป'
  });

  document.querySelector('#sharedProfileForm').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    data.avatar_url = avatarDz ? avatarDz.getDataUrl() : (me.avatar_url || '');
    try {
      const res = await api('/auth/profile', json('PUT', data));
      bindUserInfo(res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  document.querySelector('#changePasswordForm').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (data.new_password !== data.confirm_password) {
      return showToast('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน', 'error');
    }
    try {
      const res = await api('/auth/password', json('PUT', data));
      showToast(res.message);
      e.target.reset();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}
