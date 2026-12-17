const currentStudent = requireRole(['student']);
let currentStudentTab = 'activities';
let stuSearchText = '';
let stuFilterType = 'all';
let stuFilterDate = getTodayDate();
let stuFilterStatus = 'all';
const evidenceDropzones = {};

function getTodayDate() {
  return new Date().toLocaleDateString('en-CA');
}

if (currentStudent) {
  bindUserInfo(currentStudent);
  initModals();
  initStudentPage();
}

function cloneTemplate(id) {
  return document.getElementById(id).content.cloneNode(true);
}

function renderEmpty(container, message) {
  const frag = cloneTemplate('tpl-empty');
  frag.querySelector('[data-field="message"]').textContent = message;
  container.replaceChildren(frag);
}

function initModals() {
  document.getElementById('imageModalBackdrop')?.addEventListener('click', () => closeModal());
  document.getElementById('closeImageModalBtn')?.addEventListener('click', () => closeModal());
}

function goToActivitiesTab() {
  document.querySelector('[data-tab="activities"]')?.click();
}

function initStudentPage() {
  const storageKey = 'it_active_tab_student';
  const buttons = document.querySelectorAll('#sidebarNav [data-tab]');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentStudentTab = btn.dataset.tab;
      sessionStorage.setItem(storageKey, currentStudentTab);
      loadStudentTab(currentStudentTab);
    });
  });

  const savedTab = sessionStorage.getItem(storageKey) || 'activities';
  const targetBtn = document.querySelector(`#sidebarNav [data-tab="${savedTab}"]`) || buttons[0];
  if (targetBtn) {
    buttons.forEach(b => b.classList.remove('active'));
    targetBtn.classList.add('active');
    currentStudentTab = targetBtn.dataset.tab;
  }
  loadStudentTab(currentStudentTab);
}

async function loadStudentTab(tab) {
  const area = document.getElementById('pageContent');
  renderEmpty(area, 'กำลังโหลดข้อมูล...');

  try {
    const [activities, records, enrollments, notifications, settings] = await Promise.all([
      api('/activities'),
      api('/activities/participations'),
      api('/activities/enrollments'),
      api('/notifications'),
      api('/admin/settings')
    ]);

    const unreadCount = notifications.filter(n => !n.is_read).length;
    updateBadgeCount('#studentNotifBadge', unreadCount);

    const pendingTasks = getStudentPendingActivities(activities, records, enrollments);
    updateBadgeCount('#studentPendingBadge', pendingTasks.length);

    if (tab === 'calendar') {
      renderCalendarView(area, activities, (act) => openActivityDetailModal(act));
    } else if (tab === 'my-activities') {
      renderMyActivities(area, activities, records, enrollments);
    } else if (tab === 'pending') {
      renderPendingActivities(area, pendingTasks, records);
    } else if (tab === 'makeup') {
      renderMakeupSchedule(area, activities, records, enrollments);
    } else if (tab === 'history') {
      renderHistory(area, records);
    } else if (tab === 'notifications') {
      renderStudentNotifications(area, notifications);
    } else if (tab === 'profile') {
      const approvedHours = records.filter(r => r.status === 'approved').reduce((s, r) => s + Number(r.hours || 0), 0);
      renderSharedProfileView(area, `ชั่วโมงสะสม: ${approvedHours} / ${settings?.required_hours || 12} ชม.`);
    } else {
      renderActivities(area, activities, records, enrollments, settings);
    }
  } catch (e) {
    const errFrag = cloneTemplate('tpl-error');
    errFrag.querySelector('[data-field="message"]').textContent = e.message;
    area.replaceChildren(errFrag);
  }
}

function getStudentPendingActivities(activities, records, enrollments) {
  const myEnrolledIds = new Set(
    enrollments.filter(e => Number(e.student_id) === Number(currentStudent.id)).map(e => Number(e.activity_id))
  );
  return activities.filter(a => {
    if (a.status === 'closed' || a.status === 'completed') return false;
    const p = records.find(r => Number(r.activity_id) === Number(a.id));
    if (p && p.status === 'approved') return false;
    return myEnrolledIds.has(Number(a.id)) || !p || p.status === 'rejected';
  });
}

