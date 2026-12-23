/* NK Academy — API Helper, Icons, YouTube/WhatsApp Helpers & Print Certificate Renderer */

window.api = async function (url, options = {}) {
  const isStaticHost = window.location.hostname.endsWith("github.io") || window.location.protocol === "file:";
  if (isStaticHost && window.demoApi) {
    return window.demoApi(url, options);
  }
  const token = localStorage.getItem("nk_token");
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const resp = await fetch(url, { ...options, headers, credentials: "same-origin" });
  let data = {};
  try {
    data = await resp.json();
  } catch (_) {
    data = {};
  }
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
};

window.esc = function (str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

window.extractYouTubeId = function (url) {
  if (!url) return "";
  const s = url.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/) || s.match(/[?&]v=([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
};

window.normalizeSLPhone = function (phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) return digits;
  if (digits.startsWith("0") && digits.length === 10) return "94" + digits.slice(1);
  if (digits.length === 9 && digits.startsWith("7")) return "94" + digits;
  return digits;
};

window.waLink = function (phone, message = "") {
  const num = window.normalizeSLPhone(phone);
  return `https://wa.me/${num}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
};

window.toast = function (msg, type = "info") {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  const icon = type === "success" ? "check" : type === "error" ? "alert" : type === "gold" ? "award" : "bell";
  el.innerHTML = `${window.icon(icon, 18)} <span>${window.esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(10px)";
    setTimeout(() => el.remove(), 220);
  }, 3600);
};

window.openModal = function (title, bodyHtml, options = {}) {
  const root = document.getElementById("modal-root");
  const sizeClass = options.wide ? "wide" : options.xlarge ? "xlarge" : "";
  root.innerHTML = `
    <div class="modal-backdrop" id="active-modal-bg">
      <div class="modal-box ${sizeClass}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${title}</h3>
          <button class="modal-close" type="button" id="active-modal-close" aria-label="Close">
            ${window.icon("x", 18)}
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${options.footerHtml ? `<div class="modal-footer">${options.footerHtml}</div>` : ""}
      </div>
    </div>
  `;
  const close = () => { root.innerHTML = ""; if (options.onClose) options.onClose(); };
  document.getElementById("active-modal-close").onclick = close;
  document.getElementById("active-modal-bg").onclick = (e) => {
    if (e.target.id === "active-modal-bg") close();
  };
  return close;
};

window.closeModal = function () {
  const root = document.getElementById("modal-root");
  if (root) root.innerHTML = "";
};

/* Crisp inline SVG icons (no external icon library needed!) */
window.icon = function (name, size = 18) {
  const paths = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    video: '<rect x="2" y="5" width="14" height="14" rx="2"/><polygon points="22 7 16 12 22 17 22 7"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    whatsapp: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><line x1="12" y1="2" x2="12" y2="8"/><circle cx="9" cy="14" r="1.5"/><circle cx="15" cy="14" r="1.5"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    "file-text": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    graduation: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    sparkles: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09c-.658.003-1.25.396-1.51 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    map: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
    arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  };
  const d = paths[name] || paths.star;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0">${d}</svg>`;
};

