const currentTeacher = requireRole(['teacher']);
let filterStatus = 'all';
let evidenceSearch = '';
let activitySearch = '';
let activityTypeFilter = 'all';
let activityStatusFilter = 'all';
let activityDateFilter = getTodayDate();
let selectedCheckActivityId = '';
let studentSearch = '';

function getTodayDate() {
  return new Date().toLocaleDateString('en-CA');
}

if (currentTeacher) {
  bindUserInfo(currentTeacher);
  initModals();
  initTeacherPage();
}

function cloneTemplate(id) {
  return document.getElementById(id).content.cloneNode(true);
}

function renderEmpty(container, message) {
  const frag = cloneTemplate('tpl-empty');
  frag.querySelector('[data-field="message"]').textContent = message;
  container.replaceChildren(frag);
}

function closeFormModal() {
  const m = document.getElementById('formModal');
  if (m) m.classList.add('hidden');
}

function openFormModal(title, contentNode) {
  document.getElementById('formModalTitle').textContent = title;
  document.getElementById('formModalBody').replaceChildren(contentNode);
  document.getElementById('formModal').classList.remove('hidden');
}

function initModals() {
  document.getElementById('imageModalBackdrop')?.addEventListener('click', () => closeModal());
  document.getElementById('closeImageModalBtn')?.addEventListener('click', () => closeModal());
  document.getElementById('formModalBackdrop')?.addEventListener('click', closeFormModal);
  document.getElementById('closeFormModalBtn')?.addEventListener('click', closeFormModal);
}

function initTeacherPage() {
  const storageKey = 'it_active_tab_teacher';
  const buttons = document.querySelectorAll('#sidebarNav [data-tab]');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      sessionStorage.setItem(storageKey, btn.dataset.tab);
      loadTeacherTab(btn.dataset.tab);
    });
  });

  const savedTab = sessionStorage.getItem(storageKey) || 'evidence';
  const targetBtn = document.querySelector(`#sidebarNav [data-tab="${savedTab}"]`) || buttons[0];
  if (targetBtn) {
    buttons.forEach(b => b.classList.remove('active'));
    targetBtn.classList.add('active');
    loadTeacherTab(targetBtn.dataset.tab);
  } else {
    loadTeacherTab('evidence');
  }
}

async function loadTeacherTab(tab) {
  const area = document.getElementById('pageContent');
  renderEmpty(area, 'กำลังโหลดข้อมูล...');

  try {
    const [rows, activities, users, settings, notifications] = await Promise.all([
      api('/activities/participations'),
      api('/activities'),
      api('/auth/users'),
      api('/admin/settings'),
      api('/notifications')
    ]);

    const pendingCount = rows.filter(r => r.status === 'pending').length;
    updateBadgeCount('#teacherPendingBadge', pendingCount);
    updateBadgeCount('#teacherNotifBadge', notifications.filter(n => !n.is_read).length);

    if (tab === 'create') {
      renderCreateActivity(area);
    } else if (tab === 'activities') {
      renderManageActivities(area, activities);
    } else if (tab === 'calendar') {
      renderCalendarView(area, activities, (act) => openActivityDetailModal(act));
    } else if (tab === 'students') {
      renderManageStudents(area, users, rows, settings);
    } else if (tab === 'non-participants') {
      renderNonParticipants(area, activities, users, rows);
    } else if (tab === 'reports') {
      renderTeacherReports(area, activities, users, rows, settings);
    } else if (tab === 'notifications') {
      renderTeacherNotifications(area, notifications);
    } else if (tab === 'profile') {
      renderSharedProfileView(area, 'ครูที่ปรึกษาชมรม');
    } else {
      renderEvidenceTable(area, rows, activities, users);
    }
  } catch (e) {
    const errFrag = cloneTemplate('tpl-error');
    errFrag.querySelector('[data-field="message"]').textContent = e.message;
    area.replaceChildren(errFrag);
  }
}

