/* NK Academy — Student LMS Portal (Dashboard, YouTube Video Player, Quizzes, Assignments, Badges, Certificates) */

window.studentState = {
  tab: "dashboard",
  data: null,
  activeCourseId: null,
  lms: null,
  activeLessonId: null,
  lmsSubTab: "lessons",
};

window.renderStudentPortal = async function (container, opts = {}) {
  if (opts.tab) window.studentState.tab = opts.tab;
  if (opts.courseId) {
    window.studentState.activeCourseId = opts.courseId;
    window.studentState.tab = "lms";
  }
  const data = await window.api("/api/student/dashboard");
  window.studentState.data = data;

  const { user, enrolled_courses, earned_badges, certificates } = data;
  const initials = (user.name || "S").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  container.innerHTML = `
    <div class="portal-layout">
      <aside class="portal-sidebar">
        <div class="portal-user-box">
          <div class="avatar" style="background:${window.esc(user.avatar_color || "#0ea5e9")}">${window.esc(initials)}</div>
          <div style="min-width:0;">
            <div style="font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${window.esc(user.name)}</div>
            <div style="font-size:0.76rem; color:#94a3b8;">${window.esc(user.grade || "Student")} • ${window.esc(user.student_code || "")}</div>
          </div>
        </div>
        <div class="sidebar-label">Student Portal</div>
        <button class="sidebar-btn ${window.studentState.tab === "dashboard" ? "active" : ""}" onclick="setStudentTab('dashboard')">${window.icon("grid", 17)} Dashboard</button>
        <button class="sidebar-btn ${window.studentState.tab === "lms" ? "active" : ""}" onclick="setStudentTab('lms')">${window.icon("video", 17)} Video LMS</button>
        <button class="sidebar-btn ${window.studentState.tab === "timetable" ? "active" : ""}" onclick="setStudentTab('timetable')">${window.icon("calendar", 17)} Class Timetable</button>
        <button class="sidebar-btn ${window.studentState.tab === "notices" ? "active" : ""}" onclick="setStudentTab('notices')">${window.icon("bell", 17)} Announcements</button>
        <button class="sidebar-btn ${window.studentState.tab === "badges" ? "active" : ""}" onclick="setStudentTab('badges')">
          ${window.icon("star", 17)} Badges <span class="sidebar-count">${earned_badges.length}</span>
        </button>
        <button class="sidebar-btn ${window.studentState.tab === "certificates" ? "active" : ""}" onclick="setStudentTab('certificates')">
          ${window.icon("award", 17)} Certificates <span class="sidebar-count">${certificates.filter(c => c.status === "approved").length}</span>
        </button>
      </aside>
      <main class="portal-main" id="student-main"></main>
    </div>
  `;

  const main = document.getElementById("student-main");
  const tab = window.studentState.tab;
  if (tab === "dashboard") renderStudentDashboard(main, data);
  else if (tab === "lms") {
    const cid = window.studentState.activeCourseId || (enrolled_courses[0] && enrolled_courses[0].id);
    if (cid) await renderStudentLMS(main, cid);
    else main.innerHTML = `<div class="card empty-state">Enroll in a course from Dashboard to start watching YouTube lessons!</div>`;
  } else if (tab === "timetable") renderStudentTimetable(main, data);
  else if (tab === "notices") renderStudentNotices(main, data);
  else if (tab === "badges") renderStudentBadges(main, data);
  else if (tab === "certificates") renderStudentCertificates(main, data);
};

window.setStudentTab = function (tab) {
  window.studentState.tab = tab;
  window.navigate("student", { tab });
};

window.openStudentCourseLMS = function (courseId) {
  window.studentState.activeCourseId = courseId;
  window.studentState.activeLessonId = null;
  window.studentState.lmsSubTab = "lessons";
  window.navigate("student", { tab: "lms", courseId });
};