function buildStudentStatsFragment(activities, records, settings) {
  const frag = cloneTemplate('tpl-student-stats');
  const approvedHours = records
    .filter(r => r.status === 'approved')
    .reduce((sum, r) => sum + Number(r.hours || 0), 0);
  const pendingReviewCount = records.filter(r => r.status === 'pending').length;
  const approvedCount = records.filter(r => r.status === 'approved').length;
  const openCount = activities.filter(a => a.status === 'open').length;
  const reqHours = Number(settings?.required_hours || 12);
  const pct = Math.min(100, Math.round((approvedHours / reqHours) * 100));

  frag.querySelector('[data-stat="approvedHours"]').textContent = approvedHours;
  frag.querySelector('[data-stat="reqHoursUnit"]').textContent = `/ ${reqHours} ชม.`;
  frag.querySelector('[data-stat="openCount"]').textContent = openCount;
  frag.querySelector('[data-stat="pendingCount"]').textContent = pendingReviewCount;
  frag.querySelector('[data-stat="approvedCount"]').textContent = approvedCount;
  frag.querySelector('[data-stat="reqHoursText"]').textContent = reqHours;
  frag.querySelector('[data-stat="progressSummary"]').textContent = `${approvedHours} / ${reqHours} ชม. (${pct}%)`;
  frag.querySelector('[data-stat="progressBar"]').style.setProperty('--pct', `${pct}%`);

  return frag;
}