function renderEvidenceTable(area, rows, activities, users) {
  const view = cloneTemplate('tpl-evidence-view');
  const studentCount = users.filter(u => u.role === 'student').length;
  const openActCount = activities.filter(a => a.status === 'open').length;
  const doneActCount = activities.filter(a => a.status === 'completed').length;
  const pendingCount = rows.filter(r => r.status === 'pending').length;
  const approvedCount = rows.filter(r => r.status === 'approved').length;
  const rejectedCount = rows.filter(r => r.status === 'rejected').length;

  view.querySelector('[data-stat="students"]').textContent = studentCount;
  view.querySelector('[data-stat="activities"]').textContent = `${openActCount} / ${doneActCount}`;
  view.querySelector('[data-stat="pending"]').textContent = pendingCount;
  view.querySelector('[data-stat="approved"]').textContent = approvedCount;

  view.querySelector('[data-count="all"]').textContent = rows.length;
  view.querySelector('[data-count="pending"]').textContent = pendingCount;
  view.querySelector('[data-count="approved"]').textContent = approvedCount;
  view.querySelector('[data-count="rejected"]').textContent = rejectedCount;

  const filtered = rows.filter(r => {
    const matchStatus = filterStatus === 'all' || r.status === filterStatus;
    const kw = evidenceSearch.toLowerCase();
    const matchKw = !kw ||
      (r.student_name || '').toLowerCase().includes(kw) ||
      (r.student_code || '').toLowerCase().includes(kw) ||
      (r.activity_title || '').toLowerCase().includes(kw);
    return matchStatus && matchKw;
  });

  view.querySelector('[data-field="count"]').textContent = filtered.length;

  view.querySelectorAll('[data-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filterStatus);
    btn.addEventListener('click', () => {
      filterStatus = btn.dataset.filter;
      renderEvidenceTable(area, rows, activities, users);
    });
  });

  const searchInput = view.getElementById('evSearchInput');
  searchInput.value = evidenceSearch;
  searchInput.addEventListener('input', (e) => {
    evidenceSearch = e.target.value;
    renderEvidenceTable(area, rows, activities, users);
    const box = document.getElementById('evSearchInput');
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  });

  const tableContainer = view.getElementById('evTableContainer');
  if (filtered.length === 0) {
    renderEmpty(tableContainer, 'ไม่พบรายการในหมวดหมู่นี้');
  } else {
    const tableFrag = cloneTemplate('tpl-evidence-table');
    const tbody = tableFrag.querySelector('[data-tbody]');

    filtered.forEach(r => {
      const row = cloneTemplate('tpl-evidence-row');
      row.querySelector('[data-field="studentName"]').textContent = r.student_name;
      row.querySelector('[data-field="studentCode"]').textContent = r.student_code || 'ไม่มีรหัสนักเรียน';
      row.querySelector('[data-field="activityTitle"]').textContent = r.activity_title;
      row.querySelector('[data-field="hours"]').textContent = `${r.hours} ชม.`;
      row.querySelector('[data-field="note"]').textContent = r.note || '-';

      const imgBtn = row.querySelector('[data-action="view-img"]');
      const emptyImg = row.querySelector('[data-empty-img]');
      if (r.evidence_url) {
        imgBtn.addEventListener('click', () => openImageModal(r.evidence_url, `${r.student_name} - ${r.activity_title}`));
      } else {
        imgBtn.classList.add('hidden');
        emptyImg.classList.remove('hidden');
      }

      row.querySelector('[data-field="statusBadge"]').innerHTML = statusBadge(r.status);
      const rejectEl = row.querySelector('[data-field="rejectReason"]');
      if (r.status === 'rejected' && r.reject_reason) {
        rejectEl.textContent = r.reject_reason;
        rejectEl.classList.remove('hidden');
      }

      row.querySelector('[data-action="approve"]').addEventListener('click', () => reviewEvidence(r.id, 'approved'));
      row.querySelector('[data-action="reject"]').addEventListener('click', () => reviewEvidence(r.id, 'rejected'));
      tbody.appendChild(row);
    });

    tableContainer.replaceChildren(tableFrag);
  }

  area.replaceChildren(view);
}

