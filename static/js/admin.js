/* NK Academy — Teacher Admin Management Portal */

window.adminState = {
  tab: "overview",
  overview: null,
  students: [],
  courses: [],
  selectedWaIds: new Set(),
};

window.renderAdminPortal = async function (container, opts = {}) {
  if (opts.tab) window.adminState.tab = opts.tab;
  const ov = await window.api("/api/admin/overview");
  window.adminState.overview = ov;
  const tab = window.adminState.tab;
  const s = ov.stats;

  container.innerHTML = `
    <div class="portal-layout">
      <aside class="portal-sidebar">
        <div class="portal-user-box">
          <div class="avatar" style="background:linear-gradient(135deg,#0ea5e9,#1b1464); border:2px solid rgba(255,255,255,0.25);">NK</div>
          <div style="min-width:0;">
            <div style="font-weight:800; color:#fff;">Teacher Panel</div>
            <div style="font-size:0.74rem; color:#94a3b8;">NK Academy Admin</div>
          </div>
        </div>
        <div class="sidebar-label">Manage Academy</div>
        <button class="sidebar-btn ${tab === "overview" ? "active" : ""}" onclick="setAdminTab('overview')">${window.icon("grid", 17)} Overview</button>
        <button class="sidebar-btn ${tab === "students" ? "active" : ""}" onclick="setAdminTab('students')">${window.icon("users", 17)} Students <span class="sidebar-count">${s.students}</span></button>
        <button class="sidebar-btn ${tab === "courses" ? "active" : ""}" onclick="setAdminTab('courses')">${window.icon("video", 17)} Courses &amp; YouTube LMS</button>
        <button class="sidebar-btn ${tab === "assessments" ? "active" : ""}" onclick="setAdminTab('assessments')">${window.icon("clipboard", 17)} Quizzes &amp; Assignments ${s.pending_grading ? `<span class="sidebar-count">${s.pending_grading}</span>` : ""}</button>
        <button class="sidebar-btn ${tab === "timetable" ? "active" : ""}" onclick="setAdminTab('timetable')">${window.icon("calendar", 17)} Class Timetable</button>
        <button class="sidebar-btn ${tab === "whatsapp" ? "active" : ""}" onclick="setAdminTab('whatsapp')">${window.icon("whatsapp", 17)} Notices &amp; WhatsApp</button>
        <button class="sidebar-btn ${tab === "certificates" ? "active" : ""}" onclick="setAdminTab('certificates')">${window.icon("award", 17)} Badges &amp; Certificates ${s.pending_certs ? `<span class="sidebar-count">${s.pending_certs}</span>` : ""}</button>
        <button class="sidebar-btn ${tab === "inquiries" ? "active" : ""}" onclick="setAdminTab('inquiries')">${window.icon("mail", 17)} Inquiries ${s.new_inquiries ? `<span class="sidebar-count">${s.new_inquiries}</span>` : ""}</button>
        <button class="sidebar-btn ${tab === "settings" ? "active" : ""}" onclick="setAdminTab('settings')">${window.icon("settings", 17)} Settings</button>
      </aside>
      <main class="portal-main" id="admin-main"></main>
    </div>
  `;

  const main = document.getElementById("admin-main");
  if (tab === "overview") renderAdminOverview(main, ov);
  else if (tab === "students") await renderAdminStudents(main);
  else if (tab === "courses") await renderAdminCourses(main);
  else if (tab === "assessments") await renderAdminAssessments(main);
  else if (tab === "timetable") await renderAdminTimetable(main);
  else if (tab === "whatsapp") await renderAdminWhatsApp(main);
  else if (tab === "certificates") await renderAdminCertificates(main);
  else if (tab === "inquiries") await renderAdminInquiries(main);
  else if (tab === "settings") await renderAdminSettings(main);
};

window.setAdminTab = function (tab) {
  window.adminState.tab = tab;
  window.navigate("admin", { tab });
};

/* ---------- 1. OVERVIEW ---------- */
function renderAdminOverview(main, ov) {
  const s = ov.stats;
  main.innerHTML = `
    <div class="portal-header">
      <div>
        <h1>NK Academy Teacher Dashboard</h1>
        <p>Manage classes, YouTube LMS lessons, WhatsApp notices, badges, and certificate approvals.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn btn-whatsapp btn-sm" onclick="setAdminTab('whatsapp')">${window.icon("whatsapp", 16)} Send WhatsApp Notice</button>
        <button class="btn btn-primary btn-sm" onclick="setAdminTab('courses')">${window.icon("plus", 16)} Add YouTube Lesson</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div><div class="kpi-value">${s.students}</div><div class="kpi-label">Active Students</div></div>
        <div class="kpi-icon" style="background:var(--navy-100); color:var(--navy-900);">${window.icon("users", 22)}</div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-value">${s.lessons}</div><div class="kpi-label">YouTube Video Lessons</div></div>
        <div class="kpi-icon" style="background:var(--cyan-100); color:var(--cyan-600);">${window.icon("video", 22)}</div>
      </div>
      <div class="kpi-card" style="cursor:pointer;" onclick="setAdminTab('certificates')">
        <div><div class="kpi-value" style="color:var(--gold-600);">${s.pending_certs}</div><div class="kpi-label">Certs Pending Approval</div></div>
        <div class="kpi-icon" style="background:var(--gold-100); color:var(--gold-600);">${window.icon("award", 22)}</div>
      </div>
      <div class="kpi-card" style="cursor:pointer;" onclick="setAdminTab('assessments')">
        <div><div class="kpi-value" style="color:var(--emerald-600);">${s.pending_grading}</div><div class="kpi-label">Assignments to Grade</div></div>
        <div class="kpi-icon" style="background:var(--emerald-100); color:var(--emerald-600);">${window.icon("clipboard", 22)}</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="flex items-center justify-between mb-3">
          <h3 style="margin:0; color:var(--navy-950);">Certificate Approval Queue</h3>
          <button class="btn btn-outline btn-sm" onclick="setAdminTab('certificates')">View All</button>
        </div>
        ${ov.pending_certs.length ? ov.pending_certs.map((c) => `
          <div style="padding:12px 0; border-bottom:1px solid var(--border); display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <div>
              <div class="font-bold">${window.esc(c.student_name)} <span class="tag tag-gold">${window.esc(c.grade_label)}</span></div>
              <div class="text-xs text-muted">${window.esc(c.course_title)} • ${window.esc(c.cert_code)} • Score ${c.score_avg}%</div>
            </div>
            <div class="flex gap-2">
              <button class="btn btn-success btn-sm" onclick="quickApproveCert(${c.id}, '${window.esc(c.grade_label)}')">${window.icon("check", 14)} Approve</button>
              <button class="btn btn-outline btn-sm" onclick="setAdminTab('certificates')">Review</button>
            </div>
          </div>
        `).join("") : `<div class="text-sm text-muted">No certificates waiting for approval right now.</div>`}
      </div>

      <div class="card">
        <div class="flex items-center justify-between mb-3">
          <h3 style="margin:0; color:var(--navy-950);">Assignments Waiting Marks</h3>
          <button class="btn btn-outline btn-sm" onclick="setAdminTab('assessments')">Grade All</button>
        </div>
        ${ov.pending_submissions.length ? ov.pending_submissions.map((sub) => `
          <div style="padding:12px 0; border-bottom:1px solid var(--border); display:flex; align-items:center; justify-content:space-between; gap:10px;">
            <div>
              <div class="font-bold">${window.esc(sub.student_name)}</div>
              <div class="text-xs text-muted">${window.esc(sub.assignment_title)} • ${window.esc(sub.course_title)}</div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="setAdminTab('assessments')">Grade</button>
          </div>
        `).join("") : `<div class="text-sm text-muted">All submitted assignments have been graded!</div>`}
      </div>
    </div>

    <div class="grid-2 mt-3">
      <div class="card">
        <h3 style="margin:0 0 12px; color:var(--navy-950);">Recent Enrollment Inquiries</h3>
        ${ov.recent_inquiries.length ? ov.recent_inquiries.slice(0, 4).map((inq) => `
          <div style="padding:10px 0; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div>
              <div class="font-bold text-sm">${window.esc(inq.student_name)} <span class="tag ${inq.status === "new" ? "tag-gold" : "tag-green"}">${window.esc(inq.status)}</span></div>
              <div class="text-xs text-muted">${window.esc(inq.course_interest)} • ${window.esc(inq.mode)} • ${window.esc(inq.phone)}</div>
            </div>
            <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${window.waLink(inq.phone, `Hello ${inq.parent_name || inq.student_name}! Thank you for contacting NK Academy about ${inq.course_interest}.`)}">${window.icon("whatsapp", 14)}</a>
          </div>
        `).join("") : `<div class="text-sm text-muted">No inquiries yet.</div>`}
      </div>

      <div class="card">
        <h3 style="margin:0 0 12px; color:var(--navy-950);">Recent WhatsApp Broadcasts</h3>
        ${ov.recent_wa_logs.length ? ov.recent_wa_logs.map((lg) => `
          <div style="padding:10px 0; border-bottom:1px solid var(--border);">
            <div class="font-bold text-sm">${window.esc(lg.title)} <span class="tag tag-cyan">${window.esc(lg.channel)}</span></div>
            <div class="text-xs text-muted">${lg.recipient_count} recipients • ${window.esc((lg.created_at || "").slice(0, 16))}</div>
          </div>
        `).join("") : `<div class="text-sm text-muted">No WhatsApp messages sent yet.</div>`}
      </div>
    </div>
  `;
}