/* Printable A4 Certificate HTML Builder (shared by Public Verify, Student Portal, and Admin!) */
window.buildCertificateHTML = function (cert, settings = {}) {
  const academy = settings.academy_name || "NK Academy";
  const teacher = cert.approved_by || settings.teacher_name || "NK Academy Instructor";
  const teacherTitle = settings.teacher_title || "Founder & Senior ICT / Robotics Instructor";
  const phones = [settings.phone_1 || "071 2537212", settings.phone_2 || "071 2537210"].filter(Boolean).join(" / ");
  const email = settings.email || "mailtonke@gmail.com";
  const issuedDate = cert.issued_date || new Date().toISOString().slice(0, 10);

  return `
    <div class="cert-sheet">
      <div class="cert-inner-border">
        <span class="cert-corner tl"></span>
        <span class="cert-corner tr"></span>
        <span class="cert-corner bl"></span>
        <span class="cert-corner br"></span>

        <div>
          <img src="./assets/nk-logo-circle.png" alt="NK Academy Logo" class="cert-logo" />
          <div class="cert-academy">${window.esc(academy)}</div>
          <div class="cert-heading">Certificate of Achievement</div>
          <div class="cert-sub">Officially Approved &amp; Verified</div>

          <p style="margin: 6px 0; font-size: 0.96rem; color: #475569;">This is proudly presented to</p>
          <div class="cert-student-name">${window.esc(cert.student_name)}</div>
          ${cert.grade ? `<div style="font-size: 0.86rem; color: #64748b; margin-bottom: 10px;">${window.esc(cert.grade)} ${cert.student_code ? `• ${window.esc(cert.student_code)}` : ""}</div>` : ""}

          <p style="margin: 10px auto 4px; max-width: 680px; font-size: 0.96rem; color: #334155;">
            for successfully completing all video lessons, practical assignments, and assessments in
          </p>
          <div class="cert-course-title">${window.esc(cert.course_title)}</div>
          <div style="margin-top: 8px;">
            <span style="display:inline-block; background:#fef3c7; color:#92400e; border:1px solid #f59e0b; padding:4px 16px; border-radius:999px; font-weight:800; font-size:0.86rem;">
              ${window.esc(cert.grade_label || "Merit")} ${cert.score_avg ? `• Overall Score: ${cert.score_avg}%` : ""}
            </span>
          </div>
          ${cert.teacher_note ? `<p style="margin: 12px auto 0; max-width: 620px; font-size: 0.84rem; font-style: italic; color: #475569;">"${window.esc(cert.teacher_note)}"</p>` : ""}
        </div>

        <div>
          <div class="cert-meta-row">
            <div class="cert-sig-block">
              <div style="font-weight:700; color:#1b1464; margin-bottom:6px;">${window.esc(issuedDate)}</div>
              <div class="cert-sig-line"></div>
              <div style="font-weight:700;">Date of Issue</div>
              <div style="font-size:0.75rem; color:#64748b;">Issued via NK Academy LMS</div>
            </div>

            <div class="cert-sig-block">
              <div class="cert-seal">
                <span>Verified</span>
                <span style="font-size:0.82rem; margin:2px 0;">★</span>
                <span>NK Academy</span>
              </div>
            </div>

            <div class="cert-sig-block">
              <div style="font-family:'Playfair Display',Georgia,serif; font-style:italic; font-size:1.15rem; color:#1b1464; margin-bottom:4px;">${window.esc(teacher)}</div>
              <div class="cert-sig-line"></div>
              <div style="font-weight:700;">${window.esc(teacher)}</div>
              <div style="font-size:0.75rem; color:#64748b;">${window.esc(teacherTitle)}</div>
            </div>
          </div>

          <div class="cert-code-strip">
            <span><strong>Certificate ID:</strong> ${window.esc(cert.cert_code)}</span>
            <span>Verify online at NK Academy • ${window.esc(phones)}</span>
            <span>${window.esc(email)}</span>
          </div>
        </div>
      </div>
    </div>
  `;
};

window.printCertificateById = async function (certId) {
  try {
    const data = await window.api(`/api/certificates/${certId}`);
    if (data.certificate.status !== "approved") {
      window.toast("Only teacher-approved certificates can be printed.", "error");
      return;
    }
    const html = window.buildCertificateHTML(data.certificate, data.settings);
    const footer = `
      <button class="btn btn-outline" onclick="closeModal()">Close</button>
      <button class="btn btn-gold" onclick="triggerCertPrint()">${window.icon("printer", 17)} Print / Save as PDF</button>
    `;
    window._lastPrintHtml = html;
    window.openModal("Official Certificate Preview (A4 Landscape)", html, { xlarge: true, footerHtml: footer });
  } catch (err) {
    window.toast(err.message, "error");
  }
};

window.triggerCertPrint = function () {
  const root = document.getElementById("print-root");
  if (!root || !window._lastPrintHtml) return;
  root.innerHTML = window._lastPrintHtml;
  setTimeout(() => window.print(), 120);
};
