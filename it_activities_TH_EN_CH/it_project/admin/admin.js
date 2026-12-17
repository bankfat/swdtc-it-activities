const currentAdmin = requireRole(['Admin']);
let searchKeyword = '';
let roleFilter = 'all';
let evidenceFilter = 'pending';
let admActSearch = '';
let admActType = 'all';
let admActStatus = 'all';
let admActDate = getTodayDate();

function getTodayDate() {
  return new Date().toLocaleDateString('en-CA');
}

if (currentAdmin) {
  bindUserInfo(currentAdmin);
  initModals();
  initAdminPage();
}

function cloneTemplate(id) {
  return document.getElementById(id).content.cloneNode(true);
}

function renderEmpty(container, message) {
  const frag = cloneTemplate('tpl-empty');
  frag.querySelector('[data-field="message"]').textContent = message;
  container.replaceChildren(frag);
}

function createRoleBadgeNode(role) {
  const frag = cloneTemplate('tpl-role-badge');
  const el = frag.querySelector('[data-badge]');
  if (role === 'Admin') {
    el.classList.add('admin-badge');
    el.textContent = '🛡️ แอดมิน';
  } else if (role === 'teacher') {
    el.classList.add('teacher-badge');
    el.textContent = '👨‍🏫 ครู';
  } else {
    el.classList.add('student-badge');
    el.textContent = '🎓 นักเรียน';
  }
  return frag;
}

function closeAdminModal() {
  const m = document.getElementById('adminFormModal');
  if (m) m.classList.add('hidden');
}

function openAdminModal(title, contentNode) {
  document.getElementById('adminModalTitle').textContent = title;
  document.getElementById('adminModalBody').replaceChildren(contentNode);
  document.getElementById('adminFormModal').classList.remove('hidden');
}

function initModals() {
  document.getElementById('imageModalBackdrop')?.addEventListener('click', () => closeModal());
  document.getElementById('closeImageModalBtn')?.addEventListener('click', () => closeModal());
  document.getElementById('adminModalBackdrop')?.addEventListener('click', closeAdminModal);
  document.getElementById('closeAdminModalBtn')?.addEventListener('click', closeAdminModal);
}

function initAdminPage() {
  const storageKey = 'it_active_tab_admin';
  const buttons = document.querySelectorAll('#sidebarNav [data-tab]');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      sessionStorage.setItem(storageKey, btn.dataset.tab);
      loadAdminTab(btn.dataset.tab);
    });
  });

  const savedTab = sessionStorage.getItem(storageKey) || 'members';
  const targetBtn = document.querySelector(`#sidebarNav [data-tab="${savedTab}"]`) || buttons[0];
  if (targetBtn) {
    buttons.forEach(b => b.classList.remove('active'));
    targetBtn.classList.add('active');
    loadAdminTab(targetBtn.dataset.tab);
  } else {
    loadAdminTab('members');
  }
}

async function loadAdminTab(tab) {
  const area = document.getElementById('pageContent');
  renderEmpty(area, 'กำลังโหลดข้อมูล...');

  try {
    const [users, activities, rows, logs, settings] = await Promise.all([
      api('/auth/users'),
      api('/activities'),
      api('/activities/participations'),
      api('/admin/logs'),
      api('/admin/settings')
    ]);

    const pendingCount = rows.filter(r => r.status === 'pending').length;
    updateBadgeCount('#adminPendingBadge', pendingCount);

    if (tab === 'activities') {
      renderAdminActivities(area, activities, rows);
    } else if (tab === 'calendar') {
      renderCalendarView(area, activities, (act) => openActivityDetailModal(act));
    } else if (tab === 'evidence') {
      renderAdminEvidence(area, rows);
    } else if (tab === 'create') {
      renderAdminCreateActivity(area);
    } else if (tab === 'reports') {
      renderAdminReports(area, users, activities, rows);
    } else if (tab === 'logs') {
      renderAdminLogs(area, logs);
    } else if (tab === 'settings') {
      renderAdminSettingsAndBackup(area, settings);
    } else if (tab === 'profile') {
      renderSharedProfileView(area, 'Administrator');
    } else {
      renderMembersTable(area, users, activities, rows);
    }
  } catch (e) {
    const errFrag = cloneTemplate('tpl-error');
    errFrag.querySelector('[data-field="message"]').textContent = e.message;
    area.replaceChildren(errFrag);
  }
}