function renderActivities(area, activities, records, enrollments, settings) {
  const view = cloneTemplate('tpl-activities-view');
  view.querySelector('[data-stats-slot]').replaceChildren(buildStudentStatsFragment(activities, records, settings));

  const myEnrolledIds = new Set(
    enrollments.filter(e => Number(e.student_id) === Number(currentStudent.id)).map(e => Number(e.activity_id))
  );

  const filtered = activities.filter(a => {
    const kw = stuSearchText.toLowerCase();
    const matchText = !kw || (a.title || '').toLowerCase().includes(kw) || (a.location || '').toLowerCase().includes(kw);
    const matchType = stuFilterType === 'all' ||
      (stuFilterType === 'makeup' && a.is_makeup) ||
      (stuFilterType === 'normal' && !a.is_makeup);
    const matchDate = !stuFilterDate || String(a.activity_date).slice(0, 10) === stuFilterDate;
    const matchStatus = stuFilterStatus === 'all' || a.status === stuFilterStatus;
    return matchText && matchType && matchDate && matchStatus;
  });

  view.querySelector('[data-field="count"]').textContent = filtered.length;

  const searchInput = view.getElementById('stuActSearch');
  const typeSel = view.getElementById('stuActType');
  const statusSel = view.getElementById('stuActStatus');
  const dateInput = view.getElementById('stuActDate');

  searchInput.value = stuSearchText;
  typeSel.value = stuFilterType;
  statusSel.value = stuFilterStatus;
  dateInput.value = stuFilterDate;

  searchInput.addEventListener('input', (e) => {
    stuSearchText = e.target.value;
    renderActivities(area, activities, records, enrollments, settings);
    const box = document.getElementById('stuActSearch');
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  });
  typeSel.addEventListener('change', (e) => { stuFilterType = e.target.value; renderActivities(area, activities, records, enrollments, settings); });
  statusSel.addEventListener('change', (e) => { stuFilterStatus = e.target.value; renderActivities(area, activities, records, enrollments, settings); });
  dateInput.addEventListener('change', (e) => { stuFilterDate = e.target.value; renderActivities(area, activities, records, enrollments, settings); });
  view.getElementById('stuResetFilter').addEventListener('click', () => {
    stuSearchText = '';
    stuFilterType = 'all';
    stuFilterStatus = 'all';
    stuFilterDate = '';
    renderActivities(area, activities, records, enrollments, settings);
  });

  const container = view.getElementById('stuActivitiesContainer');
  if (filtered.length === 0) {
    renderEmpty(container, 'ไม่พบกิจกรรมที่ตรงกับเงื่อนไขการค้นหา');
  } else {
    const cardsGrid = document.createElement('div');
    cardsGrid.className = 'cards';

    filtered.forEach(a => {
      const card = cloneTemplate('tpl-activity-card');
      const p = records.find(x => Number(x.activity_id) === Number(a.id));
      const isEnrolled = myEnrolledIds.has(Number(a.id));
      const enrolledTotal = enrollments.filter(e => Number(e.activity_id) === Number(a.id)).length;
      const canUpload = a.status === 'open' && (!p || p.status === 'rejected');

      if (a.cover_image) {
        const img = card.querySelector('[data-field="coverImg"]');
        img.src = resolveMediaUrl(a.cover_image);
        img.alt = a.title;
        img.classList.remove('hidden');
      }

      const catTag = card.querySelector('[data-field="categoryTag"]');
      catTag.textContent = a.category || (a.is_makeup ? '🔄 กิจกรรมแก้' : '✨ กิจกรรมชมรม');
      if (a.is_makeup) catTag.classList.add('makeup');

      card.querySelector('[data-field="actStatusBadge"]').innerHTML = statusBadge(a.status || 'open');
      if (isEnrolled) card.querySelector('[data-field="enrolledTag"]').classList.remove('hidden');

      const partStatusEl = card.querySelector('[data-field="partStatusBadge"]');
      if (p) {
        partStatusEl.innerHTML = statusBadge(p.status);
      } else {
        partStatusEl.className = 'muted';
        partStatusEl.textContent = 'ยังไม่ส่งหลักฐาน';
      }

      card.querySelector('[data-field="title"]').textContent = a.title;
      card.querySelector('[data-field="description"]').textContent = a.description || 'ไม่มีรายละเอียดเพิ่มเติม';
      card.querySelector('[data-field="date"]').textContent = `📅 ${String(a.activity_date).slice(0, 10)}`;
      card.querySelector('[data-field="time"]').textContent = `⏰ ${a.activity_time || '13:00 - 16:00 น.'}`;
      card.querySelector('[data-field="location"]').textContent = `📍 ${a.location}`;
      card.querySelector('[data-field="hours"]').textContent = `🕒 ${a.hours} ชม.`;
      card.querySelector('[data-field="capacity"]').textContent = `👥 ${enrolledTotal}/${a.max_participants || 40} คน`;

      card.querySelector('[data-action="detail"]').addEventListener('click', () => openActivityDetailModal(a));

      if (!isEnrolled && !p && a.status === 'open') {
        const enrollBox = card.querySelector('[data-box="enroll"]');
        enrollBox.classList.remove('hidden');
        enrollBox.querySelector('[data-field="deadline"]').textContent = `ปิดรับสมัคร: ${a.deadline_date || a.activity_date}`;
        enrollBox.querySelector('[data-action="enroll"]').addEventListener('click', () => enrollActivity(a.id));
      } else if (canUpload) {
        const uploadBox = card.querySelector('[data-box="upload"]');
        uploadBox.classList.remove('hidden');

        const dzSlot = uploadBox.querySelector('[data-dz-slot]');
        dzSlot.id = `dz-act-${a.id}`;

        const noteInput = uploadBox.querySelector('[data-note-input]');
        noteInput.id = `note-${a.id}`;

        uploadBox.querySelector('[data-action="upload"]').addEventListener('click', () => submitEvidence(a.id));

        if (p && p.status === 'rejected' && p.reject_reason) {
          const rejectBox = uploadBox.querySelector('[data-reject-box]');
          rejectBox.classList.remove('hidden');
          rejectBox.querySelector('[data-field="rejectReason"]').textContent = p.reject_reason;
        }
      } else if (p) {
        const subBox = card.querySelector('[data-box="submitted"]');
        subBox.classList.remove('hidden');
        subBox.querySelector('[data-field="submittedAt"]').textContent = `ส่งหลักฐานแล้ว (${p.submitted_at || ''})`;
        if (p.evidence_url) {
          const viewImgBtn = subBox.querySelector('[data-action="view-img"]');
          viewImgBtn.classList.remove('hidden');
          viewImgBtn.addEventListener('click', () => openImageModal(p.evidence_url, a.title));
        }
      } else {
        card.querySelector('[data-box="closed"]').classList.remove('hidden');
      }

      cardsGrid.appendChild(card);
    });

    container.replaceChildren(cardsGrid);
  }

  area.replaceChildren(view);

  filtered.forEach(a => {
    const el = document.getElementById(`dz-act-${a.id}`);
    if (el) {
      evidenceDropzones[a.id] = setupImageDropzone(`dz-act-${a.id}`, {
        maxMb: 15,
        label: 'ลากและวางรูปหลักฐาน หรือคลิกเลือกรูป'
      });
    }
  });
}