/* ---------- 2. STUDENTS CRUD ---------- */
async function renderAdminStudents(main) {
  const [{ students }, { courses }] = await Promise.all([
    window.api("/api/admin/students"),
    window.api("/api/admin/courses"),
  ]);
  window.adminState.students = students;
  window.adminState.courses = courses;

  main.innerHTML = `
    <div class="portal-header">
      <div><h1>Students Management</h1><p>Manage registered students, parent WhatsApp numbers, and course enrollments.</p></div>
      <button class="btn btn-primary" onclick="openStudentFormModal()">${window.icon("plus", 16)} Add New Student</button>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Grade / Mode</th>
            <th>Parent &amp; WhatsApp</th>
            <th>Enrolled Courses</th>
            <th>Progress</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${students.map((st) => `
            <tr>
              <td>
                <div class="font-bold" style="color:var(--navy-950);">${window.esc(st.name)}</div>
                <div class="text-xs text-muted">${window.esc(st.student_code)} • ${window.esc(st.email)}</div>
              </td>
              <td>
                <span class="tag tag-navy">${window.esc(st.grade)}</span>
                <span class="tag ${st.mode === "Online" ? "tag-cyan" : "tag-green"}">${window.esc(st.mode)}</span>
              </td>
              <td>
                <div class="text-sm">${window.esc(st.parent_name || "—")}</div>
                <div class="text-xs font-bold">${window.esc(st.phone || "No phone")}</div>
              </td>
              <td class="text-xs">${st.courses.map((c) => `<span class="tag tag-gray" style="margin:2px;">${window.esc(c.title)}</span>`).join("") || "None"}</td>
              <td class="text-xs">
                <div><strong>${st.lessons_done}</strong> lessons</div>
                <div><strong>${st.badge_count}</strong> badges • <strong>${st.cert_count}</strong> certs</div>
              </td>
              <td>
                <div class="flex gap-2">
                  ${st.phone ? `<a class="btn btn-whatsapp btn-sm" title="Message on WhatsApp" target="_blank" rel="noopener" href="${window.waLink(st.phone, `Hello ${st.parent_name || st.name}, message from NK Academy:`)}">${window.icon("whatsapp", 14)}</a>` : ""}
                  <button class="btn btn-outline btn-sm" onclick="openStudentFormModal(${st.id})">${window.icon("edit", 14)}</button>
                  <button class="btn btn-danger btn-sm" onclick="deleteStudent(${st.id})">${window.icon("trash", 14)}</button>
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

window.openStudentFormModal = function (id = null) {
  const st = id ? window.adminState.students.find((s) => s.id === id) : null;
  const courses = window.adminState.courses || [];
  const selectedIds = new Set(st ? st.course_ids : []);
  const html = `
    <form id="admin-student-form">
      <div class="form-grid">
        <div class="form-group"><label>Student Name *</label><input class="input" name="name" value="${window.esc(st?.name || "")}" required /></div>
        <div class="form-group"><label>Email *</label><input class="input" name="email" type="email" value="${window.esc(st?.email || "")}" ${st ? "disabled" : "required"} /></div>
        <div class="form-group"><label>WhatsApp / Phone *</label><input class="input" name="phone" placeholder="071 XXXXXXX" value="${window.esc(st?.phone || "")}" required /></div>
        <div class="form-group"><label>Parent Name</label><input class="input" name="parent_name" value="${window.esc(st?.parent_name || "")}" /></div>
        <div class="form-group"><label>Grade</label><input class="input" name="grade" value="${window.esc(st?.grade || "Grade 6")}" /></div>
        <div class="form-group">
          <label>Class Mode</label>
          <select class="select" name="mode">
            ${["Physical", "Online", "Both"].map((m) => `<option value="${m}" ${st?.mode === m ? "selected" : ""}>${m}</option>`).join("")}
          </select>
        </div>
        ${!st ? `<div class="form-group"><label>Initial Password</label><input class="input" name="password" value="student123" /></div>` : ""}
      </div>
      <div class="form-group mt-2">
        <label>Enrolled Courses</label>
        <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:6px; background:var(--bg); padding:10px; border-radius:10px;">
          ${courses.map((c) => `
            <label style="display:flex; gap:8px; align-items:center; font-weight:500; font-size:0.85rem; cursor:pointer;">
              <input type="checkbox" name="course_ids" value="${c.id}" ${selectedIds.has(c.id) ? "checked" : ""} /> ${window.esc(c.title)}
            </label>
          `).join("")}
        </div>
      </div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">${st ? "Save Changes" : "Add Student"}</button>
      </div>
    </form>
  `;
  window.openModal(st ? "Edit Student" : "Add New Student", html, { wide: true });
  document.getElementById("admin-student-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      name: fd.get("name"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      parent_name: fd.get("parent_name"),
      grade: fd.get("grade"),
      mode: fd.get("mode"),
      password: fd.get("password"),
      course_ids: fd.getAll("course_ids").map(Number),
    };
    try {
      await window.api(st ? `/api/admin/students/${st.id}` : "/api/admin/students", {
        method: st ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      window.toast(st ? "Student updated!" : "Student added!", "success");
      window.closeModal();
      renderAdminStudents(document.getElementById("admin-main"));
    } catch (err) {
      window.toast(err.message, "error");
    }
  };
};

window.deleteStudent = async function (id) {
  if (!confirm("Delete this student and all their records?")) return;
  await window.api(`/api/admin/students/${id}`, { method: "DELETE" });
  window.toast("Student removed.", "info");
  renderAdminStudents(document.getElementById("admin-main"));
};

/* ---------- 3. COURSES & YOUTUBE LMS ---------- */
async function renderAdminCourses(main) {
  const { courses } = await window.api("/api/admin/courses");
  window.adminState.courses = courses;

  main.innerHTML = `
    <div class="portal-header">
      <div><h1>Courses &amp; YouTube Video LMS</h1><p>Paste your uploaded YouTube video links for each lesson — they embed automatically in the Student LMS!</p></div>
      <div class="flex gap-2">
        <button class="btn btn-cyan btn-sm" onclick="openLessonFormModal()">${window.icon("video", 15)} Add YouTube Lesson</button>
        <button class="btn btn-primary btn-sm" onclick="openCourseFormModal()">${window.icon("plus", 15)} New Course</button>
      </div>
    </div>

    <div style="display:grid; gap:18px;">
      ${courses.map((c) => `
        <div class="card">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div>
              <span class="tag tag-navy">${window.esc(c.category)}</span>
              <span class="tag tag-cyan">${window.esc(c.grade_range)}</span>
              <span class="tag tag-gray">Rs. ${Number(c.fee_lkr).toLocaleString()}/mo • ${c.student_count} students</span>
              <h3 style="margin:6px 0 0; color:var(--navy-950);">${window.esc(c.title)}</h3>
            </div>
            <div class="flex gap-2">
              <button class="btn btn-primary btn-sm" onclick="openLessonFormModal(null, ${c.id})">${window.icon("plus", 14)} Add Lesson</button>
              <button class="btn btn-outline btn-sm" onclick="openCourseFormModal(${c.id})">${window.icon("edit", 14)}</button>
            </div>
          </div>
          ${c.lessons.length ? `
            <div class="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Module &amp; Lesson Title</th><th>YouTube Link</th><th>Duration</th><th>Actions</th></tr></thead>
                <tbody>
                  ${c.lessons.map((l) => `
                    <tr>
                      <td>${l.sort_order}</td>
                      <td>
                        <div class="font-bold">${window.esc(l.title)}</div>
                        <div class="text-xs text-muted">${window.esc(l.module_name)}</div>
                      </td>
                      <td class="text-xs">
                        ${l.youtube_id ? `<span class="tag tag-green">ID: ${window.esc(l.youtube_id)}</span>` : `<span class="tag tag-rose">Invalid URL</span>`}
                        ${l.youtube_url ? ` <a href="${window.esc(l.youtube_url)}" target="_blank" rel="noopener" style="color:var(--cyan-600); font-weight:700;">Open</a>` : ""}
                      </td>
                      <td>${l.duration_mins} min</td>
                      <td>
                        <div class="flex gap-2">
                          <button class="btn btn-outline btn-sm" onclick="openLessonFormModal(${l.id}, ${c.id})">${window.icon("edit", 14)}</button>
                          <button class="btn btn-danger btn-sm" onclick="deleteLesson(${l.id})">${window.icon("trash", 14)}</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          ` : `<div class="text-sm text-muted">No lessons yet — click "Add Lesson" to paste a YouTube video link.</div>`}
        </div>
      `).join("")}
    </div>
  `;
}

window.openCourseFormModal = function (id = null) {
  const c = id ? window.adminState.courses.find((x) => x.id === id) : null;
  const html = `
    <form id="course-form">
      <div class="form-grid">
        <div class="form-group"><label>Course Title *</label><input class="input" name="title" value="${window.esc(c?.title || "")}" required /></div>
        <div class="form-group"><label>Sinhala Title (optional)</label><input class="input" name="title_si" value="${window.esc(c?.title_si || "")}" /></div>
        <div class="form-group">
          <label>Category</label>
          <select class="select" name="category">
            ${["ICT", "Robotics", "Productivity", "Digital Skills", "Google Workspace"].map((k) => `<option value="${k}" ${c?.category === k ? "selected" : ""}>${k}</option>`).join("")}
          </select>
        </div>
        <div class="form-group"><label>Grade Range</label><input class="input" name="grade_range" value="${window.esc(c?.grade_range || "Grade 6 – 9")}" /></div>
        <div class="form-group"><label>Duration (Weeks)</label><input class="input" type="number" name="duration_weeks" value="${c?.duration_weeks || 12}" /></div>
        <div class="form-group"><label>Monthly Fee (LKR)</label><input class="input" type="number" name="fee_lkr" value="${c?.fee_lkr || 2500}" /></div>
        <div class="form-group"><label>Mode</label><input class="input" name="mode" value="${window.esc(c?.mode || "Physical & Online")}" /></div>
        <div class="form-group"><label>Card Accent Color</label><input class="input" type="color" name="accent_color" value="${c?.accent_color || "#0ea5e9"}" /></div>
      </div>
      <div class="form-group"><label>Description</label><textarea class="textarea" name="description">${window.esc(c?.description || "")}</textarea></div>
      <div class="form-group"><label>Highlights (one per line)</label><textarea class="textarea" name="highlights">${window.esc((c?.highlights || []).join("\n"))}</textarea></div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">${c ? "Update Course" : "Create Course"}</button>
      </div>
    </form>
  `;
  window.openModal(c ? "Edit Course" : "Create New Course", html, { wide: true });
  document.getElementById("course-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    await window.api(c ? `/api/admin/courses/${c.id}` : "/api/admin/courses", {
      method: c ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    window.toast("Course saved!", "success");
    window.publicState.overview = null;
    window.closeModal();
    renderAdminCourses(document.getElementById("admin-main"));
  };
};

window.openLessonFormModal = function (lessonId = null, defaultCourseId = null) {
  const courses = window.adminState.courses;
  let lesson = null;
  if (lessonId) {
    for (const c of courses) {
      const found = c.lessons.find((l) => l.id === lessonId);
      if (found) { lesson = found; defaultCourseId = c.id; break; }
    }
  }
  const html = `
    <form id="lesson-form">
      <div class="form-group">
        <label>Course *</label>
        <select class="select" name="course_id" ${lesson ? "disabled" : ""}>
          ${courses.map((c) => `<option value="${c.id}" ${c.id === defaultCourseId ? "selected" : ""}>${window.esc(c.title)}</option>`).join("")}
        </select>
      </div>
      <div class="form-grid">
        <div class="form-group"><label>Module Name</label><input class="input" name="module_name" value="${window.esc(lesson?.module_name || "Module 1")}" /></div>
        <div class="form-group"><label>Order #</label><input class="input" type="number" name="sort_order" value="${lesson?.sort_order || 1}" /></div>
      </div>
      <div class="form-group"><label>Lesson Title *</label><input class="input" name="title" placeholder="e.g. 1. Intro to Google Drive" value="${window.esc(lesson?.title || "")}" required /></div>
      <div class="form-group"><label>Sinhala Subtitle (optional)</label><input class="input" name="title_si" value="${window.esc(lesson?.title_si || "")}" /></div>
      <div class="form-group">
        <label>YouTube Video Link * (watch, youtu.be, shorts, or embed URL)</label>
        <input class="input" name="youtube_url" id="yt-url-input" placeholder="https://www.youtube.com/watch?v=..." value="${window.esc(lesson?.youtube_url || "")}" required />
        <div id="yt-live-preview" class="mt-2"></div>
      </div>
      <div class="form-grid">
        <div class="form-group"><label>Duration (minutes)</label><input class="input" type="number" name="duration_mins" value="${lesson?.duration_mins || 20}" /></div>
        <div class="form-group"><label>Notes PDF / Drive Link (optional)</label><input class="input" name="notes_url" placeholder="https://drive.google.com/..." value="${window.esc(lesson?.notes_url || "")}" /></div>
      </div>
      <div class="form-group"><label>Short Summary</label><textarea class="textarea" name="summary">${window.esc(lesson?.summary || "")}</textarea></div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">${lesson ? "Save Lesson" : "Add YouTube Lesson"}</button>
      </div>
    </form>
  `;
  window.openModal(lesson ? "Edit YouTube Lesson" : "Add YouTube Video Lesson", html, { wide: true });

  const ytInput = document.getElementById("yt-url-input");
  const prev = document.getElementById("yt-live-preview");
  const updatePrev = () => {
    const id = window.extractYouTubeId(ytInput.value);
    prev.innerHTML = id ? `<span class="tag tag-green">${window.icon("check", 13)} Valid YouTube Video ID detected: ${id}</span>` : ytInput.value ? `<span class="tag tag-rose">Could not detect YouTube video ID</span>` : "";
  };
  ytInput.oninput = updatePrev;
  updatePrev();

  document.getElementById("lesson-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    if (!lesson && !payload.course_id) payload.course_id = defaultCourseId;
    try {
      await window.api(lesson ? `/api/admin/lessons/${lesson.id}` : "/api/admin/lessons", {
        method: lesson ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      window.toast("YouTube lesson saved!", "success");
      window.closeModal();
      renderAdminCourses(document.getElementById("admin-main"));
    } catch (err) {
      window.toast(err.message, "error");
    }
  };
};

window.deleteLesson = async function (id) {
  if (!confirm("Delete this video lesson?")) return;
  await window.api(`/api/admin/lessons/${id}`, { method: "DELETE" });
  window.toast("Lesson deleted.", "info");
  renderAdminCourses(document.getElementById("admin-main"));
};

/* ---------- 4. QUIZZES & ASSIGNMENTS ---------- */
async function renderAdminAssessments(main) {
  const [qRes, aRes, cRes] = await Promise.all([
    window.api("/api/admin/quizzes"),
    window.api("/api/admin/assignments"),
    window.api("/api/admin/courses"),
  ]);
  window.adminState.courses = cRes.courses;

  main.innerHTML = `
    <div class="portal-header">
      <div><h1>Quizzes &amp; Assignments</h1><p>Create auto-graded MCQ quizzes and grade student practical assignments.</p></div>
      <div class="flex gap-2">
        <button class="btn btn-cyan btn-sm" onclick="openNewQuizModal()">${window.icon("zap", 15)} Create Quiz</button>
        <button class="btn btn-primary btn-sm" onclick="openNewAssignmentModal()">${window.icon("plus", 15)} New Assignment</button>
      </div>
    </div>

    <h3 style="margin:0 0 10px; color:var(--navy-950);">Student Assignment Submissions (${aRes.submissions.length})</h3>
    <div class="table-wrap mb-3">
      <table>
        <thead><tr><th>Student</th><th>Assignment</th><th>Answer / Link</th><th>Status / Marks</th><th>Action</th></tr></thead>
        <tbody>
          ${aRes.submissions.length ? aRes.submissions.map((sub) => `
            <tr>
              <td><div class="font-bold">${window.esc(sub.student_name)}</div><div class="text-xs text-muted">${window.esc(sub.course_title)}</div></td>
              <td class="font-bold text-sm">${window.esc(sub.assignment_title)}</td>
              <td class="text-xs">
                <div>${window.esc((sub.submission_text || "").slice(0, 80))}</div>
                ${sub.submission_url ? `<a href="${window.esc(sub.submission_url)}" target="_blank" rel="noopener" style="color:var(--cyan-600); font-weight:700;">Open Link ${window.icon("external", 12)}</a>` : ""}
              </td>
              <td>${sub.status === "graded" ? `<span class="tag tag-green">${sub.marks}/${sub.max_marks}</span>` : `<span class="tag tag-gold">Needs Grading</span>`}</td>
              <td><button class="btn btn-primary btn-sm" onclick="openGradeModal(${sub.id}, ${sub.max_marks}, ${sub.marks ?? "''"}, '${window.esc(sub.feedback || "").replace(/'/g, "\\'")}')">Grade</button></td>
            </tr>
          `).join("") : `<tr><td colspan="5" class="text-muted" style="text-align:center;">No submissions yet.</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 style="margin:0 0 12px; color:var(--navy-950);">Active Quizzes (${qRes.quizzes.length})</h3>
        ${qRes.quizzes.map((q) => `
          <div style="padding:10px 0; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="font-bold text-sm">${window.esc(q.title)}</div>
              <div class="text-xs text-muted">${window.esc(q.course_title)} • ${q.question_count} Qs • Pass ${q.pass_score}% • ${q.attempt_count} attempts</div>
            </div>
            <button class="btn btn-danger btn-sm" onclick="deleteQuiz(${q.id})">${window.icon("trash", 14)}</button>
          </div>
        `).join("")}
      </div>
      <div class="card">
        <h3 style="margin:0 0 12px; color:var(--navy-950);">Assignments (${aRes.assignments.length})</h3>
        ${aRes.assignments.map((a) => `
          <div style="padding:10px 0; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="font-bold text-sm">${window.esc(a.title)}</div>
              <div class="text-xs text-muted">${window.esc(a.course_title)} • Due ${window.esc(a.due_date || "Any")} • ${a.submission_count} submissions</div>
            </div>
            <button class="btn btn-danger btn-sm" onclick="deleteAssignment(${a.id})">${window.icon("trash", 14)}</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

window.openGradeModal = function (subId, maxMarks, currentMarks, feedback) {
  const html = `
    <form id="grade-form">
      <div class="form-group"><label>Marks (out of ${maxMarks}) *</label><input class="input" type="number" name="marks" min="0" max="${maxMarks}" value="${currentMarks || 85}" required /></div>
      <div class="form-group"><label>Feedback for Student</label><textarea class="textarea" name="feedback" placeholder="Great work! Keep it up...">${window.esc(feedback)}</textarea></div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-success">${window.icon("check", 15)} Save Grade &amp; Award Star Badge</button>
      </div>
    </form>
  `;
  window.openModal("Grade Student Assignment", html);
  document.getElementById("grade-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.status = "graded";
    await window.api(`/api/admin/submissions/${subId}/grade`, { method: "PUT", body: JSON.stringify(payload) });
    window.toast("Assignment graded & Assignment Star badge unlocked!", "success");
    window.closeModal();
    renderAdminAssessments(document.getElementById("admin-main"));
  };
};

window.openNewAssignmentModal = function () {
  const courses = window.adminState.courses;
  const html = `
    <form id="new-assign-form">
      <div class="form-group"><label>Course</label><select class="select" name="course_id">${courses.map((c) => `<option value="${c.id}">${window.esc(c.title)}</option>`).join("")}</select></div>
      <div class="form-group"><label>Assignment Title *</label><input class="input" name="title" required /></div>
      <div class="form-group"><label>Instructions</label><textarea class="textarea" name="instructions" required></textarea></div>
      <div class="form-grid">
        <div class="form-group"><label>Due Date</label><input class="input" type="date" name="due_date" /></div>
        <div class="form-group"><label>Max Marks</label><input class="input" type="number" name="max_marks" value="100" /></div>
      </div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Create Assignment</button>
      </div>
    </form>
  `;
  window.openModal("Create Assignment", html);
  document.getElementById("new-assign-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    await window.api("/api/admin/assignments", { method: "POST", body: JSON.stringify(payload) });
    window.toast("Assignment created!", "success");
    window.closeModal();
    renderAdminAssessments(document.getElementById("admin-main"));
  };
};

window.openNewQuizModal = function () {
  const courses = window.adminState.courses;
  const html = `
    <form id="new-quiz-form">
      <div class="form-grid">
        <div class="form-group"><label>Course</label><select class="select" name="course_id">${courses.map((c) => `<option value="${c.id}">${window.esc(c.title)}</option>`).join("")}</select></div>
        <div class="form-group"><label>Pass Score (%)</label><input class="input" type="number" name="pass_score" value="60" min="10" max="100" /></div>
      </div>
      <div class="form-group"><label>Quiz Title *</label><input class="input" name="title" placeholder="e.g. MS Excel Basics Quiz" required /></div>
      <div class="form-group"><label>Description</label><input class="input" name="description" /></div>
      <div id="quiz-q-builder">
        ${buildQuizQRow(1)}
        ${buildQuizQRow(2)}
      </div>
      <button type="button" class="btn btn-outline btn-sm mb-3" onclick="addQuizBuilderRow()">${window.icon("plus", 14)} Add Another Question</button>
      <div class="flex justify-between mt-2">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Save Quiz</button>
      </div>
    </form>
  `;
  window.openModal("Create Auto-Graded MCQ Quiz", html, { wide: true });
  document.getElementById("new-quiz-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const questions = [];
    e.target.querySelectorAll(".qq-row").forEach((row) => {
      const q = row.querySelector('[data-f="q"]').value.trim();
      if (!q) return;
      questions.push({
        question: q,
        option_a: row.querySelector('[data-f="a"]').value.trim(),
        option_b: row.querySelector('[data-f="b"]').value.trim(),
        option_c: row.querySelector('[data-f="c"]').value.trim(),
        option_d: row.querySelector('[data-f="d"]').value.trim(),
        correct_option: row.querySelector('[data-f="ok"]').value,
        explanation: row.querySelector('[data-f="exp"]').value.trim(),
      });
    });
    await window.api("/api/admin/quizzes", {
      method: "POST",
      body: JSON.stringify({
        course_id: fd.get("course_id"),
        title: fd.get("title"),
        description: fd.get("description"),
        pass_score: fd.get("pass_score"),
        questions,
      }),
    });
    window.toast("Quiz created!", "success");
    window.closeModal();
    renderAdminAssessments(document.getElementById("admin-main"));
  };
};

function buildQuizQRow(num) {
  return `
    <div class="card qq-row mb-2" style="padding:14px; background:var(--bg);">
      <div class="form-group"><label>Question ${num}</label><input class="input" data-f="q" placeholder="Enter question text..." required /></div>
      <div class="form-grid">
        <input class="input" data-f="a" placeholder="Option A" required />
        <input class="input" data-f="b" placeholder="Option B" required />
        <input class="input" data-f="c" placeholder="Option C" required />
        <input class="input" data-f="d" placeholder="Option D" required />
      </div>
      <div class="form-grid mt-2">
        <select class="select" data-f="ok"><option value="A">Correct: A</option><option value="B">Correct: B</option><option value="C">Correct: C</option><option value="D">Correct: D</option></select>
        <input class="input" data-f="exp" placeholder="Explanation (optional)" />
      </div>
    </div>
  `;
}
window.addQuizBuilderRow = function () {
  const b = document.getElementById("quiz-q-builder");
  const count = b.querySelectorAll(".qq-row").length + 1;
  b.insertAdjacentHTML("beforeend", buildQuizQRow(count));
};
window.deleteQuiz = async function (id) {
  if (!confirm("Delete this quiz?")) return;
  await window.api(`/api/admin/quizzes/${id}`, { method: "DELETE" });
  renderAdminAssessments(document.getElementById("admin-main"));
};
window.deleteAssignment = async function (id) {
  if (!confirm("Delete this assignment?")) return;
  await window.api(`/api/admin/assignments/${id}`, { method: "DELETE" });
  renderAdminAssessments(document.getElementById("admin-main"));
};

/* ---------- 5. TIMETABLE CRUD ---------- */
async function renderAdminTimetable(main) {
  const [{ timetable }, { courses }] = await Promise.all([
    window.api("/api/timetable"),
    window.api("/api/admin/courses"),
  ]);
  window.adminState.courses = courses;
  window.adminState.timetable = timetable;

  main.innerHTML = `
    <div class="portal-header">
      <div><h1>Class Timetable</h1><p>Updates here reflect immediately on the public website and Student Portal.</p></div>
      <button class="btn btn-primary" onclick="openTimetableModal()">${window.icon("plus", 16)} Add Class Slot</button>
    </div>
    <!-- Desktop / Large Tablet Table -->
    <div class="table-wrap tt-desktop">
      <table>
        <thead><tr><th>Day</th><th>Time</th><th>Class</th><th>Mode</th><th>Venue / Meet Link</th><th>Actions</th></tr></thead>
        <tbody>
          ${timetable.map((r) => `
            <tr>
              <td class="font-bold" style="white-space:nowrap;">${window.esc(r.day_of_week)}</td>
              <td style="white-space:nowrap;">${window.esc(r.start_time)} – ${window.esc(r.end_time)}</td>
              <td><div class="font-bold">${window.esc(r.title)}</div><div class="text-xs text-muted">${window.esc(r.grade_label)} ${r.teacher_note ? `• ${window.esc(r.teacher_note)}` : ""}</div></td>
              <td><span class="tag ${r.mode === "Online" ? "tag-cyan" : "tag-green"}">${window.esc(r.mode)}</span></td>
              <td class="text-xs" style="word-break:break-word;">${window.esc(r.location_or_link)}</td>
              <td>
                <div class="flex gap-2">
                  <button class="btn btn-outline btn-sm" onclick="openTimetableModal(${r.id})">${window.icon("edit", 14)}</button>
                  <button class="btn btn-danger btn-sm" onclick="deleteTimetableSlot(${r.id})">${window.icon("trash", 14)}</button>
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    <!-- Mobile / Small Tablet Native Cards -->
    <div class="tt-mobile">
      ${timetable.map((r) => {
        const isOnline = r.mode === "Online";
        return `
          <div class="tt-card ${isOnline ? "is-online" : "is-physical"}">
            <div class="tt-card-top">
              <div class="tt-card-daytime">
                <span class="tt-day">${window.esc(r.day_of_week)}</span>
                <span class="tt-time">${window.icon("clock", 13)} ${window.esc(r.start_time)} – ${window.esc(r.end_time)}</span>
              </div>
              <span class="tag ${isOnline ? "tag-cyan" : "tag-green"}">${window.esc(r.mode)}</span>
            </div>
            <div class="tt-card-title">${window.esc(r.title)}</div>
            <div class="tt-card-note">${window.esc(r.grade_label || "All")} ${r.teacher_note ? `• ${window.esc(r.teacher_note)}` : ""}</div>
            <div class="tt-card-meta">
              <span class="tt-venue">${window.icon(isOnline ? "video" : "map", 13)} ${window.esc(r.location_or_link || "—")}</span>
              <div class="flex gap-2">
                <button class="btn btn-outline btn-sm" onclick="openTimetableModal(${r.id})">${window.icon("edit", 14)} Edit</button>
                <button class="btn btn-danger btn-sm" onclick="deleteTimetableSlot(${r.id})">${window.icon("trash", 14)}</button>
              </div>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

window.openTimetableModal = function (id = null) {
  const r = id ? window.adminState.timetable.find((x) => x.id === id) : null;
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const html = `
    <form id="tt-form">
      <div class="form-group"><label>Class Title *</label><input class="input" name="title" value="${window.esc(r?.title || "")}" placeholder="e.g. Grade 10 O/L ICT" required /></div>
      <div class="form-grid">
        <div class="form-group"><label>Linked Course</label><select class="select" name="course_id"><option value="">None</option>${window.adminState.courses.map((c) => `<option value="${c.id}" ${r?.course_id === c.id ? "selected" : ""}>${window.esc(c.title)}</option>`).join("")}</select></div>
        <div class="form-group"><label>Grade Label</label><input class="input" name="grade_label" value="${window.esc(r?.grade_label || "Grade 10 – 11")}" /></div>
        <div class="form-group"><label>Day</label><select class="select" name="day_of_week">${days.map((d) => `<option value="${d}" ${r?.day_of_week === d ? "selected" : ""}>${d}</option>`).join("")}</select></div>
        <div class="form-group"><label>Mode</label><select class="select" name="mode"><option value="Physical" ${r?.mode === "Physical" ? "selected" : ""}>Physical</option><option value="Online" ${r?.mode === "Online" ? "selected" : ""}>Online</option></select></div>
        <div class="form-group"><label>Start Time</label><input class="input" type="time" name="start_time" value="${r?.start_time || "10:00"}" required /></div>
        <div class="form-group"><label>End Time</label><input class="input" type="time" name="end_time" value="${r?.end_time || "12:00"}" required /></div>
      </div>
      <div class="form-group"><label>Room / Google Meet / Zoom Link</label><input class="input" name="location_or_link" value="${window.esc(r?.location_or_link || "")}" placeholder="NK Lab OR https://meet.google.com/..." /></div>
      <div class="form-group"><label>Teacher Note</label><input class="input" name="teacher_note" value="${window.esc(r?.teacher_note || "")}" /></div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Save Class Slot</button>
      </div>
    </form>
  `;
  window.openModal(r ? "Edit Class Slot" : "Add Class Timetable Slot", html, { wide: true });
  document.getElementById("tt-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    await window.api(r ? `/api/admin/timetable/${r.id}` : "/api/admin/timetable", { method: r ? "PUT" : "POST", body: JSON.stringify(payload) });
    window.toast("Timetable updated!", "success");
    window.publicState.overview = null;
    window.closeModal();
    renderAdminTimetable(document.getElementById("admin-main"));
  };
};

window.deleteTimetableSlot = async function (id) {
  if (!confirm("Remove this class slot?")) return;
  await window.api(`/api/admin/timetable/${id}`, { method: "DELETE" });
  window.publicState.overview = null;
  renderAdminTimetable(document.getElementById("admin-main"));
};

/* ---------- 6. ANNOUNCEMENTS & WHATSAPP SENDER ---------- */
async function renderAdminWhatsApp(main) {
  const [stRes, annRes, logRes, cRes] = await Promise.all([
    window.api("/api/admin/students"),
    window.api("/api/announcements"),
    window.api("/api/admin/whatsapp/logs"),
    window.api("/api/admin/courses"),
  ]);
  window.adminState.students = stRes.students;
  window.adminState.courses = cRes.courses;
  if (window.adminState.selectedWaIds.size === 0) {
    stRes.students.forEach((s) => { if (s.phone) window.adminState.selectedWaIds.add(s.id); });
  }

  main.innerHTML = `
    <div class="portal-header">
      <div><h1>Special Announcements &amp; WhatsApp Sender</h1><p>Post notices on the website AND send them straight to parents/students via WhatsApp!</p></div>
    </div>

    <div class="grid-2" style="align-items:start;">
      <!-- WhatsApp Message Composer -->
      <div class="card">
        <div class="flex items-center gap-2 mb-3">
          <span class="mini-icon" style="background:var(--whatsapp); color:#063b1c;">${window.icon("whatsapp", 18)}</span>
          <h3 style="margin:0; color:var(--navy-950);">WhatsApp Broadcast Composer</h3>
        </div>
        <div class="form-group">
          <label>Quick Message Templates</label>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-outline btn-sm" onclick="applyWaTemplate('reminder')">Class Reminder</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="applyWaTemplate('notice')">Special Notice</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="applyWaTemplate('video')">New Video Lesson</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="applyWaTemplate('cert')">Certificate Ready!</button>
          </div>
        </div>
        <div class="form-group">
          <label>Message Title (for log)</label>
          <input class="input" id="wa-title" value="Class Reminder" />
        </div>
        <div class="form-group">
          <label>Message Text</label>
          <textarea class="textarea" id="wa-message" style="min-height:125px;" oninput="updateWaPreview()">Hello Parents &amp; Students! 👋\n\nReminder: Tomorrow's NK Academy class will run on the usual schedule. Please check the timetable &amp; bring your notebook.\n\n— NK Academy | 071 2537212 / 071 2537210</textarea>
        </div>

        <div class="wa-preview mb-3">
          <div class="text-xs font-bold mb-1" style="color:#065f46;">WhatsApp Preview</div>
          <div class="wa-bubble" id="wa-bubble-preview"></div>
        </div>

        <div class="form-group">
          <div class="flex justify-between items-center mb-1">
            <label>Select Recipients (${stRes.students.length} students)</label>
            <div class="flex gap-2">
              <button type="button" class="btn btn-outline btn-sm" onclick="waSelectAll(true)">All</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="waSelectAll(false)">Clear</button>
            </div>
          </div>
          <div class="recipient-list" id="wa-recipient-list">
            ${stRes.students.map((st) => `
              <label class="recipient-row" style="cursor:pointer;">
                <span class="flex items-center gap-2">
                  <input type="checkbox" class="wa-rec-cb" value="${st.id}" data-name="${window.esc(st.name)}" data-phone="${window.esc(st.phone)}" ${window.adminState.selectedWaIds.has(st.id) ? "checked" : ""} />
                  <span><strong>${window.esc(st.name)}</strong> <span class="text-xs text-muted">(${window.esc(st.grade)} • ${window.esc(st.mode)})</span></span>
                </span>
                <span class="text-xs font-bold">${window.esc(st.phone || "No phone")}</span>
              </label>
            `).join("")}
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-whatsapp" style="flex:1;" onclick="prepareWhatsAppSend()">
            ${window.icon("send", 16)} Generate WhatsApp Send Links
          </button>
          <button type="button" class="btn btn-outline" onclick="copyWaGroupText()">
            ${window.icon("copy", 16)} Copy for Group
          </button>
        </div>

        <div id="wa-send-queue" class="mt-3"></div>
      </div>

      <!-- Post Website Announcement -->
      <div>
        <form class="card mb-3" id="new-ann-form">
          <h3 style="margin:0 0 12px; color:var(--navy-950);">Post Special Announcement</h3>
          <div class="form-group"><label>Title *</label><input class="input" name="title" placeholder="e.g. Extra Revision Class This Sunday" required /></div>
          <div class="form-group"><label>Sinhala Title (optional)</label><input class="input" name="title_si" /></div>
          <div class="form-group"><label>Message *</label><textarea class="textarea" name="body" required placeholder="Details shown on homepage and student portal..."></textarea></div>
          <div class="form-grid">
            <div class="form-group">
              <label>Priority</label>
              <select class="select" name="priority">
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div class="form-group">
              <label>Target Mode</label>
              <select class="select" name="target_mode">
                <option value="All">All Students</option>
                <option value="Physical">Physical Only</option>
                <option value="Online">Online Only</option>
              </select>
            </div>
          </div>
          <label style="display:flex; align-items:center; gap:8px; font-size:0.86rem; font-weight:600; margin-bottom:12px;">
            <input type="checkbox" name="is_pinned" checked /> Pin to top announcement bar on homepage
          </label>
          <button class="btn btn-primary" type="submit" style="width:100%;">${window.icon("bell", 16)} Publish Announcement</button>
        </form>

        <div class="card">
          <h3 style="margin:0 0 12px; color:var(--navy-950);">Published Announcements (${annRes.announcements.length})</h3>
          ${annRes.announcements.map((a) => `
            <div style="padding:10px 0; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; gap:10px;">
              <div>
                <div class="font-bold text-sm">${a.is_pinned ? "📌 " : ""}${window.esc(a.title)} <span class="tag ${a.priority === "urgent" ? "tag-rose" : a.priority === "important" ? "tag-gold" : "tag-navy"}">${window.esc(a.priority)}</span></div>
                <div class="text-xs text-muted">${window.esc(a.body.slice(0, 100))}</div>
              </div>
              <div class="flex gap-2" style="flex-shrink:0;">
                <button class="btn btn-whatsapp btn-sm" title="Load into WhatsApp Composer" onclick="loadAnnIntoWa('${window.esc(a.title).replace(/'/g, "\\'")}', '${window.esc(a.body).replace(/'/g, "\\'")}')">${window.icon("whatsapp", 14)}</button>
                <button class="btn btn-danger btn-sm" onclick="deleteAnn(${a.id})">${window.icon("trash", 14)}</button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    </div>

    <div class="card mt-3">
      <h3 style="margin:0 0 10px; color:var(--navy-950);">WhatsApp Broadcast History</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Title</th><th>Channel</th><th>Recipients</th><th>Message Snippet</th></tr></thead>
          <tbody>
            ${logRes.logs.map((lg) => `
              <tr>
                <td class="text-xs">${window.esc((lg.created_at || "").slice(0, 16))}</td>
                <td class="font-bold text-sm">${window.esc(lg.title)}</td>
                <td><span class="tag tag-cyan">${window.esc(lg.channel)}</span></td>
                <td>${lg.recipient_count}</td>
                <td class="text-xs text-muted">${window.esc((lg.message || "").slice(0, 80))}...</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  window.updateWaPreview();

  document.getElementById("new-ann-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      title: fd.get("title"),
      title_si: fd.get("title_si"),
      body: fd.get("body"),
      priority: fd.get("priority"),
      target_mode: fd.get("target_mode"),
      is_pinned: fd.get("is_pinned") === "on",
    };
    await window.api("/api/admin/announcements", { method: "POST", body: JSON.stringify(payload) });
    window.toast("Announcement published! You can also share it via WhatsApp.", "success");
    window.publicState.overview = null;
    window.loadAnnIntoWa(payload.title, payload.body);
    renderAdminWhatsApp(document.getElementById("admin-main"));
  };
}

window.updateWaPreview = function () {
  const msg = document.getElementById("wa-message");
  const bub = document.getElementById("wa-bubble-preview");
  if (msg && bub) bub.textContent = msg.value;
};

window.applyWaTemplate = function (kind) {
  const titleEl = document.getElementById("wa-title");
  const msgEl = document.getElementById("wa-message");
  const footer = "\n\n— NK Academy | 071 2537212 / 071 2537210";
  const templates = {
    reminder: ["Class Reminder", "Hello Parents & Students! 👋\n\nReminder: Our NK Academy class will be held as scheduled. Please join/arrive 5 minutes early." + footer],
    notice: ["Special Announcement", "📢 Special Notice — NK Academy\n\nPlease note an important update regarding our upcoming class session. Check the NK Academy portal for full details." + footer],
    video: ["New YouTube Video Lesson", "🎥 New Video Lesson Uploaded!\n\nA new lesson + quiz is now live on the NK Academy LMS. Watch it and complete the quiz to earn your badge!" + footer],
    cert: ["Certificate Ready!", "🎓 Congratulations!\n\nYour NK Academy certificate has been approved by the teacher! Sign in to the Student Portal to view and print your official A4 certificate." + footer],
  };
  const [t, m] = templates[kind] || templates.reminder;
  titleEl.value = t;
  msgEl.value = m;
  window.updateWaPreview();
};

window.loadAnnIntoWa = function (title, body) {
  const tEl = document.getElementById("wa-title");
  const mEl = document.getElementById("wa-message");
  if (tEl && mEl) {
    tEl.value = title;
    mEl.value = `📢 ${title}\n\n${body}\n\n— NK Academy | 071 2537212 / 071 2537210`;
    window.updateWaPreview();
    window.toast("Loaded announcement into WhatsApp Composer!", "info");
  }
};

window.waSelectAll = function (flag) {
  document.querySelectorAll(".wa-rec-cb").forEach((cb) => { cb.checked = flag; });
};

window.copyWaGroupText = async function () {
  const msg = document.getElementById("wa-message").value.trim();
  const title = document.getElementById("wa-title").value.trim();
  try {
    await navigator.clipboard.writeText(msg);
  } catch (_) {}
  await window.api("/api/admin/whatsapp/send", {
    method: "POST",
    body: JSON.stringify({ title, message: msg, channel: "Group Copy", recipients: [], group_count: 1 }),
  });
  window.toast("Message copied! Paste directly into your WhatsApp Group.", "success");
};

window.prepareWhatsAppSend = async function () {
  const msg = document.getElementById("wa-message").value.trim();
  const title = document.getElementById("wa-title").value.trim();
  const recipients = [];
  document.querySelectorAll(".wa-rec-cb:checked").forEach((cb) => {
    recipients.push({ name: cb.dataset.name, phone: cb.dataset.phone });
  });
  if (!recipients.length) return window.toast("Please select at least one recipient.", "error");
  const res = await window.api("/api/admin/whatsapp/send", {
    method: "POST",
    body: JSON.stringify({ title, message: msg, channel: "Individual wa.me", recipients }),
  });
  const q = document.getElementById("wa-send-queue");
  q.innerHTML = `
    <div class="card" style="background:var(--emerald-100); border-color:var(--emerald-500); padding:14px;">
      <div class="font-bold text-sm mb-2" style="color:#065f46;">Ready to send! Click each green button to open WhatsApp:</div>
      <div style="display:grid; gap:7px; max-height:220px; overflow-y:auto;">
        ${res.links.map((lk) => `
          <div style="background:#fff; padding:8px 12px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
            <span class="text-sm"><strong>${window.esc(lk.name)}</strong> (${window.esc(lk.phone)})</span>
            <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${window.esc(lk.url)}" onclick="this.textContent='Opened ✓'; this.classList.remove('btn-whatsapp'); this.classList.add('btn-outline');">
              ${window.icon("whatsapp", 14)} Send
            </a>
          </div>
        `).join("")}
      </div>
    </div>
  `;
  window.toast(`${res.links.length} WhatsApp links generated & logged!`, "success");
};

window.deleteAnn = async function (id) {
  if (!confirm("Delete this announcement?")) return;
  await window.api(`/api/admin/announcements/${id}`, { method: "DELETE" });
  window.publicState.overview = null;
  renderAdminWhatsApp(document.getElementById("admin-main"));
};

/* ---------- 7. BADGES & CERTIFICATE APPROVAL ---------- */
async function renderAdminCertificates(main) {
  const [certRes, bRes, stRes, cRes] = await Promise.all([
    window.api("/api/admin/certificates"),
    window.api("/api/admin/badges"),
    window.api("/api/admin/students"),
    window.api("/api/admin/courses"),
  ]);
  window.adminState.students = stRes.students;
  window.adminState.courses = cRes.courses;
  window.adminState.badges = bRes.badges;

  main.innerHTML = `
    <div class="portal-header">
      <div><h1>Badges &amp; Certificate Approvals</h1><p>Approve student certificate requests, print official A4 certificates, and award achievement badges.</p></div>
      <div class="flex gap-2">
        <button class="btn btn-gold btn-sm" onclick="openIssueCertModal()">${window.icon("award", 15)} Issue Certificate Directly</button>
        <button class="btn btn-primary btn-sm" onclick="openAwardBadgeModal()">${window.icon("star", 15)} Award Badge</button>
      </div>
    </div>

    <div class="table-wrap mb-3">
      <table>
        <thead><tr><th>Cert ID</th><th>Student</th><th>Course</th><th>Grade / Score</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${certRes.certificates.map((c) => `
            <tr>
              <td class="font-bold text-xs">${window.esc(c.cert_code)}</td>
              <td><div class="font-bold">${window.esc(c.student_name)}</div><div class="text-xs text-muted">${window.esc(c.grade)}</div></td>
              <td class="text-sm">${window.esc(c.course_title)}</td>
              <td><span class="tag tag-navy">${window.esc(c.grade_label)}</span> <span class="text-xs text-muted">${c.score_avg}%</span></td>
              <td><span class="tag ${c.status === "approved" ? "tag-green" : c.status === "pending" ? "tag-gold" : "tag-rose"}">${window.esc(c.status.toUpperCase())}</span></td>
              <td>
                <div class="flex gap-2 flex-wrap">
                  ${c.status === "pending" ? `
                    <button class="btn btn-success btn-sm" onclick="reviewCertModal(${c.id}, '${window.esc(c.student_name).replace(/'/g, "\\'")}', '${window.esc(c.grade_label)}')">${window.icon("check", 14)} Approve / Reject</button>
                  ` : ""}
                  ${c.status === "approved" ? `
                    <button class="btn btn-gold btn-sm" onclick="printCertificateById(${c.id})">${window.icon("printer", 14)} Print</button>
                    ${c.phone ? `<a class="btn btn-whatsapp btn-sm" title="Notify on WhatsApp" target="_blank" rel="noopener" href="${window.waLink(c.phone, `Congratulations ${c.student_name}! Your NK Academy certificate (${c.cert_code}) for ${c.course_title} is approved and ready to print!`)}">${window.icon("whatsapp", 14)}</a>` : ""}
                  ` : ""}
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3 style="margin:0 0 12px; color:var(--navy-950);">Recently Awarded Student Badges</h3>
      <div class="grid-3">
        ${bRes.awarded.slice(0, 9).map((ab) => `
          <div style="display:flex; align-items:center; gap:12px; padding:10px; border:1px solid var(--border); border-radius:12px;">
            <div class="badge-medallion" style="width:44px; height:44px; margin:0; background:${window.esc(ab.color)}">${window.icon(ab.icon, 20)}</div>
            <div style="min-width:0;">
              <div class="font-bold text-sm">${window.esc(ab.badge_name)}</div>
              <div class="text-xs text-muted">${window.esc(ab.student_name)}</div>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

window.quickApproveCert = async function (certId, gradeLabel) {
  await window.api(`/api/admin/certificates/${certId}/review`, {
    method: "PUT",
    body: JSON.stringify({ status: "approved", grade_label: gradeLabel }),
  });
  window.toast("Certificate approved & course badge awarded!", "success");
  window.publicState.overview = null;
  renderAdminPortal(document.getElementById("app"), { tab: window.adminState.tab });
};

window.reviewCertModal = function (certId, studentName, gradeLabel) {
  const html = `
    <form id="review-cert-form">
      <p class="text-sm text-muted">Reviewing certificate request for <strong>${window.esc(studentName)}</strong>.</p>
      <div class="form-group">
        <label>Grade / Distinction</label>
        <select class="select" name="grade_label">
          ${["Distinction", "Merit", "Credit", "Completed"].map((g) => `<option value="${g}" ${g === gradeLabel ? "selected" : ""}>${g}</option>`).join("")}
        </select>
      </div>
      <div class="form-group"><label>Teacher Note (printed on certificate)</label><textarea class="textarea" name="teacher_note" placeholder="Outstanding dedication and practical mastery!"></textarea></div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-danger" onclick="submitCertDecision(${certId}, 'rejected')">Reject</button>
        <button type="submit" class="btn btn-success">${window.icon("check", 15)} Approve &amp; Enable Printing</button>
      </div>
    </form>
  `;
  window.openModal("Teacher Certificate Approval", html);
  document.getElementById("review-cert-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    window.submitCertDecision(certId, "approved", fd.get("grade_label"), fd.get("teacher_note"));
  };
};

window.submitCertDecision = async function (certId, status, grade_label = "Merit", teacher_note = "") {
  await window.api(`/api/admin/certificates/${certId}/review`, {
    method: "PUT",
    body: JSON.stringify({ status, grade_label, teacher_note }),
  });
  window.toast(status === "approved" ? "Certificate approved! Ready to print." : "Certificate rejected.", status === "approved" ? "success" : "info");
  window.publicState.overview = null;
  window.closeModal();
  renderAdminCertificates(document.getElementById("admin-main"));
};

window.openIssueCertModal = function () {
  const html = `
    <form id="issue-cert-form">
      <div class="form-group"><label>Student</label><select class="select" name="user_id">${window.adminState.students.map((s) => `<option value="${s.id}">${window.esc(s.name)} (${window.esc(s.grade)})</option>`).join("")}</select></div>
      <div class="form-group"><label>Course</label><select class="select" name="course_id">${window.adminState.courses.map((c) => `<option value="${c.id}">${window.esc(c.title)}</option>`).join("")}</select></div>
      <div class="form-grid">
        <div class="form-group"><label>Grade / Award</label><select class="select" name="grade_label"><option>Distinction</option><option>Merit</option><option>Credit</option><option>Completed</option></select></div>
        <div class="form-group"><label>Overall Score (%)</label><input class="input" type="number" name="score_avg" value="92" min="0" max="100" /></div>
      </div>
      <div class="form-group"><label>Teacher Note</label><textarea class="textarea" name="teacher_note">Successfully completed all practical sessions and assessments.</textarea></div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-gold">${window.icon("award", 16)} Issue Approved Certificate</button>
      </div>
    </form>
  `;
  window.openModal("Issue Approved Certificate Directly", html);
  document.getElementById("issue-cert-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    const res = await window.api("/api/admin/certificates/issue", { method: "POST", body: JSON.stringify(payload) });
    window.toast(`Issued certificate ${res.cert_code}!`, "success");
    window.publicState.overview = null;
    window.closeModal();
    renderAdminCertificates(document.getElementById("admin-main"));
  };
};

window.openAwardBadgeModal = function () {
  const html = `
    <form id="award-badge-form">
      <div class="form-group"><label>Student</label><select class="select" name="user_id">${window.adminState.students.map((s) => `<option value="${s.id}">${window.esc(s.name)}</option>`).join("")}</select></div>
      <div class="form-group"><label>Badge</label><select class="select" name="badge_id">${window.adminState.badges.map((b) => `<option value="${b.id}">${window.esc(b.name)}</option>`).join("")}</select></div>
      <div class="form-group"><label>Note</label><input class="input" name="note" value="Great participation in class!" /></div>
      <div class="flex justify-between mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Award Badge</button>
      </div>
    </form>
  `;
  window.openModal("Award Achievement Badge", html);
  document.getElementById("award-badge-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    await window.api("/api/admin/badges/award", { method: "POST", body: JSON.stringify(payload) });
    window.toast("Badge awarded!", "gold");
    window.closeModal();
    renderAdminCertificates(document.getElementById("admin-main"));
  };
};

/* ---------- 8. INQUIRIES ---------- */
async function renderAdminInquiries(main) {
  const { inquiries } = await window.api("/api/admin/inquiries");
  main.innerHTML = `
    <div class="portal-header"><div><h1>Enrollment Inquiries</h1><p>Reply on WhatsApp with one click and mark status as contacted or enrolled.</p></div></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Student / Parent</th><th>Course &amp; Mode</th><th>Phone</th><th>Message</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${inquiries.map((inq) => `
            <tr>
              <td><div class="font-bold">${window.esc(inq.student_name)}</div><div class="text-xs text-muted">${window.esc(inq.parent_name)} • ${window.esc(inq.grade)}</div></td>
              <td><div class="text-sm font-bold">${window.esc(inq.course_interest)}</div><span class="tag tag-cyan">${window.esc(inq.mode)}</span></td>
              <td class="font-bold text-sm">${window.esc(inq.phone)}</td>
              <td class="text-xs text-muted">${window.esc(inq.message || "—")}</td>
              <td>
                <select class="select" style="width:auto; padding:5px 8px; font-size:0.8rem;" onchange="updateInquiryStatus(${inq.id}, this.value)">
                  ${["new", "contacted", "enrolled"].map((st) => `<option value="${st}" ${inq.status === st ? "selected" : ""}>${st}</option>`).join("")}
                </select>
              </td>
              <td>
                <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${window.waLink(inq.phone, `Hello ${inq.parent_name || inq.student_name}! Thank you for contacting NK Academy about ${inq.course_interest}.`)}">${window.icon("whatsapp", 14)} Reply</a>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

window.updateInquiryStatus = async function (id, status) {
  await window.api(`/api/admin/inquiries/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
  window.toast("Inquiry status updated.", "success");
};

/* ---------- 9. ACADEMY SETTINGS ---------- */
async function renderAdminSettings(main) {
  const { settings } = await window.api("/api/admin/settings");
  main.innerHTML = `
    <div class="portal-header"><div><h1>Academy Settings</h1><p>These details appear across the public website, WhatsApp footer, and printed certificates.</p></div></div>
    <form class="card" id="settings-form" style="max-width:740px;">
      <div class="form-grid">
        <div class="form-group"><label>Academy Name</label><input class="input" name="academy_name" value="${window.esc(settings.academy_name || "")}" /></div>
        <div class="form-group"><label>Email</label><input class="input" name="email" value="${window.esc(settings.email || "")}" /></div>
        <div class="form-group"><label>Phone 1 (Primary WhatsApp)</label><input class="input" name="phone_1" value="${window.esc(settings.phone_1 || "")}" /></div>
        <div class="form-group"><label>Phone 2</label><input class="input" name="phone_2" value="${window.esc(settings.phone_2 || "")}" /></div>
        <div class="form-group"><label>Teacher Name (on Certificates)</label><input class="input" name="teacher_name" value="${window.esc(settings.teacher_name || "")}" /></div>
        <div class="form-group"><label>Teacher Title (on Certificates)</label><input class="input" name="teacher_title" value="${window.esc(settings.teacher_title || "")}" /></div>
      </div>
      <div class="form-group"><label>Tagline (English)</label><input class="input" name="tagline" value="${window.esc(settings.tagline || "")}" /></div>
      <div class="form-group"><label>Tagline (Sinhala)</label><input class="input" name="tagline_si" value="${window.esc(settings.tagline_si || "")}" /></div>
      <div class="form-group"><label>WhatsApp Default Footer</label><input class="input" name="whatsapp_footer" value="${window.esc(settings.whatsapp_footer || "")}" /></div>
      <button class="btn btn-primary" type="submit">${window.icon("check", 16)} Save Settings</button>
    </form>
  `;
  document.getElementById("settings-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    await window.api("/api/admin/settings", { method: "PUT", body: JSON.stringify(payload) });
    window.publicState.overview = null;
    window.toast("Settings saved successfully!", "success");
  };
}