function buildAdminStatsFragment(users, activities, rows) {
  const frag = cloneTemplate('tpl-admin-stats');
  frag.querySelector('[data-stat="students"]').textContent = users.filter(u => u.role === 'student').length;
  frag.querySelector('[data-stat="teachers"]').textContent = users.filter(u => u.role === 'teacher').length;
  frag.querySelector('[data-stat="activities"]').textContent = activities.length;
  frag.querySelector('[data-stat="pending"]').textContent = rows.filter(r => r.status === 'pending').length;
  return frag;
}

function renderMembersTable(area, users, activities, rows) {
  const view = cloneTemplate('tpl-members-view');
  view.querySelector('[data-stats-slot]').replaceChildren(buildAdminStatsFragment(users, activities, rows));

  const filtered = users.filter(u => {
    const kw = searchKeyword.toLowerCase();
    const matchKw = !kw ||
      (u.full_name || '').toLowerCase().includes(kw) ||
      (u.username || '').toLowerCase().includes(kw) ||
      (u.student_code || '').toLowerCase().includes(kw);
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    return matchKw && matchRole;
  });

  view.querySelector('[data-field="count"]').textContent = filtered.length;

  const searchInput = view.getElementById('memberSearchInput');
  const roleSel = view.getElementById('memberRoleFilter');
  searchInput.value = searchKeyword;
  roleSel.value = roleFilter;

  searchInput.addEventListener('input', (e) => {
    searchKeyword = e.target.value;
    renderMembersTable(area, users, activities, rows);
    const nextInput = document.getElementById('memberSearchInput');
    nextInput.focus();
    nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
  });

  roleSel.addEventListener('change', (e) => {
    roleFilter = e.target.value;
    renderMembersTable(area, users, activities, rows);
  });

  view.getElementById('adminAddUserBtn').addEventListener('click', openAddUserModal);

  const tbody = view.querySelector('[data-tbody]');
  filtered.forEach(u => {
    const row = cloneTemplate('tpl-member-row');
    row.querySelector('[data-field="code"]').textContent = u.student_code || '-';
    row.querySelector('[data-field="username"]').textContent = u.username;
    row.querySelector('[data-field="fullName"]').textContent = u.full_name;
    row.querySelector('[data-field="classRoom"]').textContent = u.class_room || '';
    row.querySelector('[data-field="roleBadge"]').replaceChildren(createRoleBadgeNode(u.role));

    const selectEl = row.querySelector('[data-action="change-role"]');
    selectEl.value = u.role;
    selectEl.addEventListener('change', async () => {
      try {
        const res = await api(`/auth/users/${u.id}/role`, json('PUT', { role: selectEl.value }));
        showToast(res.message || 'อัปเดตสิทธิ์ผู้ใช้งานสำเร็จ');
        await loadAdminTab('members');
      } catch (e) {
        showToast(e.message, 'error');
      }
    });

    const activeTag = row.querySelector('[data-field="activeTag"]');
    activeTag.textContent = u.active === false ? 'ระงับใช้งาน' : 'ปกติ';
    activeTag.classList.add(u.active === false ? 'rejected' : 'approved');

    row.querySelector('[data-action="edit"]').addEventListener('click', () => openEditUserModal(u));
    row.querySelector('[data-action="delete"]').addEventListener('click', async () => {
      if (!confirm('ยืนยันการลบบัญชีผู้ใช้งานนี้?')) return;
      try {
        const res = await api(`/auth/users/${u.id}`, { method: 'DELETE' });
        showToast(res.message);
        loadAdminTab('members');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    tbody.appendChild(row);
  });

  area.replaceChildren(view);
}

function openAddUserModal() {
  const formFrag = cloneTemplate('tpl-user-form');
  const form = formFrag.querySelector('[data-user-form]');

  form.querySelector('[data-active-wrap]')?.remove();
  form.querySelector('[data-submit-btn]').textContent = 'สร้างบัญชีผู้ใช้งาน';

  openAdminModal('เพิ่มบัญชีผู้ใช้งานใหม่', formFrag);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await api('/auth/users', json('POST', payload));
      closeAdminModal();
      showToast(res.message);
      loadAdminTab('members');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function openEditUserModal(u) {
  const formFrag = cloneTemplate('tpl-user-form');
  const form = formFrag.querySelector('[data-user-form]');

  form.querySelector('[data-username-wrap]')?.remove();
  form.querySelector('[data-pass-note]')?.remove();
  form.elements.student_code.value = u.student_code || '';
  form.elements.class_room.value = u.class_room || '';
  form.elements.full_name.value = u.full_name || '';
  form.elements.role.value = u.role || 'student';
  form.elements.active.value = u.active === false ? 'false' : 'true';
  form.querySelector('[data-submit-btn]').textContent = 'บันทึกการเปลี่ยนแปลง';

  openAdminModal('แก้ไขข้อมูลบัญชีผู้ใช้งาน', formFrag);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.active = payload.active === 'true';
    try {
      const res = await api(`/auth/users/${u.id}`, json('PUT', payload));
      closeAdminModal();
      showToast(res.message);
      loadAdminTab('members');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function renderAdminActivities(area, activities, rows) {
  const view = cloneTemplate('tpl-admin-activities-view');
  const list = activities.filter(a => {
    const kw = admActSearch.toLowerCase();
    const matchKw = !kw || (a.title || '').toLowerCase().includes(kw) || (a.location || '').toLowerCase().includes(kw);
    const matchType = admActType === 'all' || (admActType === 'makeup' && a.is_makeup) || (admActType === 'normal' && !a.is_makeup);
    const matchStatus = admActStatus === 'all' || a.status === admActStatus;
    const matchDate = !admActDate || String(a.activity_date).slice(0, 10) === admActDate;
    return matchKw && matchType && matchStatus && matchDate;
  });

  view.querySelector('[data-field="count"]').textContent = list.length;

  const searchInput = view.getElementById('admActSearch');
  const typeSel = view.getElementById('admActType');
  const statusSel = view.getElementById('admActStatus');
  const dateInput = view.getElementById('admActDate');

  searchInput.value = admActSearch;
  typeSel.value = admActType;
  statusSel.value = admActStatus;
  dateInput.value = admActDate;

  searchInput.addEventListener('input', (e) => {
    admActSearch = e.target.value;
    renderAdminActivities(area, activities, rows);
    const box = document.getElementById('admActSearch');
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  });
  typeSel.addEventListener('change', (e) => { admActType = e.target.value; renderAdminActivities(area, activities, rows); });
  statusSel.addEventListener('change', (e) => { admActStatus = e.target.value; renderAdminActivities(area, activities, rows); });
  dateInput.addEventListener('change', (e) => { admActDate = e.target.value; renderAdminActivities(area, activities, rows); });
  view.getElementById('admActReset').addEventListener('click', () => {
    admActSearch = '';
    admActType = 'all';
    admActStatus = 'all';
    admActDate = '';
    renderAdminActivities(area, activities, rows);
  });

  const tbody = view.querySelector('[data-tbody]');
  list.forEach(a => {
    const row = cloneTemplate('tpl-admin-activity-row');
    const count = rows.filter(r => Number(r.activity_id) === Number(a.id)).length;

    row.querySelector('[data-field="title"]').textContent = a.title;
    row.querySelector('[data-field="organizer"]').textContent = `🧑‍💼 ${a.organizer || '-'}`;

    const catEl = row.querySelector('[data-field="category"]');
    catEl.textContent = a.category || (a.is_makeup ? 'กิจกรรมแก้' : 'กิจกรรมชมรม');
    if (a.is_makeup) catEl.classList.add('makeup');

    row.querySelector('[data-field="date"]').textContent = `📅 ${a.activity_date}`;
    row.querySelector('[data-field="location"]').textContent = `📍 ${a.location}`;
    row.querySelector('[data-field="hours"]').textContent = `${a.hours} ชม.`;
    row.querySelector('[data-field="partCount"]').textContent = `${count} คน`;
    row.querySelector('[data-field="statusBadge"]').innerHTML = statusBadge(a.status || 'open');

    row.querySelector('[data-action="view"]').addEventListener('click', () => openActivityDetailModal(a));

    const toggleBtn = row.querySelector('[data-action="toggle"]');
    toggleBtn.textContent = a.status === 'closed' ? 'เปิดรับ' : 'ปิดรับ';
    toggleBtn.addEventListener('click', async () => {
      const nextStatus = a.status === 'closed' ? 'open' : 'closed';
      await api(`/activities/${a.id}`, json('PUT', { status: nextStatus }));
      showToast('อัปเดตสถานะกิจกรรมแล้ว');
      loadAdminTab('activities');
    });

    row.querySelector('[data-action="delete"]').addEventListener('click', async () => {
      if (!confirm('ยืนยันการลบกิจกรรมนี้?')) return;
      await api(`/activities/${a.id}`, { method: 'DELETE' });
      showToast('ลบกิจกรรมเรียบร้อยแล้ว');
      loadAdminTab('activities');
    });

    tbody.appendChild(row);
  });

  area.replaceChildren(view);
}

function renderAdminEvidence(area, rows) {
  const view = cloneTemplate('tpl-admin-evidence-view');
  const pendingRows = rows.filter(r => r.status === 'pending');
  const displayRows = evidenceFilter === 'pending' ? pendingRows : rows;

  view.querySelector('[data-field="count"]').textContent = displayRows.length;
  view.querySelector('[data-count="pending"]').textContent = pendingRows.length;
  view.querySelector('[data-count="all"]').textContent = rows.length;

  view.querySelectorAll('[data-ef]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.ef === evidenceFilter);
    btn.addEventListener('click', () => {
      evidenceFilter = btn.dataset.ef;
      renderAdminEvidence(area, rows);
    });
  });

  const container = view.getElementById('admEvidenceContainer');
  if (displayRows.length === 0) {
    renderEmpty(container, 'ไม่มีรายการที่รอดำเนินการในขณะนี้');
  } else {
    const tableFrag = cloneTemplate('tpl-admin-evidence-table');
    const tbody = tableFrag.querySelector('[data-tbody]');

    displayRows.forEach(r => {
      const row = cloneTemplate('tpl-admin-evidence-row');
      row.querySelector('[data-field="studentName"]').textContent = r.student_name;
      row.querySelector('[data-field="studentCode"]').textContent = r.student_code || '';
      row.querySelector('[data-field="activityTitle"]').textContent = r.activity_title;

      const viewImgBtn = row.querySelector('[data-action="view-img"]');
      const emptyImg = row.querySelector('[data-empty-img]');
      if (r.evidence_url) {
        viewImgBtn.classList.remove('hidden');
        viewImgBtn.addEventListener('click', () => openImageModal(r.evidence_url, r.student_name));
      } else {
        emptyImg.classList.remove('hidden');
      }

      row.querySelector('[data-field="statusBadge"]').innerHTML = statusBadge(r.status);

      const handleReview = async (statusValue) => {
        let reject_reason = null;
        if (statusValue === 'rejected') {
          reject_reason = prompt('ระบุเหตุผลที่ไม่อนุมัติ:');
          if (reject_reason === null) return;
        }
        try {
          const res = await api(`/activities/participations/${r.id}/review`, json('PUT', { status: statusValue, reject_reason }));
          showToast(res.message || 'บันทึกผลเรียบร้อย');
          await loadAdminTab('evidence');
        } catch (e) {
          showToast(e.message, 'error');
        }
      };

      row.querySelector('[data-action="approve"]').addEventListener('click', () => handleReview('approved'));
      row.querySelector('[data-action="reject"]').addEventListener('click', () => handleReview('rejected'));
      tbody.appendChild(row);
    });

    container.replaceChildren(tableFrag);
  }

  area.replaceChildren(view);
}

function renderAdminCreateActivity(area) {
  const view = cloneTemplate('tpl-admin-create-view');
  const form = view.getElementById('adminActivityForm');
  form.elements.organizer.value = currentAdmin.full_name || '';
  if (form.elements.activity_date) form.elements.activity_date.value = getTodayDate();
  if (form.elements.deadline_date) form.elements.deadline_date.value = getTodayDate();

  area.replaceChildren(view);

  const admDz = setupImageDropzone('admCreateCoverDz', {
    maxMb: 15,
    label: 'ลากและวางรูปภาพปกกิจกรรม หรือคลิกเพื่อเลือกรูป'
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = Object.fromEntries(f.entries());
    data.hours = Number(data.hours);
    data.max_participants = Number(data.max_participants);
    data.is_makeup = f.has('is_makeup') || data.category === 'กิจกรรมแก้ / ชดเชย';
    if (admDz && admDz.getDataUrl()) data.cover_image = admDz.getDataUrl();
    try {
      const res = await api('/activities', json('POST', data));
      showToast(res.message || 'ประกาศกิจกรรมเรียบร้อยแล้ว');
      e.target.reset();
      form.elements.organizer.value = currentAdmin.full_name || '';
      if (form.elements.activity_date) form.elements.activity_date.value = getTodayDate();
      if (form.elements.deadline_date) form.elements.deadline_date.value = getTodayDate();
      if (admDz) admDz.clear();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function renderAdminReports(area, users, activities, rows) {
  const view = cloneTemplate('tpl-admin-reports-view');
  const students = users.filter(u => u.role === 'student');
  const openActs = activities.filter(a => a.status === 'open');
  const doneActs = activities.filter(a => a.status === 'completed');
  const approved = rows.filter(r => r.status === 'approved');
  const pending = rows.filter(r => r.status === 'pending');
  const totalPossible = students.length * activities.length;
  const overallRate = totalPossible ? Math.round((approved.length / totalPossible) * 100) : 0;

  view.querySelector('[data-stat="students"]').textContent = students.length;
  view.querySelector('[data-stat="activities"]').textContent = `${activities.length} / ${openActs.length} / ${doneActs.length}`;
  view.querySelector('[data-stat="pending"]').textContent = pending.length;
  view.querySelector('[data-stat="rate"]').textContent = `${overallRate}%`;

  view.getElementById('printAdminReportBtn')?.addEventListener('click', () => window.print());

  const chartList = view.querySelector('[data-chart-list]');
  const tbody = view.querySelector('[data-tbody]');

  activities.forEach(a => {
    const list = rows.filter(r => Number(r.activity_id) === Number(a.id));
    const appC = list.filter(r => r.status === 'approved').length;
    const penC = list.filter(r => r.status === 'pending').length;
    const rejC = list.filter(r => r.status === 'rejected').length;
    const rate = students.length ? Math.round((appC / students.length) * 100) : 0;

    // Chart row
    const chartRow = cloneTemplate('tpl-chart-row');
    chartRow.querySelector('[data-field="title"]').textContent = a.title;
    chartRow.querySelector('[data-field="summary"]').textContent = `${appC} / ${students.length} คน (${rate}%)`;
    chartRow.querySelector('[data-field="bar"]').style.setProperty('--pct', `${rate}%`);
    chartList.appendChild(chartRow);

    // Table row
    const tableRow = cloneTemplate('tpl-admin-report-row');
    tableRow.querySelector('[data-field="title"]').textContent = a.title;

    const catEl = tableRow.querySelector('[data-field="category"]');
    catEl.textContent = a.category || (a.is_makeup ? 'กิจกรรมแก้' : 'ปกติ');
    if (a.is_makeup) catEl.classList.add('makeup');

    tableRow.querySelector('[data-field="hours"]').textContent = `${a.hours} ชม.`;
    tableRow.querySelector('[data-field="approved"]').textContent = `${appC} คน`;
    tableRow.querySelector('[data-field="pending"]').textContent = `${penC} คน`;
    tableRow.querySelector('[data-field="rejected"]').textContent = `${rejC} คน`;
    tableRow.querySelector('[data-field="rate"]').textContent = `${rate}%`;

    tbody.appendChild(tableRow);
  });

  area.replaceChildren(view);
}

function renderAdminLogs(area, logs) {
  const view = cloneTemplate('tpl-admin-logs-view');
  view.querySelector('[data-field="count"]').textContent = logs.length;

  const tbody = view.querySelector('[data-tbody]');
  logs.forEach(l => {
    const row = cloneTemplate('tpl-admin-log-row');
    row.querySelector('[data-field="createdAt"]').textContent = l.created_at;
    row.querySelector('[data-field="actor"]').textContent = l.actor;
    row.querySelector('[data-field="roleBadge"]').replaceChildren(createRoleBadgeNode(l.role));
    row.querySelector('[data-field="action"]').textContent = l.action;
    row.querySelector('[data-field="detail"]').textContent = l.detail;
    tbody.appendChild(row);
  });

  area.replaceChildren(view);
}

function renderAdminSettingsAndBackup(area, settings) {
  const view = cloneTemplate('tpl-admin-settings-view');
  const form = view.getElementById('systemSettingsForm');

  form.elements.club_name.value = settings.club_name || '';
  form.elements.academic_year.value = settings.academic_year || '2569';
  form.elements.semester.value = settings.semester || '2';
  form.elements.required_hours.value = Number(settings.required_hours || 12);
  form.elements.max_upload_mb.value = Number(settings.max_upload_mb || 15);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.required_hours = Number(payload.required_hours);
    payload.max_upload_mb = Number(payload.max_upload_mb);
    try {
      const res = await api('/admin/settings', json('PUT', payload));
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  view.getElementById('downloadBackupBtn').addEventListener('click', async () => {
    const dump = await api('/admin/backup');
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `it_club_backup_${getTodayDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ดาวน์โหลดไฟล์สำรองข้อมูลเรียบร้อยแล้ว');
  });

  view.getElementById('restoreBackupInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api('/admin/restore', json('POST', parsed));
      showToast(res.message);
      loadAdminTab('settings');
    } catch (err) {
      showToast('ไม่สามารถกู้คืนข้อมูลได้: ' + err.message, 'error');
    }
  });

  view.getElementById('resetSystemBtn').addEventListener('click', async () => {
    if (!confirm('ยืนยันการรีเซ็ตข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้น?')) return;
    const res = await api('/admin/reset', { method: 'POST' });
    showToast(res.message);
    loadAdminTab('settings');
  });

  area.replaceChildren(view);
}

if (typeof renderCalendarView === 'function') {
  const _origRenderCalendarView = renderCalendarView;
  renderCalendarView = function (area, activities, onSelectActivity) {
    _origRenderCalendarView(area, activities, onSelectActivity);

    const syncTodayCell = () => {
      const now = new Date();
      const todayNum = String(now.getDate());
      const thaiMonths = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
      ];
      const currentMonthTitle = `${thaiMonths[now.getMonth()]} ${now.getFullYear() + 543}`;
      const isCurrentMonth = area.textContent.includes(currentMonthTitle);

      area.querySelectorAll('.today, .is-today, .cal-today').forEach(el => {
        el.classList.remove('today', 'is-today', 'cal-today');
      });

      if (!isCurrentMonth) return;

      const cells = area.querySelectorAll('.cal-day, .cal-cell, [data-date], td');
      cells.forEach(cell => {
        if (cell.classList.contains('empty') || cell.classList.contains('other-month')) return;
        const dataDate = cell.getAttribute('data-date');
        if (dataDate) {
          if (dataDate.slice(0, 10) === getTodayDate()) cell.classList.add('today');
          return;
        }
        const firstLine = (cell.innerText || '').trim().split('\n')[0].trim();
        if (firstLine === todayNum) {
          cell.classList.add('today');
        }
      });
    };

    syncTodayCell();
    if (!area.dataset.calObserved) {
      area.dataset.calObserved = '1';
      new MutationObserver(() => syncTodayCell()).observe(area, { childList: true, subtree: true });
    }
  };
}