function renderMyActivities(area, activities, records, enrollments) {
  const view = cloneTemplate('tpl-my-activities-view');
  const myEnrolledIds = new Set(
    enrollments.filter(e => Number(e.student_id) === Number(currentStudent.id)).map(e => Number(e.activity_id))
  );
  const myList = activities.filter(a => myEnrolledIds.has(Number(a.id)) || records.some(r => Number(r.activity_id) === Number(a.id)));

  view.querySelector('[data-field="count"]').textContent = myList.length;

  const container = view.getElementById('myActContainer');
  if (myList.length === 0) {
    renderEmpty(container, 'คุณยังไม่ได้สมัครเข้าร่วมกิจกรรมใดๆ');
  } else {
    const tableFrag = cloneTemplate('tpl-my-activities-table');
    const tbody = tableFrag.querySelector('[data-tbody]');

    myList.forEach(a => {
      const row = cloneTemplate('tpl-my-activity-row');
      const p = records.find(r => Number(r.activity_id) === Number(a.id));
      const canUpload = !p || p.status === 'rejected';

      row.querySelector('[data-field="title"]').textContent = a.title;
      row.querySelector('[data-field="location"]').textContent = `📍 ${a.location}`;

      const catEl = row.querySelector('[data-field="category"]');
      catEl.textContent = a.category || (a.is_makeup ? 'กิจกรรมแก้' : 'ปกติ');
      if (a.is_makeup) catEl.classList.add('makeup');

      row.querySelector('[data-field="date"]').textContent = a.activity_date;
      row.querySelector('[data-field="time"]').textContent = a.activity_time || '';
      row.querySelector('[data-field="hours"]').textContent = `${a.hours} ชม.`;

      const statusEl = row.querySelector('[data-field="statusBadge"]');
      if (p) {
        statusEl.innerHTML = statusBadge(p.status);
      } else {
        const waitTag = document.createElement('span');
        waitTag.className = 'tag tag--neutral';
        waitTag.textContent = 'รอส่งหลักฐาน';
        statusEl.appendChild(waitTag);
      }

      if (p && p.status === 'rejected' && p.reject_reason) {
        const rejEl = row.querySelector('[data-field="rejectReason"]');
        rejEl.textContent = `เหตุผล: ${p.reject_reason}`;
        rejEl.classList.remove('hidden');
      }

      row.querySelector('[data-action="detail"]').addEventListener('click', () => openActivityDetailModal(a));
      if (canUpload) {
        const upBtn = row.querySelector('[data-action="go-upload"]');
        upBtn.classList.remove('hidden');
        upBtn.addEventListener('click', goToActivitiesTab);
      } else if (p.evidence_url) {
        const imgBtn = row.querySelector('[data-action="view-img"]');
        imgBtn.classList.remove('hidden');
        imgBtn.addEventListener('click', () => openImageModal(p.evidence_url, a.title));
      }

      tbody.appendChild(row);
    });

    container.replaceChildren(tableFrag);
  }

  area.replaceChildren(view);
}