async function reviewEvidence(id, statusValue) {
  let reject_reason = null;
  if (statusValue === 'rejected') {
    reject_reason = prompt('ระบุเหตุผลที่ไม่อนุมัติหลักฐานนี้:');
    if (reject_reason === null) return;
  }

  try {
    const res = await api(`/activities/participations/${id}/review`, json('PUT', { status: statusValue, reject_reason }));
    showToast(res.message || 'บันทึกผลการตรวจสอบแล้ว');
    await loadTeacherTab('evidence');
  } catch (e) {
    showToast(e.message, 'error');
  }
}

function renderManageActivities(area, activities) {
  const view = cloneTemplate('tpl-activities-view');
  const list = activities.filter(a => {
    const kw = activitySearch.toLowerCase();
    const matchKw = !kw ||
      (a.title || '').toLowerCase().includes(kw) ||
      (a.location || '').toLowerCase().includes(kw) ||
      (a.organizer || '').toLowerCase().includes(kw);
    const matchType = activityTypeFilter === 'all' ||
      (activityTypeFilter === 'makeup' && a.is_makeup) ||
      (activityTypeFilter === 'normal' && !a.is_makeup);
    const matchStatus = activityStatusFilter === 'all' || a.status === activityStatusFilter;
    const matchDate = !activityDateFilter || String(a.activity_date).slice(0, 10) === activityDateFilter;
    return matchKw && matchType && matchStatus && matchDate;
  });

  view.querySelector('[data-field="count"]').textContent = list.length;

  const searchInput = view.getElementById('actSearchInput');
  const typeSel = view.getElementById('actTypeSel');
  const statusSel = view.getElementById('actStatusSel');
  const dateInput = view.getElementById('actDateInput');

  searchInput.value = activitySearch;
  typeSel.value = activityTypeFilter;
  statusSel.value = activityStatusFilter;
  dateInput.value = activityDateFilter;

  searchInput.addEventListener('input', (e) => {
    activitySearch = e.target.value;
    renderManageActivities(area, activities);
    const box = document.getElementById('actSearchInput');
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  });
  typeSel.addEventListener('change', (e) => { activityTypeFilter = e.target.value; renderManageActivities(area, activities); });
  statusSel.addEventListener('change', (e) => { activityStatusFilter = e.target.value; renderManageActivities(area, activities); });
  dateInput.addEventListener('change', (e) => { activityDateFilter = e.target.value; renderManageActivities(area, activities); });
  view.getElementById('actResetBtn').addEventListener('click', () => {
    activitySearch = '';
    activityTypeFilter = 'all';
    activityStatusFilter = 'all';
    activityDateFilter = '';
    renderManageActivities(area, activities);
  });

  const tableContainer = view.getElementById('actTableContainer');
  if (list.length === 0) {
    renderEmpty(tableContainer, 'ไม่พบรายการกิจกรรมที่ตรงเงื่อนไข');
  } else {
    const tableFrag = cloneTemplate('tpl-activities-table');
    const tbody = tableFrag.querySelector('[data-tbody]');

    list.forEach(a => {
      const row = cloneTemplate('tpl-activity-row');
      const img = row.querySelector('[data-field="coverImg"]');
      const emptyCover = row.querySelector('[data-empty-cover]');

      if (a.cover_image) {
        img.src = resolveMediaUrl(a.cover_image);
        img.classList.remove('hidden');
        emptyCover.classList.add('hidden');
        img.addEventListener('click', () => openImageModal(a.cover_image, a.title));
      }

      row.querySelector('[data-field="title"]').textContent = a.title;
      row.querySelector('[data-field="organizer"]').textContent = `🧑‍💼 ${a.organizer || 'ครูที่ปรึกษา'}`;

      const catEl = row.querySelector('[data-field="category"]');
      catEl.textContent = a.category || (a.is_makeup ? 'กิจกรรมแก้' : 'กิจกรรมชมรม');
      if (a.is_makeup) catEl.classList.add('makeup');

      row.querySelector('[data-field="dateTime"]').textContent = `📅 ${a.activity_date} (${a.activity_time || '13:00 - 16:00 น.'})`;
      row.querySelector('[data-field="location"]').textContent = `📍 ${a.location}`;
      row.querySelector('[data-field="maxPart"]').textContent = `${a.max_participants || 40} คน`;
      row.querySelector('[data-field="hours"]').textContent = `${a.hours} ชม.`;
      row.querySelector('[data-field="statusBadge"]').innerHTML = statusBadge(a.status || 'open');

      row.querySelector('[data-action="view"]').addEventListener('click', () => openActivityDetailModal(a));
      row.querySelector('[data-action="edit"]').addEventListener('click', () => openEditActivityModal(a));
      row.querySelector('[data-action="delete"]').addEventListener('click', async () => {
        if (!confirm('ยืนยันการลบกิจกรรมนี้?')) return;
        try {
          const res = await api(`/activities/${a.id}`, { method: 'DELETE' });
          showToast(res.message);
          loadTeacherTab('activities');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      tbody.appendChild(row);
    });

    tableContainer.replaceChildren(tableFrag);
  }

  area.replaceChildren(view);
}

function openEditActivityModal(act) {
  const formFrag = cloneTemplate('tpl-activity-form');
  const form = formFrag.querySelector('[data-act-form]');

  form.elements.title.value = act.title || '';
  form.elements.category.value = act.is_makeup ? 'กิจกรรมแก้ / ชดเชย' : (act.category || 'อบรมเชิงปฏิบัติการ');
  form.elements.status.value = act.status || 'open';
  form.elements.activity_date.value = act.activity_date || '';
  form.elements.activity_time.value = act.activity_time || '13:00 - 16:00 น.';
  form.elements.deadline_date.value = act.deadline_date || act.activity_date || '';
  form.elements.max_participants.value = act.max_participants || 40;
  form.elements.hours.value = act.hours || 3;
  form.elements.location.value = act.location || '';
  form.elements.organizer.value = act.organizer || '';
  form.elements.description.value = act.description || '';
  form.elements.objectives.value = act.objectives || '';
  form.elements.is_makeup.checked = Boolean(act.is_makeup);
  form.querySelector('[data-submit-btn]').textContent = 'บันทึกการแก้ไข';

  openFormModal('แก้ไขข้อมูลกิจกรรม', formFrag);

  const editDz = setupImageDropzone('actCoverDz', {
    initialUrl: act.cover_image || '',
    maxMb: 15,
    label: 'ลากและวางรูปภาพปกกิจกรรม หรือคลิกเพื่อเปลี่ยนรูป'
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const payload = Object.fromEntries(f.entries());
    payload.hours = Number(payload.hours);
    payload.max_participants = Number(payload.max_participants);
    payload.is_makeup = f.has('is_makeup') || payload.category === 'กิจกรรมแก้ / ชดเชย';
    payload.cover_image = editDz ? editDz.getDataUrl() : act.cover_image;
    try {
      const res = await api(`/activities/${act.id}`, json('PUT', payload));
      closeFormModal();
      showToast(res.message);
      loadTeacherTab('activities');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function renderCreateActivity(area) {
  const panelFrag = cloneTemplate('tpl-activity-form-panel');
  const formFrag = cloneTemplate('tpl-activity-form');
  const form = formFrag.querySelector('[data-act-form]');

  form.querySelector('[data-opt-completed]')?.remove();
  form.elements.organizer.value = currentTeacher.full_name || '';
  if (form.elements.activity_date) form.elements.activity_date.value = getTodayDate();
  if (form.elements.deadline_date) form.elements.deadline_date.value = getTodayDate();
  form.querySelector('[data-submit-btn]').textContent = 'บันทึกและประกาศกิจกรรม';

  panelFrag.querySelector('[data-form-slot]').replaceChildren(formFrag);
  area.replaceChildren(panelFrag);

  const createDz = setupImageDropzone('actCoverDz', {
    maxMb: 15,
    label: 'ลากและวางรูปภาพปกกิจกรรมที่นี่ หรือคลิกเพื่อเลือกรูป'
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = Object.fromEntries(f.entries());
    data.hours = Number(data.hours);
    data.max_participants = Number(data.max_participants);
    data.is_makeup = f.has('is_makeup') || data.category === 'กิจกรรมแก้ / ชดเชย';
    if (createDz && createDz.getDataUrl()) {
      data.cover_image = createDz.getDataUrl();
    }

    try {
      const res = await api('/activities', json('POST', data));
      showToast(res.message || 'ประกาศกิจกรรมเรียบร้อยแล้ว');
      e.target.reset();
      form.elements.organizer.value = currentTeacher.full_name || '';
      if (form.elements.activity_date) form.elements.activity_date.value = getTodayDate();
      if (form.elements.deadline_date) form.elements.deadline_date.value = getTodayDate();
      if (createDz) createDz.clear();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function renderManageStudents(area, users, rows, settings) {
  const view = cloneTemplate('tpl-students-view');
  const students = users.filter(u => u.role === 'student');
  const reqHours = Number(settings?.required_hours || 12);

  const filtered = students.filter(s => {
    const kw = studentSearch.toLowerCase();
    return !kw ||
      (s.full_name || '').toLowerCase().includes(kw) ||
      (s.student_code || '').toLowerCase().includes(kw) ||
      (s.class_room || '').toLowerCase().includes(kw);
  });

  view.querySelector('[data-field="count"]').textContent = filtered.length;

  const searchBox = view.getElementById('stuSearchBox');
  searchBox.value = studentSearch;
  searchBox.addEventListener('input', (e) => {
    studentSearch = e.target.value;
    renderManageStudents(area, users, rows, settings);
    const next = document.getElementById('stuSearchBox');
    next.focus();
    next.setSelectionRange(next.value.length, next.value.length);
  });

  view.getElementById('addStudentBtn').addEventListener('click', openAddStudentModal);

  const tbody = view.querySelector('[data-tbody]');
  filtered.forEach(s => {
    const row = cloneTemplate('tpl-student-row');
    const hrs = rows
      .filter(r => Number(r.student_id) === Number(s.id) && r.status === 'approved')
      .reduce((sum, r) => sum + Number(r.hours || 0), 0);

    row.querySelector('[data-field="code"]').textContent = s.student_code || '-';
    row.querySelector('[data-field="fullName"]').textContent = s.full_name;
    row.querySelector('[data-field="username"]').textContent = `@${s.username}`;
    row.querySelector('[data-field="classRoom"]').textContent = s.class_room || '-';
    row.querySelector('[data-field="phone"]').textContent = s.phone || '-';
    row.querySelector('[data-field="email"]').textContent = s.email || '';

    const tag = row.querySelector('[data-field="hoursTag"]');
    tag.textContent = `${hrs} / ${reqHours} ชม.`;
    if (hrs >= reqHours) tag.classList.add('approved');

    row.querySelector('[data-action="edit"]').addEventListener('click', () => openEditStudentModal(s));
    tbody.appendChild(row);
  });

  area.replaceChildren(view);
}

function openAddStudentModal() {
  const formFrag = cloneTemplate('tpl-student-form');
  const form = formFrag.querySelector('[data-stu-form]');
  form.querySelector('[data-submit-btn]').textContent = 'บันทึกข้อมูลนักเรียน';

  openFormModal('เพิ่มนักเรียนสมาชิกชมรมใหม่', formFrag);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.role = 'student';
    try {
      const res = await api('/auth/users', json('POST', payload));
      closeFormModal();
      showToast(res.message);
      loadTeacherTab('students');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function openEditStudentModal(stu) {
  const formFrag = cloneTemplate('tpl-student-form');
  const form = formFrag.querySelector('[data-stu-form]');

  form.querySelector('[data-username-wrap]')?.remove();
  form.querySelector('[data-pass-note]')?.remove();
  form.elements.student_code.value = stu.student_code || '';
  form.elements.class_room.value = stu.class_room || '';
  form.elements.full_name.value = stu.full_name || '';
  form.elements.phone.value = stu.phone || '';
  form.elements.email.value = stu.email || '';
  form.querySelector('[data-submit-btn]').textContent = 'บันทึกการแก้ไข';

  openFormModal('แก้ไขข้อมูลนักเรียน', formFrag);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await api(`/auth/users/${stu.id}`, json('PUT', payload));
      closeFormModal();
      showToast(res.message);
      loadTeacherTab('students');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function renderNonParticipants(area, activities, users, rows) {
  const view = cloneTemplate('tpl-non-participants-view');
  const students = users.filter(u => u.role === 'student');

  if (!selectedCheckActivityId && activities.length > 0) {
    selectedCheckActivityId = String(activities[0].id);
  }

  const select = view.getElementById('checkActSelect');
  activities.forEach(a => {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.textContent = a.title;
    opt.selected = String(a.id) === String(selectedCheckActivityId);
    select.appendChild(opt);
  });

  select.addEventListener('change', (e) => {
    selectedCheckActivityId = e.target.value;
    renderNonParticipants(area, activities, users, rows);
  });

  const body = view.getElementById('nonPartBody');
  const targetAct = activities.find(a => String(a.id) === String(selectedCheckActivityId));

  if (!targetAct) {
    renderEmpty(body, 'ยังไม่มีกิจกรรมในระบบ');
  } else {
    const missingStudents = students.filter(s =>
      !rows.some(r => Number(r.activity_id) === Number(targetAct.id) && Number(r.student_id) === Number(s.id) && r.status !== 'rejected')
    );

    const listFrag = cloneTemplate('tpl-non-participants-list');
    listFrag.querySelector('[data-field="actTitle"]').textContent = targetAct.title;
    listFrag.querySelector('[data-field="actDate"]').textContent = `วันที่ ${targetAct.activity_date}`;
    listFrag.querySelector('[data-field="missingCount"]').textContent = missingStudents.length;
    listFrag.querySelector('[data-field="totalCount"]').textContent = students.length;

    const tableWrap = listFrag.getElementById('nonPartTableWrap');
    if (missingStudents.length === 0) {
      renderEmpty(tableWrap, '🎉 นักเรียนทุกคนเข้าร่วมกิจกรรมนี้ครบแล้ว');
    } else {
      const tableFrag = cloneTemplate('tpl-non-participants-table');
      const tbody = tableFrag.querySelector('[data-tbody]');

      missingStudents.forEach(s => {
        const row = cloneTemplate('tpl-non-participant-row');
        row.querySelector('[data-field="code"]').textContent = s.student_code || '-';
        row.querySelector('[data-field="fullName"]').textContent = s.full_name;
        row.querySelector('[data-field="classRoom"]').textContent = s.class_room || '-';
        row.querySelector('[data-field="contact"]').textContent = s.phone || s.email || '-';
        tbody.appendChild(row);
      });

      tableWrap.replaceChildren(tableFrag);
    }

    body.replaceChildren(listFrag);
  }

  area.replaceChildren(view);
}

function renderTeacherReports(area, activities, users, rows, settings) {
  const view = cloneTemplate('tpl-reports-view');
  const students = users.filter(u => u.role === 'student');
  const openActs = activities.filter(a => a.status === 'open');
  const doneActs = activities.filter(a => a.status === 'completed');
  const pendingRows = rows.filter(r => r.status === 'pending');
  const reqHours = Number(settings?.required_hours || 12);
  const totalPossible = students.length * activities.length;
  const totalApproved = rows.filter(r => r.status === 'approved').length;
  const overallRate = totalPossible ? Math.round((totalApproved / totalPossible) * 100) : 0;

  view.querySelector('[data-stat="students"]').textContent = students.length;
  view.querySelector('[data-stat="activities"]').textContent = `${activities.length} / ${openActs.length} / ${doneActs.length}`;
  view.querySelector('[data-stat="pending"]').textContent = pendingRows.length;
  view.querySelector('[data-stat="rate"]').textContent = `${overallRate}%`;
  view.querySelector('[data-field="reqHours"]').textContent = reqHours;

  view.getElementById('printReportBtn')?.addEventListener('click', () => window.print());

  const chartList = view.querySelector('[data-chart-list]');
  activities.forEach(a => {
    const appCount = rows.filter(r => Number(r.activity_id) === Number(a.id) && r.status === 'approved').length;
    const pct = students.length ? Math.round((appCount / students.length) * 100) : 0;

    const chartRow = cloneTemplate('tpl-chart-row');
    chartRow.querySelector('[data-field="title"]').textContent = a.title;
    chartRow.querySelector('[data-field="summary"]').textContent = `${appCount} / ${students.length} คน (${pct}%)`;
    chartRow.querySelector('[data-field="bar"]').style.setProperty('--pct', `${pct}%`);
    chartList.appendChild(chartRow);
  });

  const tbody = view.querySelector('[data-tbody]');
  students.forEach(s => {
    const myRows = rows.filter(r => Number(r.student_id) === Number(s.id));
    const app = myRows.filter(r => r.status === 'approved');
    const pen = myRows.filter(r => r.status === 'pending');
    const rej = myRows.filter(r => r.status === 'rejected');
    const hrs = app.reduce((sum, r) => sum + Number(r.hours || 0), 0);
    const passed = hrs >= reqHours;

    const row = cloneTemplate('tpl-report-student-row');
    row.querySelector('[data-field="code"]').textContent = s.student_code || '-';
    row.querySelector('[data-field="fullName"]').textContent = s.full_name;
    row.querySelector('[data-field="classRoom"]').textContent = s.class_room || '-';
    row.querySelector('[data-field="approved"]').textContent = app.length;
    row.querySelector('[data-field="pending"]').textContent = pen.length;
    row.querySelector('[data-field="rejected"]').textContent = rej.length;
    row.querySelector('[data-field="hours"]').textContent = `${hrs} / ${reqHours} ชม.`;

    const statusTag = row.querySelector('[data-field="statusTag"]');
    statusTag.textContent = passed ? '✓ ผ่านเกณฑ์' : '⏳ กำลังเก็บชั่วโมง';
    statusTag.classList.add(passed ? 'approved' : 'pending');

    tbody.appendChild(row);
  });

  area.replaceChildren(view);
}

function renderTeacherNotifications(area, notifications) {
  const view = cloneTemplate('tpl-notifications-view');
  view.querySelector('[data-field="count"]').textContent = notifications.length;

  const markAllBtn = view.getElementById('tMarkAllBtn');
  if (notifications.some(n => !n.is_read)) {
    markAllBtn.classList.remove('hidden');
    markAllBtn.addEventListener('click', async () => {
      await api('/notifications/read-all', { method: 'PUT' });
      loadTeacherTab('notifications');
    });
  }

  const body = view.getElementById('notifBody');
  if (notifications.length === 0) {
    renderEmpty(body, 'ไม่มีการแจ้งเตือน');
  } else {
    const listWrap = document.createElement('div');
    listWrap.className = 'notif-list';

    notifications.forEach(n => {
      const itemFrag = cloneTemplate('tpl-notification-item');
      const itemEl = itemFrag.querySelector('.notif-item');
      if (!n.is_read) itemEl.classList.add('unread');

      itemFrag.querySelector('[data-field="title"]').textContent = `${n.is_read ? '' : '🔵 '}${n.title}`;
      itemFrag.querySelector('[data-field="message"]').textContent = n.message;
      itemFrag.querySelector('[data-field="time"]').textContent = `🕒 ${n.created_at}`;

      const readBtn = itemFrag.querySelector('[data-action="read"]');
      const readLabel = itemFrag.querySelector('[data-read-label]');
      if (!n.is_read) {
        readBtn.addEventListener('click', async () => {
          await api(`/notifications/${n.id}/read`, { method: 'PUT' });
          loadTeacherTab('notifications');
        });
      } else {
        readBtn.classList.add('hidden');
        readLabel.classList.remove('hidden');
      }

      listWrap.appendChild(itemFrag);
    });

    body.replaceChildren(listWrap);
  }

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