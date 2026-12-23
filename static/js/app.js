/* NK Academy — App Router, Navbar, Auth Modal & Initialization */

window.user = null;
window.currentView = "public";
window.currentOpts = {};

function renderShell(contentHtml = "") {
  const u = window.user;
  const app = document.getElementById("app");
  app.innerHTML = `
    <header class="navbar">
      <div class="container navbar-inner">
        <a class="brand" onclick="navigate('public')">
          <img src="./assets/nk-logo.png" alt="NK Academy Logo" />
          <div class="brand-text">
            <span class="brand-name">NK Academy</span>
            <span class="brand-sub">${window.esc(t("brandSub"))}</span>
          </div>
        </a>

        <nav class="nav-links" id="main-nav-links">
          <button class="nav-link ${window.currentView === "public" ? "active" : ""}" onclick="navigate('public'); closeMobileNav();">${window.esc(t("navHome"))}</button>
          <button class="nav-link" onclick="scrollToSection('courses'); closeMobileNav();">${window.esc(t("navCourses"))}</button>
          <button class="nav-link" onclick="scrollToSection('timetable'); closeMobileNav();">${window.esc(t("navTimetable"))}</button>
          <button class="nav-link" onclick="scrollToSection('notices'); closeMobileNav();">${window.esc(t("navNotices"))}</button>
          <button class="nav-link" onclick="scrollToSection('verify'); closeMobileNav();">${window.esc(t("navVerify"))}</button>
        </nav>

        <div class="nav-actions">
          <div class="lang-toggle" title="Switch language">
            <button class="lang-btn ${window.currentLang === "en" ? "active" : ""}" onclick="setLang('en')">EN</button>
            <button class="lang-btn ${window.currentLang === "si" ? "active" : ""}" onclick="setLang('si')">සිං</button>
          </div>
          ${u ? `
            <button class="btn ${u.role === "admin" ? "btn-gold" : "btn-cyan"} btn-sm btn-pill nav-cta-btn" onclick="navigate('${u.role === "admin" ? "admin" : "student"}')">
              ${window.icon(u.role === "admin" ? "settings" : "video", 15)}
              <span class="nav-cta-label">${u.role === "admin" ? window.esc(t("navAdmin")) : window.esc(t("navDashboard"))}</span>
            </button>
            <button class="btn btn-outline btn-sm btn-pill nav-logout-btn" onclick="logout()" title="${window.esc(t("navLogout"))}" aria-label="${window.esc(t("navLogout"))}">
              ${window.icon("logout", 15)}
            </button>
          ` : `
            <button class="btn btn-primary btn-sm btn-pill nav-cta-btn" onclick="openAuthModal('login')">
              ${window.icon("user", 15)}
              <span class="hide-sm">${window.esc(t("navLogin"))}</span>
              <span class="show-sm">${window.currentLang === "si" ? "පිවිසෙන්න" : "Login"}</span>
            </button>
          `}
          <button class="mobile-menu-btn" onclick="toggleMobileNav()" aria-label="Menu">
            ${window.icon("menu", 20)}
          </button>
        </div>
      </div>
    </header>
    <div id="view-root">${contentHtml}</div>
  `;
}

window.toggleMobileNav = function () {
  const n = document.getElementById("main-nav-links");
  if (n) n.classList.toggle("open");
};

window.closeMobileNav = function () {
  const n = document.getElementById("main-nav-links");
  if (n) n.classList.remove("open");
};

window.setLang = function (lang) {
  window.currentLang = lang;
  localStorage.setItem("nk_lang", lang);
  window.navigate(window.currentView, window.currentOpts);
};