function renderPendingActivities(area, pendingTasks, records) {
  const view = cloneTemplate('tpl-pending-view');
  view.querySelector('[data-field="count"]').textContent = pendingTasks.length;

  const container = view.getElementById('pendingContainer');
  if (pendingTasks.length === 0) {
    renderEmpty(container, '🎉 ยอดเยี่ยม! คุณไม่มีกิจกรรมที่ค้างส่งหลักฐาน');
  } else {
    const cardsGrid = document.createElement('div');
    cardsGrid.className = 'cards';

    pendingTasks.forEach(a => {
      const card = cloneTemplate('tpl-pending-card');
      const p = records.find(r => Number(r.activity_id) === Number(a.id));

      if (a.cover_image) {
        const img = card.querySelector('[data-field="coverImg"]');
        img.src = resolveMediaUrl(a.cover_image);
        img.alt = a.title;
        img.classList.remove('hidden');
      }

      const typeTag = card.querySelector('[data-field="typeTag"]');
      typeTag.textContent = a.is_makeup ? '🔄 กิจกรรมแก้' : '📌 กิจกรรมค้าง';
      if (a.is_makeup) typeTag.classList.add('makeup');

      const statusEl = card.querySelector('[data-field="statusBadge"]');
      if (p) {
        statusEl.innerHTML = statusBadge(p.status);
      } else {
        const warnTag = document.createElement('span');
        warnTag.className = 'tag tag--warning';
        warnTag.textContent = 'ยังไม่ส่งหลักฐาน';
        statusEl.appendChild(warnTag);
      }

      card.querySelector('[data-field="title"]').textContent = a.title;
      card.querySelector('[data-field="date"]').textContent = `📅 ${a.activity_date}`;
      card.querySelector('[data-field="location"]').textContent = `📍 ${a.location}`;
      card.querySelector('[data-field="hours"]').textContent = `🕒 ${a.hours} ชม.`;

      const dzSlot = card.querySelector('[data-dz-slot]');
      dzSlot.id = `dz-pend-${a.id}`;

      const noteInput = card.querySelector('[data-note-input]');
      noteInput.id = `pend-note-${a.id}`;

      card.querySelector('[data-action="upload"]').addEventListener('click', () => {
        submitEvidence(a.id, `pend-${a.id}`, `pend-note-${a.id}`);
      });

      if (p && p.status === 'rejected' && p.reject_reason) {
        const rejectBox = card.querySelector('[data-reject-box]');
        rejectBox.classList.remove('hidden');
        rejectBox.querySelector('[data-field="rejectReason"]').textContent = p.reject_reason;
      }

      cardsGrid.appendChild(card);
    });

    container.replaceChildren(cardsGrid);
  }

  area.replaceChildren(view);

  pendingTasks.forEach(a => {
    evidenceDropzones[`pend-${a.id}`] = setupImageDropzone(`dz-pend-${a.id}`, {
      maxMb: 15,
      label: 'ลากและวางรูปหลักฐาน หรือคลิกเลือกรูป'
    });
  });
}

function renderMakeupSchedule(area, activities, records, enrollments) {
  const view = cloneTemplate('tpl-makeup-view');
  const makeupList = activities.filter(a => a.is_makeup);
  const myEnrolledIds = new Set(
    enrollments.filter(e => Number(e.student_id) === Number(currentStudent.id)).map(e => Number(e.activity_id))
  );

  view.querySelector('[data-field="count"]').textContent = makeupList.length;

  const container = view.getElementById('makeupContainer');
  if (makeupList.length === 0) {
    renderEmpty(container, 'ยังไม่มีกำหนดการกิจกรรมแก้ในขณะนี้');
  } else {
    const tableFrag = cloneTemplate('tpl-makeup-table');
    const tbody = tableFrag.querySelector('[data-tbody]');

    makeupList.forEach(a => {
      const row = cloneTemplate('tpl-makeup-row');
      const p = records.find(r => Number(r.activity_id) === Number(a.id));
      const isEnrolled = myEnrolledIds.has(Number(a.id));

      row.querySelector('[data-field="date"]').textContent = `📅 ${a.activity_date}`;
      row.querySelector('[data-field="time"]').textContent = `⏰ ${a.activity_time || '13:00 - 16:00 น.'}`;
      row.querySelector('[data-field="title"]').textContent = a.title;
      row.querySelector('[data-field="description"]').textContent = a.description || '';
      row.querySelector('[data-field="location"]').textContent = `📍 ${a.location}`;
      row.querySelector('[data-field="hours"]').textContent = `+${a.hours} ชม.`;

      const statusCell = row.querySelector('[data-field="statusCell"]');
      if (p) {
        statusCell.innerHTML = statusBadge(p.status);
      } else if (isEnrolled) {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = 'ลงทะเบียนแล้ว';
        statusCell.appendChild(tag);
      } else {
        const span = document.createElement('span');
        span.className = 'muted';
        span.textContent = 'ยังไม่ลงทะเบียน';
        statusCell.appendChild(span);
      }

      if (!isEnrolled && !p) {
        const enrollBtn = row.querySelector('[data-action="enroll"]');
        enrollBtn.classList.remove('hidden');
        enrollBtn.addEventListener('click', () => enrollActivity(a.id));
      } else if (!p || p.status === 'rejected') {
        const uploadBtn = row.querySelector('[data-action="go-upload"]');
        uploadBtn.classList.remove('hidden');
        uploadBtn.addEventListener('click', goToActivitiesTab);
      } else {
        row.querySelector('[data-submitted-label]').classList.remove('hidden');
      }

      tbody.appendChild(row);
    });

    container.replaceChildren(tableFrag);
  }

  area.replaceChildren(view);
}