function renderStudentDashboard(main, data) {
  const { user, enrolled_courses, available_courses, earned_badges, certificates, announcements } = data;
  const totalLessonsDone = enrolled_courses.reduce((s, c) => s + (c.progress?.done_lessons || 0), 0);
  const approvedCerts = certificates.filter((c) => c.status === "approved").length;

  main.innerHTML = `
    <div class="portal-header">
      <div>
        <h1>Welcome back, ${window.esc(user.name.split(" ")[0])}! 👋</h1>
        <p>Continue watching your YouTube video lessons, complete quizzes, and unlock certificates.</p>
      </div>
      <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${window.waLink("071 2537212", `Hi NK Academy Teacher, I'm ${user.name} (${user.student_code}).`)}">
        ${window.icon("whatsapp", 16)} Ask Teacher on WhatsApp
      </a>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div><div class="kpi-value">${enrolled_courses.length}</div><div class="kpi-label">Enrolled Courses</div></div>
        <div class="kpi-icon" style="background:var(--navy-100); color:var(--navy-900);">${window.icon("book", 22)}</div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-value">${totalLessonsDone}</div><div class="kpi-label">Lessons Completed</div></div>
        <div class="kpi-icon" style="background:var(--cyan-100); color:var(--cyan-600);">${window.icon("video", 22)}</div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-value">${earned_badges.length}</div><div class="kpi-label">Badges Earned</div></div>
        <div class="kpi-icon" style="background:var(--gold-100); color:var(--gold-600);">${window.icon("star", 22)}</div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-value">${approvedCerts}</div><div class="kpi-label">Approved Certificates</div></div>
        <div class="kpi-icon" style="background:var(--emerald-100); color:var(--emerald-600);">${window.icon("award", 22)}</div>
      </div>
    </div>

    <h2 style="margin:0 0 14px; font-size:1.2rem; color:var(--navy-950);">My Courses</h2>
    <div class="grid-3 mb-3">
      ${enrolled_courses.length ? enrolled_courses.map((c) => {
        const p = c.progress || {};
        const cert = c.certificate;
        return `
          <div class="card card-hover" style="display:flex; flex-direction:column;">
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="tag tag-navy">${window.esc(c.category)}</span>
              ${cert ? `<span class="tag ${cert.status === "approved" ? "tag-green" : cert.status === "pending" ? "tag-gold" : "tag-rose"}">${cert.status === "approved" ? "Certified" : cert.status === "pending" ? "Pending Approval" : "Needs Review"}</span>` : ""}
            </div>
            <h3 style="margin:0 0 4px; font-size:1.06rem; color:var(--navy-950);">${window.esc(c.title)}</h3>
            <div class="text-xs text-muted mb-2">${window.esc(c.grade_range)} • ${p.done_lessons}/${p.total_lessons} Lessons • ${p.passed_quizzes}/${p.total_quizzes} Quizzes</div>
            <div class="progress-track mb-2"><div class="progress-fill" style="width:${p.progress_pct || 0}%"></div></div>
            <div class="flex items-center justify-between text-xs font-bold mb-3">
              <span style="color:var(--navy-900);">${p.progress_pct || 0}% Complete</span>
              ${p.eligible_for_certificate && !cert ? `<span style="color:var(--emerald-600);">Ready for Certificate!</span>` : ""}
            </div>
            <div class="flex gap-2" style="margin-top:auto;">
              <button class="btn btn-primary btn-sm" style="flex:1;" onclick="openStudentCourseLMS(${c.id})">${window.icon("play", 15)} Open LMS</button>
              ${cert && cert.status === "approved" ? `<button class="btn btn-gold btn-sm" onclick="printCertificateById(${cert.id})">${window.icon("printer", 15)}</button>` : ""}
            </div>
          </div>
        `;
      }).join("") : `<div class="card empty-state">You have not enrolled in any course yet.</div>`}
    </div>

    ${available_courses.length ? `
      <h2 style="margin:26px 0 14px; font-size:1.15rem; color:var(--navy-950);">Explore More Courses</h2>
      <div class="grid-3 mb-3">
        ${available_courses.map((c) => `
          <div class="card">
            <span class="tag tag-cyan mb-2">${window.esc(c.category)}</span>
            <h4 style="margin:6px 0 4px; color:var(--navy-950);">${window.esc(c.title)}</h4>
            <div class="text-xs text-muted mb-3">${window.esc(c.grade_range)} • ${c.lesson_count} Video Lessons</div>
            <button class="btn btn-outline btn-sm" onclick="enrollCourse(${c.id})">${window.icon("plus", 14)} Enroll Now</button>
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${announcements[0] ? `
      <div class="card ann-card ${announcements[0].priority} mt-3">
        <div>
          <span class="tag tag-gold mb-2">Latest Notice</span>
          <h4>${window.esc(announcements[0].title)}</h4>
          <p>${window.esc(announcements[0].body)}</p>
        </div>
      </div>
    ` : ""}
  `;
}

window.enrollCourse = async function (courseId) {
  try {
    await window.api("/api/student/enroll", { method: "POST", body: JSON.stringify({ course_id: courseId }) });
    window.toast("Enrolled successfully! Opening LMS...", "success");
    window.openStudentCourseLMS(courseId);
  } catch (err) {
    window.toast(err.message, "error");
  }
};

async function renderStudentLMS(main, courseId) {
  const lms = await window.api(`/api/courses/${courseId}/lms`);
  window.studentState.lms = lms;
  const { course, lessons, quizzes, assignments, progress, certificate } = lms;
  const allCourses = window.studentState.data.enrolled_courses;

  if (!window.studentState.activeLessonId && lessons.length) {
    window.studentState.activeLessonId = lessons[0].id;
  }
  const activeLesson = lessons.find((l) => l.id === window.studentState.activeLessonId) || lessons[0];
  const sub = window.studentState.lmsSubTab || "lessons";

  main.innerHTML = `
    <div class="portal-header">
      <div>
        <button class="btn btn-outline btn-sm mb-2" onclick="setStudentTab('dashboard')">${window.icon("arrowLeft", 15)} Back to Dashboard</button>
        <h1>${window.esc(course.title)}</h1>
        <p>${progress.done_lessons}/${progress.total_lessons} Lessons • ${progress.passed_quizzes}/${progress.total_quizzes} Quizzes • ${progress.submitted_assignments}/${progress.total_assignments} Assignments</p>
      </div>
      <div class="flex flex-wrap gap-2 items-center">
        ${allCourses.length > 1 ? `
          <select class="select" style="width:auto;" onchange="openStudentCourseLMS(Number(this.value))">
            ${allCourses.map((c) => `<option value="${c.id}" ${c.id === course.id ? "selected" : ""}>${window.esc(c.title)}</option>`).join("")}
          </select>
        ` : ""}
        ${renderCertActionButton(course.id, progress, certificate)}
      </div>
    </div>

    <div class="card mb-3" style="padding:14px 18px;">
      <div class="flex items-center justify-between text-sm font-bold mb-1">
        <span>Course Progress</span>
        <span style="color:var(--navy-900);">${progress.progress_pct}% Complete</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${progress.progress_pct}%"></div></div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${sub === "lessons" ? "active" : ""}" onclick="setLMSSubTab('lessons')">${window.icon("video", 16)} Video Lessons (${lessons.length})</button>
      <button class="tab-btn ${sub === "quizzes" ? "active" : ""}" onclick="setLMSSubTab('quizzes')">${window.icon("zap", 16)} Quizzes (${quizzes.length})</button>
      <button class="tab-btn ${sub === "assignments" ? "active" : ""}" onclick="setLMSSubTab('assignments')">${window.icon("clipboard", 16)} Assignments (${assignments.length})</button>
    </div>

    <div id="lms-sub-content"></div>
  `;

  const subEl = document.getElementById("lms-sub-content");
  if (sub === "lessons") renderLMSLessonsTab(subEl, activeLesson, lessons, course);
  else if (sub === "quizzes") renderLMSQuizzesTab(subEl, quizzes, course);
  else if (sub === "assignments") renderLMSAssignmentsTab(subEl, assignments, course);
}

function renderCertActionButton(courseId, progress, cert) {
  if (cert && cert.status === "approved") {
    return `<button class="btn btn-gold" onclick="printCertificateById(${cert.id})">${window.icon("printer", 17)} Print Approved Certificate</button>`;
  }
  if (cert && cert.status === "pending") {
    return `<span class="tag tag-gold" style="padding:9px 14px; font-size:0.84rem;">${window.icon("clock", 15)} Certificate Waiting Teacher Approval</span>`;
  }
  if (progress.eligible_for_certificate) {
    return `<button class="btn btn-success" onclick="requestCertificate(${courseId})">${window.icon("award", 17)} Request Certificate</button>`;
  }
  return `<span class="tag tag-gray" style="padding:9px 14px; font-size:0.82rem;">Complete all items to unlock Certificate</span>`;
}

window.setLMSSubTab = function (sub) {
  window.studentState.lmsSubTab = sub;
  renderStudentLMS(document.getElementById("student-main"), window.studentState.activeCourseId);
};

window.selectLMSLesson = function (lid) {
  window.studentState.activeLessonId = lid;
  renderStudentLMS(document.getElementById("student-main"), window.studentState.activeCourseId);
};

function renderLMSLessonsTab(el, activeLesson, lessons) {
  if (!lessons.length) {
    el.innerHTML = `<div class="card empty-state">No YouTube video lessons uploaded for this course yet.</div>`;
    return;
  }
  const ytId = activeLesson.youtube_id || window.extractYouTubeId(activeLesson.youtube_url);
  el.innerHTML = `
    <div class="lms-grid">
      <div>
        <div class="video-frame-wrap mb-3">
          ${ytId ? `<iframe src="https://www.youtube.com/embed/${window.esc(ytId)}?rel=0" title="${window.esc(activeLesson.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
            : `<div style="color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; padding:24px; text-align:center;">${window.icon("video", 42)}<p>No valid YouTube video URL set yet.</p></div>`}
        </div>
        <div class="card">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-2">
            <span class="tag tag-cyan">${window.esc(activeLesson.module_name)} • ${activeLesson.duration_mins} mins</span>
            <div class="flex gap-2">
              ${activeLesson.youtube_url ? `<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="${window.esc(activeLesson.youtube_url)}">${window.icon("external", 14)} Open YouTube</a>` : ""}
              <button class="btn ${activeLesson.completed ? "btn-success" : "btn-primary"} btn-sm" onclick="toggleLessonComplete(${activeLesson.id})">
                ${window.icon("check", 15)} ${activeLesson.completed ? "Completed ✓" : "Mark as Completed"}
              </button>
            </div>
          </div>
          <h2 style="margin:6px 0; color:var(--navy-950); font-size:1.3rem;">${window.esc(activeLesson.title)}</h2>
          ${activeLesson.title_si ? `<div class="text-sm font-bold mb-2" style="color:var(--navy-700);">${window.esc(activeLesson.title_si)}</div>` : ""}
          <p class="text-muted" style="margin:0;">${window.esc(activeLesson.summary || "Watch this lesson carefully and complete the quiz/assignment.")}</p>
          ${activeLesson.notes_url ? `<a class="btn btn-outline btn-sm mt-3" target="_blank" rel="noopener" href="${window.esc(activeLesson.notes_url)}">${window.icon("file-text", 15)} Download Lesson Notes</a>` : ""}
        </div>
      </div>

      <div class="card" style="padding:16px;">
        <h3 style="margin:0 0 12px; font-size:1rem; color:var(--navy-950);">Course Lessons</h3>
        <div class="lesson-list">
          ${lessons.map((l) => `
            <div class="lesson-item ${l.id === activeLesson.id ? "active" : ""}" onclick="selectLMSLesson(${l.id})">
              <span class="lesson-check ${l.completed ? "done" : ""}">${window.icon("check", 14)}</span>
              <div style="flex:1; min-width:0;">
                <div class="font-bold text-sm" style="color:var(--navy-950);">${window.esc(l.title)}</div>
                <div class="text-xs text-muted">${window.esc(l.module_name)} • ${l.duration_mins}m</div>
              </div>
              ${window.icon("play", 14)}
            </div>
          `).join("")}
        </div>
      </div>
    </div>
  `;
}

window.toggleLessonComplete = async function (lessonId) {
  try {
    const res = await window.api(`/api/lessons/${lessonId}/toggle-complete`, { method: "POST", body: "{}" });
    window.toast(res.completed ? "Lesson marked completed!" : "Lesson marked incomplete.", res.completed ? "success" : "info");
    if (res.new_badges && res.new_badges.length) {
      res.new_badges.forEach((b) => window.toast(`🏅 New Badge Earned: ${b}!`, "gold"));
    }
    await renderStudentLMS(document.getElementById("student-main"), window.studentState.activeCourseId);
  } catch (err) {
    window.toast(err.message, "error");
  }
};

function renderLMSQuizzesTab(el, quizzes) {
  if (!quizzes.length) {
    el.innerHTML = `<div class="card empty-state">No quizzes added for this course yet.</div>`;
    return;
  }
  el.innerHTML = `<div class="grid-2">${quizzes.map((q) => `
    <div class="card">
      <div class="flex items-center justify-between gap-2 mb-2">
        <span class="tag tag-navy">${q.questions.length} Questions • Pass: ${q.pass_score}%</span>
        ${q.best_attempt ? `<span class="tag ${q.best_attempt.passed ? "tag-green" : "tag-rose"}">Best: ${q.best_attempt.score_pct}% ${q.best_attempt.passed ? "PASS" : "RETRY"}</span>` : `<span class="tag tag-gray">Not attempted</span>`}
      </div>
      <h3 style="margin:0 0 6px; color:var(--navy-950);">${window.esc(q.title)}</h3>
      <p class="text-sm text-muted mb-3">${window.esc(q.description)}</p>
      <button class="btn btn-primary btn-sm" onclick="openQuizModal(${q.id})">
        ${window.icon("zap", 15)} ${q.best_attempt ? "Retake Quiz" : "Start Quiz"}
      </button>
    </div>
  `).join("")}</div>`;
}

window.openQuizModal = function (quizId) {
  const quiz = window.studentState.lms.quizzes.find((q) => q.id === quizId);
  if (!quiz) return;
  const html = `
    <form id="quiz-attempt-form">
      <p class="text-sm text-muted mb-3">${window.esc(quiz.description)} • Pass mark: <strong>${quiz.pass_score}%</strong></p>
      ${quiz.questions.map((qq, idx) => `
        <div class="quiz-question-card" data-qid="${qq.id}">
          <div class="font-bold" style="color:var(--navy-950);">Q${idx + 1}. ${window.esc(qq.question)}</div>
          ${["A", "B", "C", "D"].map((opt) => `
            <label class="quiz-opt">
              <input type="radio" name="q_${qq.id}" value="${opt}" required />
              <span><strong>${opt}.</strong> ${window.esc(qq["option_" + opt.toLowerCase()])}</span>
            </label>
          `).join("")}
        </div>
      `).join("")}
      <div id="quiz-result-area"></div>
      <div class="flex justify-between gap-2 mt-3">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Close</button>
        <button type="submit" class="btn btn-primary" id="quiz-submit-btn">${window.icon("check", 16)} Submit Answers</button>
      </div>
    </form>
  `;
  window.openModal(window.esc(quiz.title), html, { wide: true });

  document.getElementById("quiz-attempt-form").onsubmit = async (e) => {
    e.preventDefault();
    const answers = {};
    quiz.questions.forEach((qq) => {
      const checked = e.target.querySelector(`input[name="q_${qq.id}"]:checked`);
      if (checked) answers[qq.id] = checked.value;
    });
    try {
      const res = await window.api(`/api/quizzes/${quizId}/submit`, { method: "POST", body: JSON.stringify({ answers }) });
      const ra = document.getElementById("quiz-result-area");
      ra.innerHTML = `
        <div class="card mt-3" style="background:${res.passed ? "var(--emerald-100)" : "var(--rose-100)"}; border-color:${res.passed ? "var(--emerald-500)" : "var(--rose-600)"};">
          <h3 style="margin:0 0 4px;">${res.passed ? "Congratulations! You Passed 🎉" : "Keep Practicing!"}</h3>
          <div class="font-bold">Score: ${res.score_pct}% (${res.correct_count}/${res.total_count} correct) • Pass Mark: ${res.pass_score}%</div>
        </div>
      `;
      res.details.forEach((d) => {
        const card = e.target.querySelector(`[data-qid="${d.question_id}"]`);
        if (card) {
          card.querySelectorAll(".quiz-opt").forEach((lbl) => {
            const val = lbl.querySelector("input").value;
            if (val === d.correct_option) lbl.classList.add("correct");
            else if (val === d.chosen && !d.is_correct) lbl.classList.add("wrong");
          });
          if (d.explanation) {
            const exp = document.createElement("div");
            exp.className = "text-xs mt-2";
            exp.style.color = "var(--navy-900)";
            exp.innerHTML = `<strong>Tip:</strong> ${window.esc(d.explanation)}`;
            card.appendChild(exp);
          }
        }
      });
      document.getElementById("quiz-submit-btn").style.display = "none";
      if (res.new_badges && res.new_badges.length) {
        res.new_badges.forEach((b) => window.toast(`🏅 New Badge Earned: ${b}!`, "gold"));
      }
      renderStudentLMS(document.getElementById("student-main"), window.studentState.activeCourseId);
    } catch (err) {
      window.toast(err.message, "error");
    }
  };
};

function renderLMSAssignmentsTab(el, assignments) {
  if (!assignments.length) {
    el.innerHTML = `<div class="card empty-state">No assignments posted for this course yet.</div>`;
    return;
  }
  el.innerHTML = `<div style="display:grid; gap:16px;">${assignments.map((a) => {
    const sub = a.submission;
    return `
      <div class="card">
        <div class="flex items-center justify-between flex-wrap gap-2 mb-2">
          <span class="tag tag-navy">Max Marks: ${a.max_marks} ${a.due_date ? `• Due: ${window.esc(a.due_date)}` : ""}</span>
          ${sub ? `<span class="tag ${sub.status === "graded" ? "tag-green" : "tag-gold"}">${sub.status === "graded" ? `Graded: ${sub.marks}/${a.max_marks}` : "Submitted — Waiting Grade"}</span>` : `<span class="tag tag-gray">Not Submitted</span>`}
        </div>
        <h3 style="margin:0 0 6px; color:var(--navy-950);">${window.esc(a.title)}</h3>
        <p class="text-sm text-muted">${window.esc(a.instructions)}</p>
        ${sub && sub.feedback ? `<div class="card mt-2" style="background:var(--navy-50); padding:12px;"><div class="text-xs font-bold" style="color:var(--navy-900);">Teacher Feedback:</div><div class="text-sm">${window.esc(sub.feedback)}</div></div>` : ""}
        <form class="mt-3" onsubmit="submitAssignment(event, ${a.id})">
          <div class="form-group">
            <label>Your Answer / Summary Notes</label>
            <textarea class="textarea" name="submission_text" placeholder="Describe what you built or paste your code/answer...">${window.esc(sub ? sub.submission_text : "")}</textarea>
          </div>
          <div class="form-group">
            <label>Google Drive / Form / Sheet / GitHub Link (optional)</label>
            <input class="input" name="submission_url" placeholder="https://docs.google.com/..." value="${window.esc(sub ? sub.submission_url : "")}" />
          </div>
          <button class="btn btn-primary btn-sm" type="submit">${window.icon("send", 15)} ${sub ? "Update Submission" : "Submit Assignment"}</button>
        </form>
      </div>
    `;
  }).join("")}</div>`;
}

window.submitAssignment = async function (e, assignmentId) {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    await window.api(`/api/assignments/${assignmentId}/submit`, { method: "POST", body: JSON.stringify(payload) });
    window.toast("Assignment submitted! Your teacher will review it soon.", "success");
    await renderStudentLMS(document.getElementById("student-main"), window.studentState.activeCourseId);
  } catch (err) {
    window.toast(err.message, "error");
  }
};

window.requestCertificate = async function (courseId) {
  try {
    const res = await window.api("/api/certificates/request", { method: "POST", body: JSON.stringify({ course_id: courseId }) });
    window.toast(`Certificate request sent (${res.cert_code})! Waiting for teacher approval.`, "gold");
    await renderStudentLMS(document.getElementById("student-main"), courseId);
  } catch (err) {
    window.toast(err.message, "error");
  }
};

function renderStudentTimetable(main, data) {
  main.innerHTML = `
    <div class="portal-header">
      <div><h1>Weekly Class Timetable</h1><p>Both Physical Lab and Live Online class schedules.</p></div>
    </div>
    ${window.renderTimetableHtml(data.timetable, "All")}
  `;
}

function renderStudentNotices(main, data) {
  main.innerHTML = `
    <div class="portal-header">
      <div><h1>Special Announcements</h1><p>Latest notices from NK Academy Teacher.</p></div>
    </div>
    <div style="display:grid; gap:14px;">
      ${data.announcements.map((a) => `
        <div class="card ann-card ${a.priority}">
          <div>
            <span class="tag ${a.priority === "urgent" ? "tag-rose" : a.priority === "important" ? "tag-gold" : "tag-navy"} mb-2">${window.esc(a.priority.toUpperCase())} • ${window.esc(a.target_mode)}</span>
            <h4>${window.esc(a.title)}</h4>
            <p>${window.esc(a.body)}</p>
            <div class="ann-meta">${window.esc((a.created_at || "").slice(0, 10))}</div>
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderStudentBadges(main, data) {
  const earnedIds = new Set(data.earned_badges.map((b) => b.badge_id));
  main.innerHTML = `
    <div class="portal-header">
      <div><h1>My Achievement Badges</h1><p>You have earned <strong>${data.earned_badges.length}</strong> of ${data.all_badges.length} badges!</p></div>
    </div>
    <div class="grid-4">
      ${data.all_badges.map((b) => {
        const earned = data.earned_badges.find((e) => e.badge_id === b.id);
        return `
          <div class="card badge-chip-card" style="opacity:${earned ? 1 : 0.62}">
            <div class="badge-medallion ${earned ? "" : "locked"}" style="background:${window.esc(b.color)}">${window.icon(b.icon, 26)}</div>
            <div class="font-bold" style="color:var(--navy-950);">${window.esc(b.name)}</div>
            <div class="text-xs text-muted mt-1">${window.esc(b.description)}</div>
            <div class="mt-2">
              ${earned ? `<span class="tag tag-green">${window.icon("check", 12)} Earned</span>` : `<span class="tag tag-gray">Locked</span>`}
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderStudentCertificates(main, data) {
  main.innerHTML = `
    <div class="portal-header">
      <div><h1>My Certificates</h1><p>Approved certificates can be previewed and printed cleanly in A4 Landscape.</p></div>
    </div>
    ${data.certificates.length ? `
      <div class="grid-2">
        ${data.certificates.map((c) => `
          <div class="card">
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="tag ${c.status === "approved" ? "tag-green" : c.status === "pending" ? "tag-gold" : "tag-rose"}">${window.esc(c.status.toUpperCase())}</span>
              <span class="text-xs font-bold text-muted">${window.esc(c.cert_code)}</span>
            </div>
            <h3 style="margin:4px 0; color:var(--navy-950);">${window.esc(c.course_title)}</h3>
            <div class="text-sm text-muted mb-3">Grade: <strong>${window.esc(c.grade_label)}</strong> • Score: ${c.score_avg}% ${c.issued_date ? `• Issued: ${window.esc(c.issued_date)}` : ""}</div>
            ${c.teacher_note ? `<div class="text-xs mb-3" style="font-style:italic; color:var(--text-secondary);">"${window.esc(c.teacher_note)}"</div>` : ""}
            ${c.status === "approved" ? `<button class="btn btn-gold btn-sm" onclick="printCertificateById(${c.id})">${window.icon("printer", 15)} View &amp; Print Certificate</button>`
              : c.status === "pending" ? `<span class="text-xs font-bold" style="color:var(--gold-600);">Waiting for Teacher Approval...</span>`
              : `<button class="btn btn-outline btn-sm" onclick="requestCertificate(${c.course_id})">Re-request Approval</button>`}
          </div>
        `).join("")}
      </div>
    ` : `<div class="card empty-state">Complete a course's YouTube lessons, quizzes, and assignments to request your first certificate!</div>`}
  `;
}