window.navigate = async function (view, opts = {}) {
  window.currentView = view;
  window.currentOpts = opts;
  renderShell(`<div class="boot-loader" style="min-height:60vh;"><img src="./assets/nk-logo-circle.png" class="boot-logo" style="width:56px;height:56px;" /><p>Loading...</p></div>`);
  const root = document.getElementById("view-root");
  try {
    if (view === "student" && window.user) {
      await window.renderStudentPortal(root, opts);
    } else if (view === "admin" && window.user && window.user.role === "admin") {
      await window.renderAdminPortal(root, opts);
    } else {
      window.currentView = "public";
      await window.renderPublicHome(root);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  } catch (err) {
    console.error(err);
    window.toast(err.message || "Something went wrong", "error");
    root.innerHTML = `<div class="container section"><div class="card empty-state"><h3>Oops!</h3><p>${window.esc(err.message)}</p><button class="btn btn-primary" onclick="navigate('public')">Go Home</button></div></div>`;
  }
};

window.scrollToSection = async function (sectionId) {
  if (window.currentView !== "public") {
    await window.navigate("public");
  }
  setTimeout(() => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 60);
};

window.openAuthModal = function (mode = "login", preselectCourseId = null) {
  const isReg = mode === "register";
  const courses = (window.publicState.overview && window.publicState.overview.courses) || [];
  const html = `
    <div style="text-align:center; margin-bottom:14px;">
      <img src="./assets/nk-logo-circle.png" alt="NK Academy" style="width:68px;height:68px;margin:0 auto 6px;" />
      <div class="text-sm text-muted">${isReg ? "Create your free NK Academy Student LMS account" : "Sign in to access YouTube LMS, quizzes, badges & certificates"}</div>
    </div>

    <div class="tabs" style="justify-content:center;">
      <button type="button" class="tab-btn ${!isReg ? "active" : ""}" onclick="openAuthModal('login')">Sign In</button>
      <button type="button" class="tab-btn ${isReg ? "active" : ""}" onclick="openAuthModal('register', ${preselectCourseId || "null"})">New Student Register</button>
    </div>

    ${isReg ? `
      <form id="auth-register-form">
        <div class="form-grid">
          <div class="form-group"><label>Full Name *</label><input class="input" name="name" placeholder="e.g. Kavindu Perera" required /></div>
          <div class="form-group"><label>WhatsApp / Phone *</label><input class="input" name="phone" placeholder="071 XXXXXXX" required /></div>
          <div class="form-group"><label>Email *</label><input class="input" type="email" name="email" placeholder="student@example.com" required /></div>
          <div class="form-group"><label>Password *</label><input class="input" type="password" name="password" minlength="5" placeholder="Min 5 chars" required /></div>
          <div class="form-group"><label>Grade</label><select class="select" name="grade">${[1,2,3,4,5,6,7,8,9,10,11].map((g) => `<option value="Grade ${g}">Grade ${g}</option>`).join("")}<option>Adult / Beginner</option></select></div>
          <div class="form-group"><label>Learning Mode</label><select class="select" name="mode"><option>Physical</option><option>Online</option><option>Both</option></select></div>
        </div>
        <div class="form-group"><label>Parent / Guardian Name</label><input class="input" name="parent_name" placeholder="Optional" /></div>
        ${courses.length ? `<div class="form-group"><label>Start with Course</label><select class="select" name="course_id">${courses.map((c) => `<option value="${c.id}" ${c.id === preselectCourseId ? "selected" : ""}>${window.esc(c.title)}</option>`).join("")}</select></div>` : ""}
        <button class="btn btn-primary" type="submit" style="width:100%;">Create Student Account &amp; Enter LMS</button>
      </form>
    ` : `
      <form id="auth-login-form">
        <div class="form-group"><label>Email Address</label><input class="input" type="email" id="login-email" name="email" placeholder="mailtonke@gmail.com" required /></div>
        <div class="form-group"><label>Password</label><input class="input" type="password" id="login-password" name="password" placeholder="Enter password" required /></div>
        <button class="btn btn-primary" type="submit" style="width:100%;">${window.icon("user", 16)} Sign In</button>
      </form>

      <div class="card mt-3" style="background:var(--bg); padding:12px;">
        <div class="text-xs font-bold mb-2" style="color:var(--navy-900);">Quick Demo Accounts (click to fill &amp; test):</div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-gold btn-sm" onclick="fillDemoLogin('mailtonke@gmail.com','nkadmin123')">Teacher Admin Demo</button>
          <button type="button" class="btn btn-cyan btn-sm" onclick="fillDemoLogin('kavindu@student.nk','student123')">Student LMS Demo</button>
        </div>
      </div>
    `}
  `;
  window.openModal(isReg ? "Join NK Academy LMS" : "Welcome Back to NK Academy", html);

  const loginForm = document.getElementById("auth-login-form");
  if (loginForm) {
    loginForm.onsubmit = async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      try {
        const res = await window.api("/api/auth/login", { method: "POST", body: JSON.stringify(payload) });
        window.user = res.user;
        localStorage.setItem("nk_token", res.token);
        window.closeModal();
        window.toast(`Welcome, ${res.user.name}!`, "success");
        window.navigate(res.user.role === "admin" ? "admin" : "student");
      } catch (err) {
        window.toast(err.message, "error");
      }
    };
  }

  const regForm = document.getElementById("auth-register-form");
  if (regForm) {
    regForm.onsubmit = async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      try {
        const res = await window.api("/api/auth/register", { method: "POST", body: JSON.stringify(payload) });
        window.user = res.user;
        localStorage.setItem("nk_token", res.token);
        window.publicState.overview = null;
        window.closeModal();
        window.toast("Account created! Welcome to NK Academy LMS.", "success");
        window.navigate("student");
      } catch (err) {
        window.toast(err.message, "error");
      }
    };
  }
};

window.fillDemoLogin = function (email, pass) {
  const eEl = document.getElementById("login-email");
  const pEl = document.getElementById("login-password");
  if (eEl && pEl) {
    eEl.value = email;
    pEl.value = pass;
  }
};

window.logout = async function () {
  try {
    await window.api("/api/auth/logout", { method: "POST", body: "{}" });
  } catch (_) {}
  window.user = null;
  localStorage.removeItem("nk_token");
  window.toast("Signed out successfully.", "info");
  window.navigate("public");
};

/* Boot App */
(async function boot() {
  try {
    const me = await window.api("/api/auth/me");
    window.user = me.user || null;
  } catch (_) {
    window.user = null;
  }
  await window.navigate("public");
})();