function renderHistory(area, records) {
  const view = cloneTemplate('tpl-history-view');
  view.querySelector('[data-field="count"]').textContent = records.length;

  const container = view.getElementById('historyContainer');
  if (records.length === 0) {
    renderEmpty(container, 'คุณยังไม่มีประวัติการส่งหลักฐานกิจกรรม');
  } else {
    const tableFrag = cloneTemplate('tpl-history-table');
    const tbody = tableFrag.querySelector('[data-tbody]');

    records.forEach(r => {
      const row = cloneTemplate('tpl-history-row');
      row.querySelector('[data-field="title"]').textContent = r.activity_title;
      row.querySelector('[data-field="hours"]').textContent = `${r.hours} ชม.`;
      row.querySelector('[data-field="submittedAt"]').textContent = r.submitted_at || '-';

      const viewImgBtn = row.querySelector('[data-action="view-img"]');
      const emptyImg = row.querySelector('[data-empty-img]');
      if (r.evidence_url) {
        viewImgBtn.classList.remove('hidden');
        viewImgBtn.addEventListener('click', () => openImageModal(r.evidence_url, r.activity_title));
      } else {
        emptyImg.classList.remove('hidden');
      }

      row.querySelector('[data-field="statusBadge"]').innerHTML = statusBadge(r.status);

      const remarkEl = row.querySelector('[data-field="remark"]');
      if (r.status === 'rejected') {
        remarkEl.className = 'text-danger';
        remarkEl.textContent = r.reject_reason || '-';
      } else {
        remarkEl.className = 'muted';
        remarkEl.textContent = r.reviewed_by ? `ตรวจโดย ${r.reviewed_by}` : '-';
      }

      tbody.appendChild(row);
    });

    container.replaceChildren(tableFrag);
  }

  area.replaceChildren(view);
}

function renderStudentNotifications(area, notifications) {
  const view = cloneTemplate('tpl-notifications-view');
  view.querySelector('[data-field="count"]').textContent = notifications.length;

  const markAllBtn = view.getElementById('markAllReadBtn');
  if (notifications.some(n => !n.is_read)) {
    markAllBtn.classList.remove('hidden');
    markAllBtn.addEventListener('click', async () => {
      await api('/notifications/read-all', { method: 'PUT' });
      loadStudentTab('notifications');
    });
  }

  const body = view.getElementById('notifBody');
  if (notifications.length === 0) {
    renderEmpty(body, 'ยังไม่มีการแจ้งเตือนใหม่');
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
          loadStudentTab('notifications');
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

async function enrollActivity(activityId) {
  try {
    const res = await api(`/activities/${activityId}/enroll`, { method: 'POST' });
    showToast(res.message || 'สมัครเข้าร่วมกิจกรรมเรียบร้อยแล้ว');
    await loadStudentTab(currentStudentTab);
  } catch (e) {
    showToast(e.message, 'error');
  }
}

async function submitEvidence(activityId, dzKey = null, noteInputId = null) {
  const dz = evidenceDropzones[dzKey || activityId];
  const file = dz ? dz.getFile() : null;
  if (!file) return showToast('กรุณาเลือกรูปภาพหลักฐาน (JPG, PNG, WebP) ก่อนส่ง', 'error');

  const noteEl = document.getElementById(noteInputId || `note-${activityId}`);
  const form = new FormData();
  form.append('evidence', file);
  form.append('note', noteEl ? noteEl.value : '');

  try {
    const res = await api(`/activities/${activityId}/participate`, { method: 'POST', body: form });
    showToast(res.message || 'ส่งหลักฐานสำเร็จ');
    await loadStudentTab(currentStudentTab);
  } catch (e) {
    showToast(e.message, 'error');
  }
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