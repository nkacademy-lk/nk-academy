/* NK Academy — Public Website Views (Landing, Courses, Timetable, Notices, Verify Cert, Join) */

window.publicState = {
  overview: null,
  courseFilter: "All",
  timetableFilter: "All",
};

window.renderPublicHome = async function (container) {
  if (!window.publicState.overview) {
    window.publicState.overview = await window.api("/api/public/overview");
  }
  const { settings, courses, timetable, announcements, badges, stats } = window.publicState.overview;
  const phone1 = settings.phone_1 || "071 2537212";
  const phone2 = settings.phone_2 || "071 2537210";
  const email = settings.email || "mailtonke@gmail.com";
  const pinnedAnn = announcements.find((a) => a.is_pinned) || announcements[0];
  const isSi = window.currentLang === "si";

  const categories = ["All", "ICT", "Robotics", "Productivity", "Digital Skills", "Google Workspace"];

  container.innerHTML = `
    ${pinnedAnn ? `
      <div class="announcement-bar">
        <div class="container announcement-bar-inner">
          <span class="ann-pill">${pinnedAnn.priority === "urgent" ? "Urgent Notice" : "Announcement"}</span>
          <span>${window.esc(isSi && pinnedAnn.title_si ? pinnedAnn.title_si : pinnedAnn.title)}</span>
          <a class="ann-link" onclick="scrollToSection('notices')">View details →</a>
        </div>
      </div>
    ` : ""}

    <!-- Hero -->
    <section class="hero" id="home">
      <div class="container hero-grid">
        <div>
          <div class="hero-chip"><span class="hero-dot"></span> ${window.esc(t("heroChip"))}</div>
          <h1>
            ${window.esc(t("heroTitleA"))}
            <span class="accent">${window.esc(t("heroTitleAccent"))}</span>
            ${window.esc(t("heroTitleB"))}
          </h1>
          <p class="hero-desc">${window.esc(t("heroDesc"))}</p>
          <div class="hero-ctas">
            <button class="btn btn-gold btn-lg btn-pill" onclick="scrollToSection('courses')">
              ${window.icon("sparkles", 19)} ${window.esc(t("ctaExplore"))}
            </button>
            <button class="btn btn-cyan btn-lg btn-pill" onclick="openJoinOrLogin()">
              ${window.icon("play", 18)} ${window.user ? window.esc(t("ctaLMS")) : window.esc(t("ctaJoin"))}
            </button>
            <a class="btn btn-whatsapp btn-lg btn-pill" target="_blank" rel="noopener"
               href="${window.waLink(phone1, 'Hello NK Academy! I would like to know more about your classes.')}">
              ${window.icon("whatsapp", 19)} ${window.esc(t("ctaWhatsApp"))}
            </a>
          </div>
          <div class="hero-contact-strip">
            <a class="hero-contact-item" href="tel:${phone1.replace(/\s/g, '')}">${window.icon("phone", 16)} ${window.esc(phone1)}</a>
            <a class="hero-contact-item" href="tel:${phone2.replace(/\s/g, '')}">${window.icon("phone", 16)} ${window.esc(phone2)}</a>
            <a class="hero-contact-item" href="mailto:${window.esc(email)}">${window.icon("mail", 16)} ${window.esc(email)}</a>
          </div>
        </div>

        <div class="hero-showcase">
          <div class="hero-card">
            <div class="hero-logo-wrap">
              <img src="./assets/nk-logo-circle.png" alt="NK Academy Logo" />
            </div>
            <h3>${window.esc(settings.academy_name || "NK Academy")}</h3>
            <p class="sub">${window.esc(isSi ? (settings.tagline_si || "ICT • රොබෝටික්ස් • Google Workspace") : (settings.tagline || "Building Tomorrow's Tech Leaders"))}</p>
            <div class="hero-mini-list">
              <div class="hero-mini-item">
                <span class="mini-icon" style="background:#1b1464">${window.icon("graduation", 16)}</span>
                <span>Grade 1 – 11 ICT (Physical & Online)</span>
              </div>
              <div class="hero-mini-item">
                <span class="mini-icon" style="background:#06b6d4">${window.icon("bot", 16)}</span>
                <span>Robotics & Electronics Lab</span>
              </div>
              <div class="hero-mini-item">
                <span class="mini-icon" style="background:#2563eb">${window.icon("file-text", 16)}</span>
                <span>MS Office & Internet / Email</span>
              </div>
              <div class="hero-mini-item">
                <span class="mini-icon" style="background:#10b981">${window.icon("layers", 16)}</span>
                <span>Google Workspace (5 Apps Mastery)</span>
              </div>
            </div>
            <button class="btn btn-primary" style="width:100%" onclick="scrollToSection('verify')">
              ${window.icon("award", 17)} Verify Student Certificate
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Stats Strip -->
    <div class="container stats-strip">
      <div class="stats-card">
        <div class="stat-box">
          <div class="stat-num">${stats.courses}+</div>
          <div class="stat-label">${window.esc(t("statCourses"))}</div>
        </div>
        <div class="stat-box">
          <div class="stat-num">${stats.lessons}+</div>
          <div class="stat-label">${window.esc(t("statLessons"))}</div>
        </div>
        <div class="stat-box">
          <div class="stat-num">${stats.students}+</div>
          <div class="stat-label">${window.esc(t("statStudents"))}</div>
        </div>
        <div class="stat-box">
          <div class="stat-num">${stats.certificates_issued}+</div>
          <div class="stat-label">${window.esc(t("statCerts"))}</div>
        </div>
      </div>
    </div>

    <!-- Courses Section -->
    <section class="section" id="courses">
      <div class="container">
        <div class="section-header">
          <div class="section-eyebrow cyan">${window.icon("book", 14)} ${window.esc(t("coursesEyebrow"))}</div>
          <h2 class="section-title">${window.esc(t("coursesTitle"))}</h2>
          <p class="section-subtitle">${window.esc(t("coursesSub"))}</p>
        </div>

        <div class="filter-bar" id="course-filter-bar">
          ${categories.map((cat) => `
            <button class="filter-pill ${window.publicState.courseFilter === cat ? "active" : ""}" onclick="setCourseFilter('${cat}')">${cat}</button>
          `).join("")}
        </div>

        <div class="grid-3" id="public-courses-grid">
          ${renderCourseCardsHtml(courses, window.publicState.courseFilter)}
        </div>
      </div>
    </section>

    <!-- How the LMS Works -->
    <section class="section section-alt">
      <div class="container">
        <div class="section-header">
          <div class="section-eyebrow gold">${window.icon("award", 14)} ${window.esc(t("badgesEyebrow"))}</div>
          <h2 class="section-title">${window.esc(t("howTitle"))}</h2>
          <p class="section-subtitle">${window.esc(t("badgesSub"))}</p>
        </div>
        <div class="grid-4">
          <div class="card feature-card card-hover">
            <div class="feature-icon" style="background:linear-gradient(135deg,#0ea5e9,#0284c7)">${window.icon("video", 22)}</div>
            <h3 style="margin:0 0 6px; font-size:1.05rem;">${window.esc(t("how1Title"))}</h3>
            <p class="text-muted text-sm" style="margin:0;">${window.esc(t("how1Desc"))}</p>
          </div>
          <div class="card feature-card card-hover">
            <div class="feature-icon" style="background:linear-gradient(135deg,#6366f1,#1b1464)">${window.icon("clipboard", 22)}</div>
            <h3 style="margin:0 0 6px; font-size:1.05rem;">${window.esc(t("how2Title"))}</h3>
            <p class="text-muted text-sm" style="margin:0;">${window.esc(t("how2Desc"))}</p>
          </div>
          <div class="card feature-card card-hover">
            <div class="feature-icon" style="background:linear-gradient(135deg,#f59e0b,#d97706)">${window.icon("star", 22)}</div>
            <h3 style="margin:0 0 6px; font-size:1.05rem;">${window.esc(t("how3Title"))}</h3>
            <p class="text-muted text-sm" style="margin:0;">${window.esc(t("how3Desc"))}</p>
          </div>
          <div class="card feature-card card-hover">
            <div class="feature-icon" style="background:linear-gradient(135deg,#10b981,#059669)">${window.icon("printer", 22)}</div>
            <h3 style="margin:0 0 6px; font-size:1.05rem;">${window.esc(t("how4Title"))}</h3>
            <p class="text-muted text-sm" style="margin:0;">${window.esc(t("how4Desc"))}</p>
          </div>
        </div>

        <div class="grid-4 mt-4">
          ${badges.slice(0, 4).map((b) => `
            <div class="card badge-chip-card">
              <div class="badge-medallion" style="background:${window.esc(b.color)}">${window.icon(b.icon, 26)}</div>
              <div class="font-bold" style="color:var(--navy-950); font-size:0.95rem;">${window.esc(isSi && b.name_si ? b.name_si : b.name)}</div>
              <div class="text-xs text-muted mt-1">${window.esc(b.description)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    </section>

    <!-- Class Timetable -->
    <section class="section" id="timetable">
      <div class="container">
        <div class="section-header">
          <div class="section-eyebrow">${window.icon("calendar", 14)} ${window.esc(t("timetableEyebrow"))}</div>
          <h2 class="section-title">${window.esc(t("timetableTitle"))}</h2>
          <p class="section-subtitle">${window.esc(t("timetableSub"))}</p>
        </div>
        <div class="filter-bar" id="tt-filter-bar">
          ${["All", "Physical", "Online"].map((m) => `
            <button class="filter-pill ${window.publicState.timetableFilter === m ? "active" : ""}" onclick="setTimetableFilter('${m}')">${m === "All" ? "All Classes" : m + " Classes"}</button>
          `).join("")}
        </div>
        <div id="public-timetable-wrap">
          ${renderTimetableHtml(timetable, window.publicState.timetableFilter)}
        </div>
      </div>
    </section>

    <!-- Special Announcements -->
    <section class="section section-alt" id="notices">
      <div class="container">
        <div class="section-header">
          <div class="section-eyebrow green">${window.icon("bell", 14)} ${window.esc(t("noticesEyebrow"))}</div>
          <h2 class="section-title">${window.esc(t("noticesTitle"))}</h2>
          <p class="section-subtitle">${window.esc(t("noticesSub"))}</p>
        </div>
        <div class="grid-2">
          ${announcements.length ? announcements.map((a) => `
            <div class="card ann-card ${a.priority}">
              <div style="flex:1">
                <div class="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <span class="tag ${a.priority === "urgent" ? "tag-rose" : a.priority === "important" ? "tag-gold" : "tag-navy"}">
                    ${a.is_pinned ? "Pinned • " : ""}${window.esc(a.priority.toUpperCase())}
                  </span>
                  <span class="tag tag-gray">${window.esc(a.target_mode)}${a.course_title ? ` • ${window.esc(a.course_title)}` : ""}</span>
                </div>
                <h4>${window.esc(isSi && a.title_si ? a.title_si : a.title)}</h4>
                <p>${window.esc(isSi && a.body_si ? a.body_si : a.body)}</p>
                <div class="ann-meta">
                  <span>${window.icon("clock", 13)} ${window.esc((a.created_at || "").slice(0, 10))}</span>
                  <a href="${window.waLink(phone1, `Hi NK Academy, regarding: ${a.title}`)}" target="_blank" rel="noopener" style="color:var(--emerald-600); font-weight:700;">
                    ${window.icon("whatsapp", 13)} Ask on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          `).join("") : `<div class="empty-state">No announcements posted yet.</div>`}
        </div>
      </div>
    </section>

    <!-- Certificate Verification -->
    <section class="section" id="verify">
      <div class="container">
        <div class="card" style="max-width:860px; margin:0 auto; padding:34px; border-radius:22px; background:linear-gradient(135deg,#ffffff 0%,#f6f8ff 100%);">
          <div class="text-center" style="text-align:center;">
            <div class="section-eyebrow gold">${window.icon("shield", 14)} Authentic Verification</div>
            <h2 class="section-title" style="font-size:1.75rem;">${window.esc(t("verifyTitle"))}</h2>
            <p class="section-subtitle mb-3">${window.esc(t("verifySub"))}</p>
          </div>
          <form id="verify-cert-form" class="flex gap-2 flex-wrap" style="max-width:540px; margin:0 auto;">
            <input class="input" id="verify-code-input" placeholder="e.g. NKA-2026-0002" value="NKA-2026-0002" style="flex:1; min-width:200px; text-transform:uppercase; font-weight:700;" required />
            <button class="btn btn-primary" type="submit">${window.icon("search", 17)} Verify</button>
          </form>
          <div id="verify-result" class="mt-3"></div>
        </div>
      </div>
    </section>

    <!-- Join / Inquiry Section -->
    <section class="section section-alt" id="join">
      <div class="container">
        <div class="grid-2" style="align-items:start;">
          <div>
            <div class="section-eyebrow cyan">${window.icon("whatsapp", 14)} Quick Registration</div>
            <h2 class="section-title">${window.esc(t("joinTitle"))}</h2>
            <p class="section-subtitle mb-3">${window.esc(t("joinSub"))}</p>
            <div class="card" style="background:linear-gradient(135deg,#1b1464,#0e0a3d); color:#fff; border:none;">
              <h3 style="margin:0 0 12px;">Contact NK Academy</h3>
              <div style="display:grid; gap:11px; font-size:0.95rem;">
                <div class="flex items-center gap-2">${window.icon("phone", 18)} <span><strong>Call / WhatsApp:</strong> ${window.esc(phone1)} &nbsp;|&nbsp; ${window.esc(phone2)}</span></div>
                <div class="flex items-center gap-2">${window.icon("mail", 18)} <span><strong>Email:</strong> ${window.esc(email)}</span></div>
                <div class="flex items-center gap-2">${window.icon("map", 18)} <span><strong>Modes:</strong> Physical Lab &amp; Live Online Classes</span></div>
              </div>
              <div class="flex flex-wrap gap-2 mt-3">
                <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${window.waLink(phone1, 'Hello NK Academy! I want to join a class.')}">
                  ${window.icon("whatsapp", 16)} WhatsApp ${window.esc(phone1)}
                </a>
                <a class="btn btn-ghost-light btn-sm" target="_blank" rel="noopener" href="${window.waLink(phone2, 'Hello NK Academy! I want to join a class.')}">
                  ${window.icon("whatsapp", 16)} ${window.esc(phone2)}
                </a>
              </div>
            </div>
          </div>

          <form class="card" id="inquiry-form" style="padding:26px;">
            <h3 style="margin:0 0 16px; color:var(--navy-950);">Student Enrollment Inquiry</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>Student Name *</label>
                <input class="input" name="student_name" placeholder="e.g. Kasun Perera" required />
              </div>
              <div class="form-group">
                <label>Parent / Guardian Name</label>
                <input class="input" name="parent_name" placeholder="Optional" />
              </div>
              <div class="form-group">
                <label>WhatsApp / Phone *</label>
                <input class="input" name="phone" placeholder="071 XXXXXXX" required />
              </div>
              <div class="form-group">
                <label>Student Grade</label>
                <select class="select" name="grade">
                  ${[1,2,3,4,5,6,7,8,9,10,11].map((g) => `<option value="Grade ${g}">Grade ${g}</option>`).join("")}
                  <option value="School Leaver / Adult">School Leaver / Adult</option>
                </select>
              </div>
              <div class="form-group">
                <label>Course Interested In</label>
                <select class="select" name="course_interest">
                  ${courses.map((c) => `<option value="${window.esc(c.title)}">${window.esc(c.title)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label>Preferred Mode</label>
                <select class="select" name="mode">
                  <option value="Physical">Physical Class</option>
                  <option value="Online">Live Online Class</option>
                  <option value="Both">Both (Physical + Online)</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>Message / Questions</label>
              <textarea class="textarea" name="message" placeholder="Ask about batch times, fees, or robotics kits..."></textarea>
            </div>
            <button class="btn btn-primary" type="submit" style="width:100%;">
              ${window.icon("send", 17)} Submit Enrollment Request
            </button>
          </form>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="flex items-center gap-3 mb-2">
              <img src="./assets/nk-logo-circle.png" alt="NK Academy" style="width:48px;height:48px;" />
              <div>
                <div style="color:#fff; font-weight:800; font-size:1.15rem;">NK Academy</div>
                <div class="text-xs" style="color:#94a3b8;">ICT • Robotics • Google Workspace</div>
              </div>
            </div>
            <p class="text-sm" style="color:#94a3b8; margin:10px 0 0;">
              Simple, practical technology education for Grade 1–11 students and beginners. Physical lab &amp; live online LMS with teacher-approved certificates.
            </p>
          </div>
          <div>
            <h4>Programs</h4>
            <ul class="footer-links">
              <li><button onclick="setCourseFilter('ICT'); scrollToSection('courses')">Grade 1–11 ICT</button></li>
              <li><button onclick="setCourseFilter('Robotics'); scrollToSection('courses')">Robotics &amp; Electronics</button></li>
              <li><button onclick="setCourseFilter('Productivity'); scrollToSection('courses')">MS Office Mastery</button></li>
              <li><button onclick="setCourseFilter('Digital Skills'); scrollToSection('courses')">Internet &amp; Email</button></li>
              <li><button onclick="setCourseFilter('Google Workspace'); scrollToSection('courses')">Google Workspace</button></li>
            </ul>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul class="footer-links">
              <li><button onclick="scrollToSection('timetable')">Class Timetable</button></li>
              <li><button onclick="scrollToSection('notices')">Special Announcements</button></li>
              <li><button onclick="scrollToSection('verify')">Verify Certificate</button></li>
              <li><button onclick="openAuthModal('login')">Student / Teacher Login</button></li>
            </ul>
          </div>
          <div>
            <h4>Contact Us</h4>
            <ul class="footer-links">
              <li><a href="tel:${phone1.replace(/\s/g, '')}">${window.icon("phone", 14)} ${window.esc(phone1)}</a></li>
              <li><a href="tel:${phone2.replace(/\s/g, '')}">${window.icon("phone", 14)} ${window.esc(phone2)}</a></li>
              <li><a href="mailto:${window.esc(email)}">${window.icon("mail", 14)} ${window.esc(email)}</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2026 NK Academy. All rights reserved.</span>
          <span>Powered by NK Academy Web LMS</span>
        </div>
      </div>
    </footer>

    <a class="wa-float" target="_blank" rel="noopener" href="${window.waLink(phone1, 'Hello NK Academy! I have a question about classes.')}">
      ${window.icon("whatsapp", 21)} <span>WhatsApp Us</span>
    </a>
  `;

  // Bind Verify Certificate form
  document.getElementById("verify-cert-form").onsubmit = async (e) => {
    e.preventDefault();
    const code = document.getElementById("verify-code-input").value.trim().toUpperCase();
    const box = document.getElementById("verify-result");
    box.innerHTML = `<p class="text-muted" style="text-align:center;">Checking certificate ID...</p>`;
    try {
      const res = await window.api(`/api/certificates/verify/${encodeURIComponent(code)}`);
      if (!res.valid) {
        box.innerHTML = `<div class="card" style="background:var(--gold-100); border-color:var(--gold-500); text-align:center;">
          <strong>Certificate ${window.esc(res.cert_code)}</strong> is currently <strong>${window.esc(res.status)}</strong> — ${window.esc(res.message)}
        </div>`;
        return;
      }
      const c = res.certificate;
      window._lastPrintHtml = window.buildCertificateHTML(c, res.settings);
      box.innerHTML = `
        <div class="card" style="background:var(--emerald-100); border-color:var(--emerald-500);">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div>
              <span class="tag tag-green">${window.icon("check", 14)} VERIFIED OFFICIAL CERTIFICATE</span>
              <h3 style="margin:8px 0 2px; color:#064e3b;">${window.esc(c.student_name)}</h3>
              <div class="text-sm" style="color:#065f46;"><strong>${window.esc(c.course_title)}</strong> • ${window.esc(c.grade_label)} • Issued ${window.esc(c.issued_date)}</div>
              <div class="text-xs mt-1" style="color:#065f46;">ID: ${window.esc(c.cert_code)} • Approved by ${window.esc(c.approved_by)}</div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="openVerifiedCertPreview()">
              ${window.icon("printer", 15)} View &amp; Print
            </button>
          </div>
        </div>
      `;
    } catch (err) {
      box.innerHTML = `<div class="card" style="background:var(--rose-100); border-color:var(--rose-600); text-align:center; color:var(--rose-600); font-weight:600;">${window.esc(err.message)}</div>`;
    }
  };

  // Bind Inquiry Form
  document.getElementById("inquiry-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    try {
      const res = await window.api("/api/inquiries", { method: "POST", body: JSON.stringify(payload) });
      window.toast(res.message, "success");
      e.target.reset();
    } catch (err) {
      window.toast(err.message, "error");
    }
  };
};

window.renderCourseCardsHtml = function (courses, filter = "All") {
  const isSi = window.currentLang === "si";
  const list = filter === "All" ? courses : courses.filter((c) => c.category === filter);
  if (!list.length) return `<div class="empty-state">No courses found in this category.</div>`;
  return list.map((c) => {
    const color = c.accent_color || "#1b1464";
    return `
      <div class="card course-card card-hover">
        <div class="course-card-top" style="background:linear-gradient(135deg, ${window.esc(color)} 0%, #1b1464 100%)">
          <div class="course-card-meta">
            <span class="course-badge-pill">${window.esc(c.category)}</span>
            <span class="course-badge-pill">${window.esc(c.mode)}</span>
          </div>
          <h3>${window.esc(isSi && c.title_si ? c.title_si : c.title)}</h3>
          <div class="grade-sub">${window.esc(c.grade_range)} • ${c.duration_weeks} Weeks</div>
        </div>
        <div class="course-card-body">
          <p class="course-desc">${window.esc(isSi && c.description_si ? c.description_si : c.description)}</p>
          <ul class="course-highlights">
            ${(c.highlights || []).slice(0, 4).map((h) => `<li>${window.icon("check", 15)} <span>${window.esc(h)}</span></li>`).join("")}
          </ul>
          <div class="flex flex-wrap gap-2 mb-3">
            <span class="tag tag-navy">${window.icon("video", 13)} ${c.lesson_count || 0} Lessons</span>
            <span class="tag tag-cyan">${window.icon("zap", 13)} ${c.quiz_count || 0} Quizzes</span>
            ${c.badge_name ? `<span class="tag tag-gold">${window.icon("award", 13)} Badge</span>` : ""}
          </div>
          <div class="course-footer">
            <div class="course-price">Rs. ${Number(c.fee_lkr || 0).toLocaleString()} <small>/ mo</small></div>
            <button class="btn btn-primary btn-sm" onclick="openCourseAction(${c.id}, '${window.esc(c.title).replace(/'/g, "\\'")}')">
              ${window.user ? "Open LMS" : "Enroll Now"}
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");
};

window.renderTimetableHtml = function (rows, modeFilter = "All") {
  const list = modeFilter === "All" ? rows : rows.filter((r) => r.mode === modeFilter);
  if (!list.length) return `<div class="card empty-state">No classes scheduled for this filter.</div>`;
  return `
    <!-- Desktop / Large Tablet Table -->
    <div class="table-wrap tt-desktop">
      <table>
        <thead>
          <tr>
            <th>Day</th>
            <th>Time</th>
            <th>Class / Course</th>
            <th>Grade</th>
            <th>Mode</th>
            <th>Location / Link</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((r) => `
            <tr>
              <td class="font-bold" style="color:var(--navy-900); white-space:nowrap;">${window.esc(r.day_of_week)}</td>
              <td style="white-space:nowrap;"><span class="flex items-center gap-2">${window.icon("clock", 14)} ${window.esc(r.start_time)} – ${window.esc(r.end_time)}</span></td>
              <td>
                <div class="font-bold">${window.esc(r.title)}</div>
                ${r.teacher_note ? `<div class="text-xs text-muted">${window.esc(r.teacher_note)}</div>` : ""}
              </td>
              <td style="white-space:nowrap;"><span class="tag tag-navy">${window.esc(r.grade_label || "All")}</span></td>
              <td style="white-space:nowrap;"><span class="tag ${r.mode === "Online" ? "tag-cyan" : "tag-green"}">${window.esc(r.mode)}</span></td>
              <td class="text-sm">
                ${r.mode === "Online" && String(r.location_or_link).startsWith("http")
                  ? `<a href="${window.esc(r.location_or_link)}" target="_blank" rel="noopener" style="color:var(--cyan-600); font-weight:700; white-space:nowrap;">Join Live Link ${window.icon("external", 13)}</a>`
                  : window.esc(r.location_or_link || "—")}
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    <!-- Mobile / Small Tablet Native Cards -->
    <div class="tt-mobile">
      ${list.map((r) => {
        const isOnline = r.mode === "Online";
        const isUrl = String(r.location_or_link || "").startsWith("http");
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
            ${r.teacher_note ? `<div class="tt-card-note">${window.esc(r.teacher_note)}</div>` : ""}
            <div class="tt-card-meta">
              <span class="tag tag-navy">${window.esc(r.grade_label || "All")}</span>
              ${isOnline && isUrl
                ? `<a class="tt-join-btn" href="${window.esc(r.location_or_link)}" target="_blank" rel="noopener">${window.icon("video", 14)} Join Live Class</a>`
                : `<span class="tt-venue">${window.icon("map", 13)} ${window.esc(r.location_or_link || "—")}</span>`}
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
};

window.setCourseFilter = function (cat) {
  window.publicState.courseFilter = cat;
  const bar = document.getElementById("course-filter-bar");
  const grid = document.getElementById("public-courses-grid");
  if (bar) {
    bar.querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("active", b.textContent === cat));
  }
  if (grid && window.publicState.overview) {
    grid.innerHTML = window.renderCourseCardsHtml(window.publicState.overview.courses, cat);
  }
};

window.setTimetableFilter = function (mode) {
  window.publicState.timetableFilter = mode;
  const bar = document.getElementById("tt-filter-bar");
  const wrap = document.getElementById("public-timetable-wrap");
  if (bar) {
    bar.querySelectorAll(".filter-pill").forEach((b) => {
      const m = b.textContent.startsWith("All") ? "All" : b.textContent.split(" ")[0];
      b.classList.toggle("active", m === mode);
    });
  }
  if (wrap && window.publicState.overview) {
    wrap.innerHTML = window.renderTimetableHtml(window.publicState.overview.timetable, mode);
  }
};

window.openCourseAction = function (courseId) {
  if (window.user) {
    if (window.user.role === "admin") {
      window.navigate("admin", { tab: "courses" });
    } else {
      window.openStudentCourseLMS(courseId);
    }
  } else {
    window.openAuthModal("register", courseId);
  }
};

window.openVerifiedCertPreview = function () {
  if (!window._lastPrintHtml) return;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Close</button>
    <button class="btn btn-gold" onclick="triggerCertPrint()">${window.icon("printer", 16)} Print / Save as PDF</button>
  `;
  window.openModal("Verified Certificate Preview (A4 Landscape)", window._lastPrintHtml, { xlarge: true, footerHtml: footer });
};

window.openJoinOrLogin = function () {
  if (window.user) {
    window.navigate(window.user.role === "admin" ? "admin" : "student");
  } else {
    window.scrollToSection("join");
  }
};
