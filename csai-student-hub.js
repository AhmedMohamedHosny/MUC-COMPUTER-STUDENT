import { CONFIG } from "./config.js";

const API = CONFIG.apiBaseUrl;
let hubData = null;
let currentView = "courses"; // 'courses' | 'dashboard' | 'course'
let selectedCourseId = "";
let activeCourseTab = "course"; // 'course' | 'attendance' | 'quizzes' | 'grades'
let drawerOpen = window.innerWidth > 820;
let searchText = "";
let filterMode = "all";
let sortMode = "name";
let cardMode = "card";
let collapsedSections = new Set();

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getLockedSid() {
  for (const k of ["muc_csai_locked_sid", "muc_student_id", "studentId"]) {
    const v = (localStorage.getItem(k) || "").trim();
    if (/^\d{5,12}$/.test(v)) return v;
  }
  return "";
}

function getDeviceId() {
  let d = localStorage.getItem("muc_device_id") || localStorage.getItem("deviceId");
  if (!d) {
    d = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("muc_device_id", d);
  }
  return d;
}

function fmtDate(ms) {
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleString("en-US", {
      weekday: "short", day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  } catch { return ""; }
}

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function getInitials(name) {
  const parts = String(name || "ST").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name || "ST").slice(0, 2).toUpperCase();
}

function firstName(name) {
  return String(name || "Student").trim().split(/\s+/)[0] || "Student";
}

// Moodle-style geometric SVG course banners
function coursePatternSvg(seedStr) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  const palettes = [
    { bg: "#d9dde1", c1: "#c5cbd2", c2: "#e8ebee", type: "tri" },
    { bg: "#f6c967", c1: "#ebb749", c2: "#fad88d", type: "hex" },
    { bg: "#f47ca0", c1: "#e66088", c2: "#f89bb7", type: "tri" },
    { bg: "#0fb884", c1: "#0a9d6f", c2: "#33cc9c", type: "plaid" },
    { bg: "#6eb2f7", c1: "#4e9af0", c2: "#95c7fa", type: "rings" },
    { bg: "#e86c97", c1: "#d65280", c2: "#f18fb1", type: "rings" }
  ];
  const p = palettes[hash % palettes.length];
  if (p.type === "hex") {
    return `<svg viewBox="0 0 320 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="320" height="120" fill="${p.bg}"/><g fill="${p.c1}" opacity="0.55"><polygon points="40,10 70,28 70,62 40,80 10,62 10,28"/><polygon points="110,10 140,28 140,62 110,80 80,62 80,28"/><polygon points="180,10 210,28 210,62 180,80 150,62 150,28"/><polygon points="250,10 280,28 280,62 250,80 220,62 220,28"/><polygon points="75,65 105,83 105,117 75,135 45,117 45,83"/><polygon points="215,65 245,83 245,117 215,135 185,117 185,83"/></g></svg>`;
  }
  if (p.type === "plaid") {
    return `<svg viewBox="0 0 320 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="320" height="120" fill="${p.bg}"/><g fill="${p.c1}" opacity="0.45"><rect x="0" y="18" width="320" height="22"/><rect x="0" y="72" width="320" height="26"/><rect x="30" y="0" width="24" height="120"/><rect x="110" y="0" width="24" height="120"/><rect x="195" y="0" width="24" height="120"/><rect x="270" y="0" width="24" height="120"/></g></svg>`;
  }
  if (p.type === "rings") {
    return `<svg viewBox="0 0 320 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="320" height="120" fill="${p.bg}"/><g fill="none" stroke="${p.c1}" stroke-width="14" opacity="0.5"><circle cx="48" cy="34" r="24"/><circle cx="136" cy="34" r="24"/><circle cx="224" cy="34" r="24"/><circle cx="305" cy="34" r="24"/><circle cx="92" cy="94" r="24"/><circle cx="180" cy="94" r="24"/><circle cx="268" cy="94" r="24"/></g></svg>`;
  }
  return `<svg viewBox="0 0 320 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="320" height="120" fill="${p.bg}"/><polygon points="0,0 110,0 55,95" fill="${p.c1}" opacity="0.55"/><polygon points="110,0 220,0 165,95" fill="${p.c2}" opacity="0.55"/><polygon points="220,0 320,0 275,95" fill="${p.c1}" opacity="0.5"/><polygon points="55,120 165,120 110,25" fill="${p.c1}" opacity="0.35"/><polygon points="165,120 275,120 220,25" fill="${p.c2}" opacity="0.4"/></svg>`;
}

function getGeoOnce() {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve({ ok: false });
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; resolve({ ok: false }); } }, 7000);
    navigator.geolocation.getCurrentPosition(
      (p) => { if (!done) { done = true; clearTimeout(t); resolve({ ok: true, lat: p.coords.latitude, lng: p.coords.longitude }); } },
      () => { if (!done) { done = true; clearTimeout(t); resolve({ ok: false }); } },
      { enableHighAccuracy: true, timeout: 6500, maximumAge: 0 }
    );
  });
}

async function fetchHub(studentId) {
  const res = await fetch(`${API}/api/student/hub/${encodeURIComponent(studentId)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Unable to load student profile");
  hubData = data;
  localStorage.setItem("muc_csai_locked_sid", studentId);
  localStorage.setItem("muc_student_id", studentId);
  return data;
}

function openAttendanceCheckIn(sessionId = "") {
  if (!window.CSAI_STUDENT_CHECKIN) return alert("Check-in module loading, please retry.");
  window.CSAI_STUDENT_CHECKIN.open({
    studentId: hubData ? hubData.student.id : getLockedSid(),
    sessionId: sessionId || undefined
  });
}

function renderNavbar() {
  const linksBar = document.getElementById("nav-links-bar");
  const rightBar = document.getElementById("nav-right-bar");
  const brandBtn = document.getElementById("nav-brand-home");
  if (brandBtn) brandBtn.onclick = () => { if (hubData) { currentView = "courses"; selectedCourseId = ""; renderApp(); } };

  if (!hubData) {
    linksBar.innerHTML = "";
    rightBar.innerHTML = `<span style="font-size:12px;opacity:0.88;font-weight:600;">CSAI Student Portal</span>`;
    return;
  }

  linksBar.innerHTML = `
    <button type="button" class="nav-link-btn ${currentView === "dashboard" ? "active" : ""}" data-nav="dashboard">Dashboard</button>
    <button type="button" class="nav-link-btn ${currentView === "courses" || currentView === "course" ? "active" : ""}" data-nav="courses">My courses</button>
  `;
  linksBar.querySelectorAll(".nav-link-btn").forEach((b) => {
    b.onclick = () => {
      currentView = b.dataset.nav;
      selectedCourseId = "";
      renderApp();
    };
  });

  rightBar.innerHTML = `
    <button id="nav-quick-pin" type="button" class="icon-btn">⚡ Quick PIN</button>
    <button id="nav-refresh-btn" type="button" class="icon-btn" title="Refresh data">↻</button>
    <div class="avatar-circle" title="${esc(hubData.student.name)} (ID: ${esc(hubData.student.id)})">${esc(getInitials(hubData.student.name))}</div>
  `;
  document.getElementById("nav-quick-pin").onclick = () => openAttendanceCheckIn("");
  const rBtn = document.getElementById("nav-refresh-btn");
  rBtn.onclick = async () => {
    rBtn.disabled = true; rBtn.textContent = "…";
    try { await fetchHub(hubData.student.id); renderApp(); }
    catch (e) { alert(e.message); rBtn.disabled = false; rBtn.textContent = "↻"; }
  };
}

function renderLogin(errMsg = "") {
  renderNavbar();
  const shell = document.getElementById("app-shell");
  shell.innerHTML = `
    <div class="container-main" style="max-width:460px;margin-top:46px;">
      <div class="overview-box" style="padding:30px 26px;text-align:center;">
        <img src="./logo.png" alt="MUC" style="width:72px;height:72px;object-fit:contain;margin-bottom:10px;" />
        <h1 class="page-title-serif" style="font-size:22px;margin-bottom:4px;">Student Portal Sign In</h1>
        <p style="font-size:13px;color:#64748b;margin:0 0 20px;">
          Enter your University Student ID to access your enrolled courses, attendance history, lecture materials, online quizzes, and grades.
        </p>
        <div style="text-align:left;margin-bottom:12px;">
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:5px;">Student ID</label>
          <input id="login-sid-inp" type="text" inputmode="numeric" placeholder="e.g. 25120905"
            style="width:100%;padding:12px;border:2px solid #cbd5e1;border-radius:8px;font-size:18px;font-weight:800;text-align:center;font-family:monospace;outline:none;" />
        </div>
        <div style="background:#fef3c7;color:#92400e;border:1px solid #fde68a;border-radius:8px;padding:9px 12px;font-size:12px;font-weight:600;margin-bottom:14px;text-align:left;">
          🔒 <b>Device Lock:</b> Your Student ID locks to this device automatically after verification to prevent proxy attendance and exam impersonation.
        </div>
        ${errMsg ? `<div style="background:#fee2e2;color:#b91c1c;padding:9px;border-radius:8px;font-size:12.5px;font-weight:700;margin-bottom:12px;">❌ ${esc(errMsg)}</div>` : ""}
        <button id="login-go-btn" type="button" class="btn btn-primary" style="width:100%;padding:12px;font-size:15px;">Sign In to My Courses</button>
      </div>
    </div>
  `;
  const inp = document.getElementById("login-sid-inp");
  const btn = document.getElementById("login-go-btn");
  const go = async () => {
    const sid = (inp.value || "").replace(/\D/g, "").trim();
    if (!/^\d{5,12}$/.test(sid)) return renderLogin("Please enter a valid numeric Student ID.");
    btn.disabled = true; btn.textContent = "Verifying enrollment...";
    try { await fetchHub(sid); currentView = "courses"; renderApp(); }
    catch (e) { renderLogin(e.message); }
  };
  btn.onclick = go;
  inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
  setTimeout(() => inp.focus(), 100);
}

// =========================================================
// MY COURSES & DASHBOARD VIEW (Moodle-MUC Exact Style)
// =========================================================
function renderMyCourses() {
  renderNavbar();
  const shell = document.getElementById("app-shell");
  const { student, courses } = hubData;

  const liveCourses = courses.filter((c) => c.attendance && c.attendance.activeSession);
  const q = searchText.trim().toLowerCase();

  let list = courses.filter((c) => {
    if (filterMode === "live" && !(c.attendance && c.attendance.activeSession)) return false;
    if (filterMode === "quizzes" && !c.quizzes.some((qz) => qz.status === "active")) return false;
    if (q && !(String(c.courseName).toLowerCase().includes(q) || String(c.courseCode).toLowerCase().includes(q))) return false;
    return true;
  });

  if (sortMode === "name") list.sort((a, b) => String(a.courseName).localeCompare(String(b.courseName)));
  else if (sortMode === "attendance") list.sort((a, b) => b.attendance.percentage - a.attendance.percentage);

  const totalSessionsAll = courses.reduce((a, c) => a + (c.attendance.totalSessions || 0), 0);
  const totalAttendedAll = courses.reduce((a, c) => a + (c.attendance.attendedCount || 0), 0);
  const overallPct = totalSessionsAll > 0 ? Math.round((totalAttendedAll / totalSessionsAll) * 100) : 100;
  const openQuizzesAll = courses.reduce((a, c) => a + c.quizzes.filter((qz) => qz.status === "active").length, 0);

  shell.innerHTML = `
    <div class="container-main">
      <h1 class="page-title-serif">${currentView === "dashboard" ? "Dashboard" : "My courses"}</h1>
      <div class="greeting-serif">Hi, ${esc(firstName(student.name))}! 👋</div>

      ${currentView === "dashboard" ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin-bottom:20px;">
          <div class="overview-box" style="padding:16px;border-top:4px solid var(--muc-red);">
            <div style="font-size:12px;color:#64748b;font-weight:700;">Enrolled Courses</div>
            <div style="font-size:28px;font-weight:800;color:#0f172a;margin-top:4px;">${courses.length}</div>
          </div>
          <div class="overview-box" style="padding:16px;border-top:4px solid #16a34a;">
            <div style="font-size:12px;color:#64748b;font-weight:700;">Overall Attendance</div>
            <div style="font-size:28px;font-weight:800;color:${overallPct >= 75 ? "#16a34a" : "#d97706"};margin-top:4px;">${overallPct}%</div>
          </div>
          <div class="overview-box" style="padding:16px;border-top:4px solid var(--muc-cyan);">
            <div style="font-size:12px;color:#64748b;font-weight:700;">Active Online Quizzes</div>
            <div style="font-size:28px;font-weight:800;color:var(--muc-blue);margin-top:4px;">${openQuizzesAll}</div>
          </div>
          <div class="overview-box" style="padding:16px;border-top:4px solid #475569;">
            <div style="font-size:12px;color:#64748b;font-weight:700;">Locked Student ID</div>
            <div style="font-size:22px;font-weight:800;font-family:monospace;color:#0f172a;margin-top:6px;">🔒 ${esc(student.id)}</div>
          </div>
        </div>` : ""}

      ${liveCourses.map((lc) => `
        <div class="overview-box pulse-live" style="margin-bottom:18px;border:2px solid #16a34a;background:#f0fdf4;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <div style="font-weight:800;color:#14532d;font-size:15px;">🟢 Live Session Open — ${esc(lc.courseName)} (${esc(lc.courseCode)})</div>
            <div style="font-size:12.5px;color:#166534;">${lc.attendance.activeSession.status === "present" ? "You have already checked in for this session." : "Enter the 10-second rotating PIN & Visual Pulse to record your attendance."}</div>
          </div>
          ${lc.attendance.activeSession.status !== "present"
            ? `<button type="button" class="btn btn-success live-checkin-btn" data-sid="${esc(lc.attendance.activeSession.sessionId)}">⚡ Check In Now</button>`
            : `<span class="badge" style="background:#16a34a;color:#fff;padding:6px 12px;">✔ Present</span>`}
        </div>`).join("")}

      <div class="overview-box">
        <div class="overview-head">Course overview</div>
        <div class="overview-body">
          <div class="toolbar-row">
            <select id="ov-filter" class="ctrl-select">
              <option value="all" ${filterMode === "all" ? "selected" : ""}>All</option>
              <option value="live" ${filterMode === "live" ? "selected" : ""}>Live Attendance</option>
              <option value="quizzes" ${filterMode === "quizzes" ? "selected" : ""}>Active Quizzes</option>
            </select>
            <input id="ov-search" type="text" class="ctrl-input" value="${esc(searchText)}" placeholder="Search" style="min-width:190px;" />
            <select id="ov-sort" class="ctrl-select">
              <option value="name" ${sortMode === "name" ? "selected" : ""}>Sort by course name</option>
              <option value="attendance" ${sortMode === "attendance" ? "selected" : ""}>Sort by attendance %</option>
            </select>
            <select id="ov-view" class="ctrl-select">
              <option value="card" ${cardMode === "card" ? "selected" : ""}>Card</option>
              <option value="list" ${cardMode === "list" ? "selected" : ""}>List</option>
            </select>
          </div>

          ${list.length === 0 ? `
            <div style="text-align:center;padding:40px 16px;color:#64748b;font-weight:600;">No courses match your current filter.</div>` : `
            <div class="${cardMode === "card" ? "courses-grid" : "courses-list"}">
              ${list.map((c) => {
                const openQz = c.quizzes.filter((qz) => qz.status === "active").length;
                const pct = c.attendance.percentage;
                const pctColor = pct >= 75 ? "#16a34a" : pct >= 60 ? "#d97706" : "#dc2626";
                if (cardMode === "list") {
                  return `
                    <div class="m-course-card open-course-trigger" data-cid="${esc(c.id)}" style="flex-direction:row;align-items:center;padding:12px 16px;gap:16px;">
                      <div style="width:68px;height:52px;border-radius:6px;overflow:hidden;flex-shrink:0;">${coursePatternSvg(c.id + c.courseCode)}</div>
                      <div style="flex:1;min-width:0;">
                        <div class="m-course-link">${esc(c.courseName)}_${esc(c.courseCode)}</div>
                        <div class="m-course-meta">${esc(c.academicYear || "CSAI")} • ${esc(c.doctorName)}</div>
                      </div>
                      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                        <span class="badge" style="background:#f1f5f9;color:${pctColor};">${pct}% Attendance</span>
                        ${openQz > 0 ? `<span class="badge" style="background:#fef3c7;color:#b45309;">${openQz} Quiz Open</span>` : ""}
                      </div>
                    </div>`;
                }
                return `
                  <div class="m-course-card open-course-trigger" data-cid="${esc(c.id)}">
                    <div class="m-course-banner">
                      ${coursePatternSvg(c.id + c.courseCode)}
                      <div style="position:absolute;top:10px;right:10px;display:flex;gap:5px;">
                        ${c.attendance.activeSession ? `<span class="badge" style="background:#16a34a;color:#fff;">🟢 Live</span>` : ""}
                        ${openQz > 0 ? `<span class="badge" style="background:#f59e0b;color:#fff;">📝 ${openQz} Quiz</span>` : ""}
                      </div>
                    </div>
                    <div class="m-course-content">
                      <div>
                        <div class="m-course-link">${esc(c.courseName)}_${esc(c.courseCode)}</div>
                        <div class="m-course-meta" style="margin-top:4px;">${esc(c.academicYear || "General Program")} • ${esc(c.doctorName)}</div>
                      </div>
                      <div class="m-course-footer">
                        <span>Attendance: <b style="color:${pctColor};">${pct}%</b> (${c.attendance.attendedCount}/${c.attendance.totalSessions})</span>
                        <span>${c.materials.length} files • ${c.quizzes.length} quizzes</span>
                      </div>
                    </div>
                  </div>`;
              }).join("")}
            </div>`}
        </div>
      </div>
    </div>
  `;

  document.getElementById("ov-filter").onchange = (e) => { filterMode = e.target.value; renderMyCourses(); };
  document.getElementById("ov-search").oninput = (e) => { searchText = e.target.value; renderMyCourses(); };
  document.getElementById("ov-sort").onchange = (e) => { sortMode = e.target.value; renderMyCourses(); };
  document.getElementById("ov-view").onchange = (e) => { cardMode = e.target.value; renderMyCourses(); };

  shell.querySelectorAll(".open-course-trigger").forEach((el) => {
    el.onclick = () => {
      selectedCourseId = el.dataset.cid;
      currentView = "course";
      activeCourseTab = "course";
      renderCoursePage();
    };
  });
  shell.querySelectorAll(".live-checkin-btn").forEach((b) => {
    b.onclick = (e) => { e.stopPropagation(); openAttendanceCheckIn(b.dataset.sid); };
  });
}

// =========================================================
// SINGLE COURSE PAGE (Moodle Left Index + Accordion Sections)
// =========================================================
function categorizeMaterials(materials) {
  const buckets = {
    general: [],
    lectures: [],
    sheets: [],
    assignments: [],
    resources: []
  };
  for (const m of materials || []) {
    const t = String(m.fileType || "pdf").toLowerCase();
    if (t === "announcement" || t === "general") buckets.general.push(m);
    else if (t === "sheet") buckets.sheets.push(m);
    else if (t === "assignment") buckets.assignments.push(m);
    else if (t === "link" || t === "resource") buckets.resources.push(m);
    else buckets.lectures.push(m);
  }
  return buckets;
}

function fileBadgeStyle(fileType) {
  const t = String(fileType || "pdf").toLowerCase();
  if (t === "slides" || t === "pptx") return { label: "PPTX", bg: "#fff7ed", color: "#c2410c", border: "#fed7aa" };
  if (t === "video") return { label: "VIDEO", bg: "#f5f3ff", color: "#6d28d9", border: "#ddd6fe" };
  if (t === "assignment") return { label: "TASK", bg: "#fdf2f8", color: "#be185d", border: "#fbcfe8" };
  if (t === "link" || t === "resource") return { label: "LINK", bg: "#ecfeff", color: "#0e7490", border: "#a5f3fc" };
  if (t === "announcement") return { label: "INFO", bg: "#eef2ff", color: "#4338ca", border: "#c7d2fe" };
  return { label: "PDF", bg: "#e0f2fe", color: "#0369a1", border: "#bae6fd" };
}

function renderCoursePage() {
  renderNavbar();
  const shell = document.getElementById("app-shell");
  const course = (hubData.courses || []).find((c) => c.id === selectedCourseId);
  if (!course) { currentView = "courses"; selectedCourseId = ""; return renderMyCourses(); }

  const att = course.attendance;
  const pctColor = att.percentage >= 75 ? "#16a34a" : att.percentage >= 60 ? "#d97706" : "#dc2626";
  const buckets = categorizeMaterials(course.materials);

  const sectionsMeta = [
    { key: "general", title: "General", items: buckets.general },
    { key: "lectures", title: "Lectures", items: buckets.lectures },
    { key: "sheets", title: "Sheets", items: buckets.sheets },
    { key: "assignments", title: "Assignments", items: buckets.assignments },
    { key: "quizzes", title: "Online Quizzes", items: course.quizzes || [] },
    { key: "resources", title: "Resources & Links", items: buckets.resources }
  ];

  // Left Collapsible Course Index Sidebar
  const drawerHtml = `
    <aside id="course-drawer" class="course-drawer ${drawerOpen ? "" : "collapsed"}">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px 10px;border-bottom:1px solid #f1f5f9;margin-bottom:8px;">
        <span style="font-size:12px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">Course Index</span>
        <button id="drawer-close-btn" type="button" style="background:var(--muc-cyan);color:#fff;border:none;width:26px;height:26px;border-radius:6px;cursor:pointer;font-weight:800;">✕</button>
      </div>
      ${sectionsMeta.map((sec) => `
        <div style="margin-bottom:6px;">
          <div class="drawer-sec-title ${sec.key === "general" && activeCourseTab === "course" ? "active" : ""}" data-jump="${sec.key}">
            <span>▾</span><span>${esc(sec.title)}</span>
          </div>
          ${sec.key === "general" ? `<a class="drawer-item" data-tabjump="attendance">Attendance Check-In (${att.percentage}%)</a>` : ""}
          ${sec.key === "quizzes"
            ? sec.items.map((q) => `<a class="drawer-item" data-tabjump="quizzes">${esc(q.title)}</a>`).join("")
            : sec.items.map((m) => `<a class="drawer-item" href="${esc(m.fileUrl)}" target="_blank" rel="noopener">${esc(m.title)}</a>`).join("")}
        </div>`).join("")}
    </aside>
    ${!drawerOpen ? `<button id="drawer-open-btn" type="button" class="drawer-toggle-btn" title="Open Course Index">☰</button>` : ""}
  `;

  // Tab Body Content
  let tabBody = "";

  if (activeCourseTab === "course") {
    const allCollapsed = sectionsMeta.every((s) => collapsedSections.has(s.key));
    const renderMatRow = (m) => {
      const st = fileBadgeStyle(m.fileType);
      return `
        <div class="m-activity-row">
          <div class="m-act-left">
            <span class="m-act-icon" style="background:${st.bg};color:${st.color};border:1px solid ${st.border};">${st.label}</span>
            <div>
              <div>
                <a class="m-act-link" href="${esc(m.fileUrl)}" target="_blank" rel="noopener">${esc(m.title)}</a>
                <span class="m-act-type">${st.label}</span>
              </div>
              ${m.description ? `<div style="font-size:12px;color:#64748b;margin-top:2px;">${esc(m.description)}</div>` : ""}
            </div>
          </div>
          <a href="${esc(m.fileUrl)}" target="_blank" rel="noopener" class="btn btn-soft" style="text-decoration:none;padding:6px 12px;font-size:12px;">Open ↗</a>
        </div>`;
    };

    tabBody = `
      <div style="display:flex;justify-content:flex-end;margin-bottom:10px;">
        <button id="toggle-all-sec" type="button" style="background:none;border:none;color:var(--muc-blue);font-weight:700;font-size:13px;cursor:pointer;">
          ${allCollapsed ? "Expand all" : "Collapse all"}
        </button>
      </div>

      <!-- General Section -->
      <div id="sec-general" class="m-section ${collapsedSections.has("general") ? "collapsed" : ""}">
        <div class="m-section-head" data-seckey="general">
          <div class="m-sec-left"><span class="m-chev">▾</span><span class="m-sec-name">General</span></div>
        </div>
        <div class="m-section-list">
          <div class="m-activity-row" style="background:${att.activeSession ? "#f0fdf4" : "#fff"};">
            <div class="m-act-left">
              <span class="m-act-icon" style="background:#dcfce7;color:#15803d;border:1px solid #86efac;">ATT</span>
              <div>
                <div style="font-weight:700;color:#0f172a;font-size:14px;">
                  ${att.activeSession ? "🟢 Live Attendance Session Open Now" : "Attendance Check-In & History"}
                </div>
                <div style="font-size:12px;color:#64748b;">
                  Your attendance: <b style="color:${pctColor};">${att.percentage}%</b> (${att.attendedCount} / ${att.totalSessions} sessions)
                </div>
              </div>
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn btn-success course-checkin-trigger ${att.activeSession ? "pulse-live" : ""}" style="padding:7px 14px;font-size:12.5px;">⚡ Check In (PIN)</button>
              <button type="button" class="btn btn-soft goto-att-tab" style="padding:7px 12px;font-size:12.5px;">History</button>
            </div>
          </div>
          ${buckets.general.map(renderMatRow).join("")}
        </div>
      </div>

      <!-- Lectures -->
      <div id="sec-lectures" class="m-section ${collapsedSections.has("lectures") ? "collapsed" : ""}">
        <div class="m-section-head" data-seckey="lectures">
          <div class="m-sec-left"><span class="m-chev">▾</span><span class="m-sec-name">Lectures</span></div>
          <span class="badge" style="background:#f1f5f9;color:#475569;">${buckets.lectures.length} items</span>
        </div>
        <div class="m-section-list">
          ${buckets.lectures.length === 0
            ? `<div style="padding:18px 20px;font-size:13px;color:#94a3b8;">No lectures uploaded yet.</div>`
            : buckets.lectures.map(renderMatRow).join("")}
        </div>
      </div>

      <!-- Sheets -->
      <div id="sec-sheets" class="m-section ${collapsedSections.has("sheets") ? "collapsed" : ""}">
        <div class="m-section-head" data-seckey="sheets">
          <div class="m-sec-left"><span class="m-chev">▾</span><span class="m-sec-name">Sheets</span></div>
          <span class="badge" style="background:#f1f5f9;color:#475569;">${buckets.sheets.length} items</span>
        </div>
        <div class="m-section-list">
          ${buckets.sheets.length === 0
            ? `<div style="padding:18px 20px;font-size:13px;color:#94a3b8;">No sheets uploaded yet.</div>`
            : buckets.sheets.map(renderMatRow).join("")}
        </div>
      </div>

      <!-- Assignments -->
      <div id="sec-assignments" class="m-section ${collapsedSections.has("assignments") ? "collapsed" : ""}">
        <div class="m-section-head" data-seckey="assignments">
          <div class="m-sec-left"><span class="m-chev">▾</span><span class="m-sec-name">Assignments</span></div>
          <span class="badge" style="background:#f1f5f9;color:#475569;">${buckets.assignments.length} items</span>
        </div>
        <div class="m-section-list">
          ${buckets.assignments.length === 0
            ? `<div style="padding:18px 20px;font-size:13px;color:#94a3b8;">No assignments posted yet.</div>`
            : buckets.assignments.map(renderMatRow).join("")}
        </div>
      </div>

      <!-- Online Quizzes inside Course Stream -->
      <div id="sec-quizzes" class="m-section ${collapsedSections.has("quizzes") ? "collapsed" : ""}">
        <div class="m-section-head" data-seckey="quizzes">
          <div class="m-sec-left"><span class="m-chev">▾</span><span class="m-sec-name">Online Quizzes</span></div>
          <span class="badge" style="background:#fef3c7;color:#b45309;">${course.quizzes.length} quizzes</span>
        </div>
        <div class="m-section-list">
          ${course.quizzes.length === 0
            ? `<div style="padding:18px 20px;font-size:13px;color:#94a3b8;">No online quizzes published yet.</div>`
            : course.quizzes.map((q) => `
              <div class="m-activity-row">
                <div class="m-act-left">
                  <span class="m-act-icon" style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;">QUIZ</span>
                  <div>
                    <div style="font-weight:700;color:#0f172a;font-size:14px;">${esc(q.title)}</div>
                    <div style="font-size:12px;color:#64748b;">
                      ${q.questionsCount} questions • ${q.totalMarks} marks • ${q.durationMinutes} min
                      ${q.endsAt ? ` • Due: ${fmtDate(q.endsAt)}` : ""}
                    </div>
                  </div>
                </div>
                <div>
                  ${q.status === "submitted" && q.submission
                    ? (q.submission.showScore
                        ? `<span class="badge" style="background:#dcfce7;color:#166534;padding:6px 12px;font-size:12px;">Score: ${q.submission.score} / ${q.submission.totalMarks}</span>`
                        : `<span class="badge" style="background:#e0f2fe;color:#0369a1;padding:6px 12px;font-size:12px;">Submitted ✓</span>`)
                    : q.status === "active"
                      ? `<button type="button" class="btn btn-primary start-quiz-btn" data-qid="${esc(q.id)}" style="padding:7px 14px;font-size:12.5px;">Attempt Quiz</button>`
                      : q.status === "upcoming"
                        ? `<span class="badge" style="background:#fef3c7;color:#92400e;">Opens: ${fmtDate(q.startsAt)}</span>`
                        : `<span class="badge" style="background:#f1f5f9;color:#64748b;">Closed</span>`}
                </div>
              </div>`).join("")}
        </div>
      </div>

      ${buckets.resources.length > 0 ? `
        <div id="sec-resources" class="m-section ${collapsedSections.has("resources") ? "collapsed" : ""}">
          <div class="m-section-head" data-seckey="resources">
            <div class="m-sec-left"><span class="m-chev">▾</span><span class="m-sec-name">Resources & Links</span></div>
          </div>
          <div class="m-section-list">${buckets.resources.map(renderMatRow).join("")}</div>
        </div>` : ""}
    `;
  } else if (activeCourseTab === "attendance") {
    tabBody = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:16px;">
        <div class="overview-box" style="padding:14px;text-align:center;border-top:4px solid ${pctColor};">
          <div style="font-size:12px;color:#64748b;font-weight:700;">Attendance Rate</div>
          <div style="font-size:28px;font-weight:800;color:${pctColor};">${att.percentage}%</div>
        </div>
        <div class="overview-box" style="padding:14px;text-align:center;border-top:4px solid #16a34a;">
          <div style="font-size:12px;color:#64748b;font-weight:700;">Present</div>
          <div style="font-size:28px;font-weight:800;color:#16a34a;">${att.attendedCount}</div>
        </div>
        <div class="overview-box" style="padding:14px;text-align:center;border-top:4px solid #dc2626;">
          <div style="font-size:12px;color:#64748b;font-weight:700;">Absent</div>
          <div style="font-size:28px;font-weight:800;color:#dc2626;">${att.absentCount}</div>
        </div>
        <div class="overview-box" style="padding:14px;text-align:center;border-top:4px solid var(--muc-blue);">
          <div style="font-size:12px;color:#64748b;font-weight:700;">Total Sessions</div>
          <div style="font-size:28px;font-weight:800;color:var(--muc-blue);">${att.totalSessions}</div>
        </div>
      </div>

      ${att.totalSessions > 0 && att.percentage < 75 ? `
        <div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:12px 16px;border-radius:8px;font-size:13px;font-weight:700;margin-bottom:16px;">
          ⚠️ Warning: Your attendance (${att.percentage}%) is currently below the 75% requirement.
        </div>` : ""}

      <div class="overview-box" style="padding:16px 18px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <div style="font-weight:800;font-size:15px;">Record Attendance for ${esc(course.courseCode)}</div>
          <div style="font-size:12.5px;color:#64748b;">Requires 6-digit rotating PIN (10s) + Visual Pulse + Campus Geofence.</div>
        </div>
        <button type="button" class="btn btn-success course-checkin-trigger ${att.activeSession ? "pulse-live" : ""}">⚡ Check In Now</button>
      </div>

      <div class="overview-box">
        <div class="overview-head">Previous Attendance Sessions</div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:13.5px;text-align:left;">
            <thead>
              <tr style="background:#f8fafc;border-bottom:1px solid var(--border);color:#475569;">
                <th style="padding:11px 16px;">Session</th>
                <th style="padding:11px 16px;">Date</th>
                <th style="padding:11px 16px;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${att.history.length === 0
                ? `<tr><td colspan="3" style="padding:26px;text-align:center;color:#94a3b8;">No attendance sessions recorded yet for this course.</td></tr>`
                : att.history.map((h) => `
                  <tr style="border-bottom:1px solid #f1f5f9;">
                    <td style="padding:11px 16px;font-weight:700;">${h.type === "section" ? "Lab / Section" : "Lecture"} #${esc(h.number)} ${h.isOpen ? `<span class="badge" style="background:#dcfce7;color:#166534;">Live</span>` : ""}</td>
                    <td style="padding:11px 16px;color:#475569;">${esc(h.date)}</td>
                    <td style="padding:11px 16px;">
                      <span class="badge" style="background:${h.status === "present" ? "#dcfce7" : "#fee2e2"};color:${h.status === "present" ? "#166534" : "#b91c1c"};">
                        ${h.status === "present" ? "✔ Present" : "✕ Absent"}
                      </span>
                    </td>
                  </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  } else if (activeCourseTab === "quizzes") {
    tabBody = `
      <div class="overview-box">
        <div class="overview-head">Online Quizzes — ${esc(course.courseName)}</div>
        <div class="overview-body" style="display:grid;gap:14px;">
          ${course.quizzes.length === 0 ? `<div style="text-align:center;padding:30px;color:#94a3b8;">No online quizzes available yet.</div>` :
            course.quizzes.map((q) => {
              const r = q.rules || {};
              const tags = [];
              if (r.oneQuestionMode) tags.push("One question per screen");
              if (r.preventBacktrack) tags.push("No backtracking");
              if (r.secondsPerQuestion > 0) tags.push(`${r.secondsPerQuestion}s / question`);
              if (r.requireFullscreen) tags.push("Fullscreen required");
              if (r.maxTabSwitches > 0) tags.push(`Max tab switches: ${r.maxTabSwitches}`);
              if (r.preventCopy) tags.push("Anti-copy + Watermark");
              if (r.requiresCode) tags.push("Access Code");
              if (r.requireGeofence) tags.push("On-Campus GPS");
              if (r.requireAttendance) tags.push("Attendance Required");

              return `
                <div style="border:1px solid var(--border);border-radius:10px;padding:16px;background:#f8fafc;display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px;">
                  <div>
                    <div style="font-size:16px;font-weight:800;color:#0f172a;">${esc(q.title)}</div>
                    <div style="font-size:12.5px;color:#475569;margin-top:4px;">
                      Questions: <b>${q.questionsCount}</b> • Total Marks: <b>${q.totalMarks}</b> • Time Limit: <b>${q.durationMinutes} min</b>
                      ${q.endsAt ? ` • Closes: <b>${fmtDate(q.endsAt)}</b>` : ""}
                    </div>
                    ${tags.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">${tags.map((t) => `<span class="badge" style="background:#fff;border:1px solid #cbd5e1;color:#334155;">🛡️ ${t}</span>`).join("")}</div>` : ""}
                  </div>
                  <div>
                    ${q.status === "submitted" && q.submission
                      ? (q.submission.showScore
                          ? `<div style="background:#dcfce7;color:#166534;padding:8px 14px;border-radius:8px;font-weight:800;">Grade: ${q.submission.score} / ${q.submission.totalMarks}</div>`
                          : `<div style="background:#e0f2fe;color:#0369a1;padding:8px 14px;border-radius:8px;font-weight:700;font-size:12.5px;">Submitted — Grade Pending</div>`)
                      : q.status === "active"
                        ? `<button type="button" class="btn btn-primary start-quiz-btn" data-qid="${esc(q.id)}">Start Quiz Attempt</button>`
                        : q.status === "upcoming"
                          ? `<span class="badge" style="background:#fef3c7;color:#92400e;padding:7px 12px;">Opens: ${fmtDate(q.startsAt)}</span>`
                          : `<span class="badge" style="background:#e2e8f0;color:#475569;padding:7px 12px;">Closed</span>`}
                  </div>
                </div>`;
            }).join("")}
        </div>
      </div>`;
  } else {
    // Grades Tab (User Report Table)
    const manualItems = (course.grades && course.grades.items) || [];
    const quizGrades = course.quizzes.filter((q) => q.submission);
    const allRows = [
      ...manualItems.map((g) => ({ item: g.label, category: "Gradebook", grade: String(g.value), status: "Published" })),
      ...quizGrades.map((q) => ({
        item: q.title,
        category: "Online Quiz",
        grade: q.submission.showScore ? `${q.submission.score} / ${q.submission.totalMarks}` : "Pending release",
        status: q.submission.showScore ? "Graded" : "Submitted"
      }))
    ];
    tabBody = `
      <div class="overview-box">
        <div class="overview-head">User Grade Report — ${esc(course.courseName)}</div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:13.5px;text-align:left;">
            <thead>
              <tr style="background:#f8fafc;border-bottom:1px solid var(--border);color:#475569;">
                <th style="padding:11px 16px;">Grade Item</th>
                <th style="padding:11px 16px;">Category</th>
                <th style="padding:11px 16px;">Grade</th>
                <th style="padding:11px 16px;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${allRows.length === 0
                ? `<tr><td colspan="4" style="padding:28px;text-align:center;color:#94a3b8;">No grades published for this course yet.</td></tr>`
                : allRows.map((r) => `
                  <tr style="border-bottom:1px solid #f1f5f9;">
                    <td style="padding:11px 16px;font-weight:700;color:#0f172a;">${esc(r.item)}</td>
                    <td style="padding:11px 16px;color:#64748b;">${esc(r.category)}</td>
                    <td style="padding:11px 16px;font-weight:800;color:var(--muc-blue);">${esc(r.grade)}</td>
                    <td style="padding:11px 16px;"><span class="badge" style="background:#dcfce7;color:#166534;">${esc(r.status)}</span></td>
                  </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  shell.innerHTML = `
    ${drawerHtml}
    <main class="course-main-pane">
      <div style="margin-bottom:8px;font-size:12.5px;color:#64748b;">
        <a id="bc-mycourses" href="javascript:void(0)" style="color:var(--muc-blue);text-decoration:none;font-weight:600;">My courses</a>
        <span style="margin:0 6px;">/</span>
        <span>${esc(course.courseCode)}</span>
      </div>
      <h1 class="page-title-serif" style="font-size:26px;">${esc(course.courseName)}_${esc(course.courseCode)}</h1>

      <div class="m-tabs">
        <button type="button" class="m-tab ${activeCourseTab === "course" ? "active" : ""}" data-tab="course">Course</button>
        <button type="button" class="m-tab ${activeCourseTab === "attendance" ? "active" : ""}" data-tab="attendance">Attendance</button>
        <button type="button" class="m-tab ${activeCourseTab === "quizzes" ? "active" : ""}" data-tab="quizzes">Quizzes (${course.quizzes.length})</button>
        <button type="button" class="m-tab ${activeCourseTab === "grades" ? "active" : ""}" data-tab="grades">Grades</button>
      </div>

      ${tabBody}
    </main>
  `;

  document.getElementById("bc-mycourses").onclick = () => { currentView = "courses"; selectedCourseId = ""; renderMyCourses(); };
  const closeBtn = document.getElementById("drawer-close-btn");
  if (closeBtn) closeBtn.onclick = () => { drawerOpen = false; renderCoursePage(); };
  const openBtn = document.getElementById("drawer-open-btn");
  if (openBtn) openBtn.onclick = () => { drawerOpen = true; renderCoursePage(); };

  shell.querySelectorAll(".m-tab").forEach((b) => {
    b.onclick = () => { activeCourseTab = b.dataset.tab; renderCoursePage(); };
  });
  shell.querySelectorAll(".goto-att-tab").forEach((b) => {
    b.onclick = () => { activeCourseTab = "attendance"; renderCoursePage(); };
  });
  shell.querySelectorAll(".m-section-head").forEach((h) => {
    h.onclick = () => {
      const k = h.dataset.seckey;
      if (collapsedSections.has(k)) collapsedSections.delete(k);
      else collapsedSections.add(k);
      renderCoursePage();
    };
  });
  const toggleAll = document.getElementById("toggle-all-sec");
  if (toggleAll) {
    toggleAll.onclick = () => {
      const keys = ["general", "lectures", "sheets", "assignments", "quizzes", "resources"];
      const allCol = keys.every((k) => collapsedSections.has(k));
      collapsedSections = allCol ? new Set() : new Set(keys);
      renderCoursePage();
    };
  }
  shell.querySelectorAll(".drawer-sec-title").forEach((el) => {
    el.onclick = () => {
      const key = el.dataset.jump;
      activeCourseTab = "course";
      collapsedSections.delete(key);
      if (window.innerWidth <= 820) drawerOpen = false;
      renderCoursePage();
      setTimeout(() => {
        const target = document.getElementById("sec-" + key);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    };
  });
  shell.querySelectorAll(".drawer-item[data-tabjump]").forEach((el) => {
    el.onclick = () => {
      activeCourseTab = el.dataset.tabjump;
      if (window.innerWidth <= 820) drawerOpen = false;
      renderCoursePage();
    };
  });
  shell.querySelectorAll(".course-checkin-trigger").forEach((b) => {
    b.onclick = () => openAttendanceCheckIn(att.activeSession ? att.activeSession.sessionId : "");
  });
  shell.querySelectorAll(".start-quiz-btn").forEach((b) => {
    b.onclick = () => {
      const qMeta = course.quizzes.find((x) => x.id === b.dataset.qid);
      if (qMeta) openQuizPreStart(qMeta);
    };
  });
}

// =========================================================
// PROCTORED ONLINE QUIZ ENGINE (100% English)
// =========================================================
function openQuizPreStart(qMeta) {
  const r = qMeta.rules || {};
  let modal = document.getElementById("csai-quiz-prestart");
  if (modal) modal.remove();

  const rulesList = [
    `⏱️ Time Limit: ${qMeta.durationMinutes} minutes (server-enforced timer — refreshing will not reset it).`,
    r.oneQuestionMode ? "1️⃣ Only one question is displayed at a time." : "📋 Questions are displayed sequentially.",
    r.preventBacktrack ? "⛔ Backtracking is disabled — once you move to the next question, you cannot return." : "",
    r.secondsPerQuestion > 0 ? `⚡ Per-question timer: ${r.secondsPerQuestion} seconds per question.` : "",
    r.requireFullscreen ? "🖥️ Fullscreen mode is required — exiting fullscreen counts as a violation." : "",
    r.maxTabSwitches > 0 ? `👁️ Switching tabs or apps is monitored (Max violations: ${r.maxTabSwitches}, then automatic submission).` : "",
    r.preventCopy ? "🚫 Copy/paste & DevTools are blocked, with your Student ID watermarked across the screen." : "",
    r.deviceLock ? "📱 Attempt is locked to this device only." : "",
    r.requireGeofence ? "📍 Instructor requires on-campus GPS verification." : "",
    r.requireAttendance ? "✅ Instructor requires today's attendance record first." : ""
  ].filter(Boolean);

  modal = document.createElement("div");
  modal.id = "csai-quiz-prestart";
  modal.style.cssText = "position:fixed;inset:0;z-index:99997;background:rgba(15,23,42,0.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;direction:ltr;";
  modal.innerHTML = `
    <div style="width:100%;max-width:500px;background:#fff;border-radius:14px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,0.45);">
      <h3 style="margin:0 0 8px;color:#0f172a;font-size:18px;">🛡️ Quiz Instructions: ${esc(qMeta.title)}</h3>
      <ul style="margin:10px 0 14px;padding-left:20px;font-size:13px;color:#334155;line-height:1.75;">
        ${rulesList.map((x) => `<li>${esc(x)}</li>`).join("")}
      </ul>
      ${r.requiresCode ? `
        <div style="margin-bottom:12px;">
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">🔑 Access Code</label>
          <input id="qz-access-code-inp" type="text" placeholder="Enter instructor access code" style="width:100%;padding:10px;border:2px solid #cbd5e1;border-radius:8px;font-size:15px;font-weight:700;text-align:center;" />
        </div>` : ""}
      <div id="qz-pre-err" style="display:none;background:#fee2e2;color:#b91c1c;padding:9px;border-radius:8px;font-size:12.5px;font-weight:700;margin-bottom:10px;"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button id="qz-pre-cancel" type="button" class="btn btn-soft">Cancel</button>
        <button id="qz-pre-go" type="button" class="btn btn-primary">I Agree — Start Quiz</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  document.getElementById("qz-pre-cancel").onclick = () => modal.remove();
  const goBtn = document.getElementById("qz-pre-go");
  const errBox = document.getElementById("qz-pre-err");

  goBtn.onclick = async () => {
    const codeInp = document.getElementById("qz-access-code-inp");
    const accessCode = codeInp ? codeInp.value.trim() : "";
    if (r.requiresCode && !accessCode) {
      errBox.style.display = "block"; errBox.textContent = "❌ Please enter the quiz access code."; return;
    }
    goBtn.disabled = true; goBtn.textContent = "Preparing quiz..."; errBox.style.display = "none";

    let lat, lng;
    if (r.requireGeofence) {
      const g = await getGeoOnce();
      if (g.ok) { lat = g.lat; lng = g.lng; }
    }
    if (r.requireFullscreen && document.documentElement.requestFullscreen) {
      try { await document.documentElement.requestFullscreen(); } catch {}
    }

    try {
      const res = await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(qMeta.id)}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: hubData.student.id, deviceId: getDeviceId(), accessCode, lat, lng })
      });
      const data = await res.json();
      if (!res.ok) {
        if (document.fullscreenElement) try { await document.exitFullscreen(); } catch {}
        errBox.style.display = "block"; errBox.textContent = "❌ " + (data.error || "Unable to start quiz");
        goBtn.disabled = false; goBtn.textContent = "I Agree — Start Quiz"; return;
      }
      modal.remove();
      launchProctoredQuiz(data);
    } catch (e) {
      errBox.style.display = "block"; errBox.textContent = "❌ Connection error: " + e.message;
      goBtn.disabled = false; goBtn.textContent = "I Agree — Start Quiz";
    }
  };
}

function launchProctoredQuiz(startData) {
  const { quiz, remainingSeconds } = startData;
  const st = quiz.settings || {};
  const answers = {};
  let currentIdx = 0;
  let globalSecLeft = Math.max(1, Number(remainingSeconds) || quiz.durationMinutes * 60);
  let qSecLeft = Number(st.secondsPerQuestion) || 0;
  let tabSwitches = 0;
  const violations = [];
  let lastViolationMs = 0;
  let submitting = false;

  const overlay = document.createElement("div");
  overlay.id = "csai-quiz-runner";
  overlay.className = "quiz-overlay" + (st.preventCopy ? " quiz-nocopy" : "");
  document.body.appendChild(overlay);

  const cleanupListeners = [];
  const addSafe = (target, ev, fn) => {
    target.addEventListener(ev, fn);
    cleanupListeners.push(() => target.removeEventListener(ev, fn));
  };
  let timerHandle = null;

  const teardown = () => {
    if (timerHandle) clearInterval(timerHandle);
    cleanupListeners.forEach((fn) => fn());
    if (document.fullscreenElement) try { document.exitFullscreen(); } catch {}
  };

  const showToast = (msg) => {
    const t = document.getElementById("qz-warn-banner");
    if (!t) return;
    t.style.display = "block"; t.textContent = msg;
    setTimeout(() => { if (t) t.style.display = "none"; }, 4000);
  };

  const submitNow = async (autoSubmitted = false, autoReason = "") => {
    if (submitting) return;
    submitting = true;
    teardown();

    overlay.innerHTML = `
      <div style="margin:auto;text-align:center;padding:30px;">
        <div style="font-size:38px;margin-bottom:10px;">⏳</div>
        <h2 style="margin:0 0 6px;">Submitting & grading your attempt...</h2>
        ${autoReason ? `<div style="color:#fbbf24;font-weight:700;">(${esc(autoReason)})</div>` : ""}
      </div>`;

    try {
      const res = await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(quiz.id)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: hubData.student.id,
          studentName: hubData.student.name,
          deviceId: getDeviceId(),
          answers,
          tabSwitches,
          autoSubmitted,
          autoReason,
          violations
        })
      });
      const result = await res.json();
      overlay.innerHTML = `
        <div style="margin:auto;max-width:460px;width:92%;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:28px;text-align:center;">
          <div style="font-size:44px;margin-bottom:8px;">${result.ok ? "🎉" : "⚠️"}</div>
          <h2 style="margin:0 0 8px;color:#fff;">${result.ok ? "Quiz Submitted Successfully!" : "Submission Notice"}</h2>
          ${autoReason ? `<div style="background:#7f1d1d;color:#fecaca;padding:8px;border-radius:8px;font-size:12px;font-weight:700;margin-bottom:12px;">Auto-submitted: ${esc(autoReason)}</div>` : ""}
          ${result.ok && result.showScore ? `
            <div style="background:#0f172a;border:2px solid #38bdf8;border-radius:12px;padding:16px;margin:14px 0;">
              <div style="font-size:12px;color:#94a3b8;">Your Final Score</div>
              <div style="font-size:36px;font-weight:900;color:#4ade80;">${result.score} / ${result.totalMarks}</div>
              <div style="font-size:12px;color:#cbd5e1;">Correct answers: ${result.correctCount} of ${result.totalQuestions}</div>
            </div>` : `
            <div style="background:#0f172a;border-radius:10px;padding:14px;margin:14px 0;font-size:13px;color:#cbd5e1;">
              ${result.ok ? "Your answers have been recorded securely. Your grade will appear once released by your instructor." : esc(result.error || "Unable to submit")}
            </div>`}
          <button id="qz-finish-close" type="button" class="btn btn-cyan" style="width:100%;padding:12px;">Return to Course</button>
        </div>`;
      document.getElementById("qz-finish-close").onclick = async () => {
        overlay.remove();
        await fetchHub(hubData.student.id).catch(() => {});
        renderCoursePage();
      };
    } catch (e) {
      alert("Submission error: " + e.message);
      overlay.remove();
    }
  };

  const recordViolation = (reason) => {
    const now = Date.now();
    if (now - lastViolationMs < 1300 || submitting) return;
    lastViolationMs = now;
    tabSwitches++;
    violations.push({ at: now, reason });
    const maxT = Number(st.maxTabSwitches) || 0;
    if (maxT > 0) {
      showToast(`⚠️ Violation (${tabSwitches} / ${maxT}): ${reason}`);
      if (tabSwitches >= maxT) submitNow(true, `Exceeded max tab/focus violations (${maxT})`);
    } else {
      showToast(`⚠️ Warning (${tabSwitches}): ${reason}`);
    }
    const badge = document.getElementById("qz-viol-badge");
    if (badge) badge.textContent = `⚠️ Violations: ${tabSwitches}${maxT ? `/${maxT}` : ""}`;
  };

  addSafe(document, "visibilitychange", () => { if (document.hidden) recordViolation("Left exam tab"); });
  addSafe(window, "blur", () => recordViolation("Window lost focus / app switched"));
  if (st.requireFullscreen) {
    addSafe(document, "fullscreenchange", () => { if (!document.fullscreenElement && !submitting) recordViolation("Exited fullscreen mode"); });
  }
  if (st.preventCopy) {
    for (const ev of ["copy", "cut", "paste", "contextmenu"]) addSafe(overlay, ev, (e) => e.preventDefault());
    addSafe(document, "keydown", (e) => {
      if (
        e.key === "F12" || e.key === "PrintScreen" ||
        ((e.ctrlKey || e.metaKey) && ["c", "x", "v", "u", "s", "p"].includes(e.key.toLowerCase())) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c"].includes(e.key.toLowerCase()))
      ) {
        e.preventDefault();
        recordViolation("Blocked shortcut / DevTools attempt");
      }
    });
  }

  const watermarkHtml = st.showWatermark
    ? `<div class="quiz-watermark">${Array.from({ length: 18 }, () => `<span>${esc(hubData.student.id)} • ${esc(hubData.student.name)}</span>`).join("")}</div>`
    : "";

  const renderQuizUI = () => {
    const qs = quiz.questions || [];
    const oneMode = Boolean(st.oneQuestionMode || st.secondsPerQuestion > 0);
    const answeredCount = Object.keys(answers).length;
    const maxT = Number(st.maxTabSwitches) || 0;

    const renderQ = (q, idx) => `
      <div style="background:#1e293b;border:1px solid #334155;border-radius:14px;padding:20px;margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;color:#94a3b8;font-weight:700;">
          <span>Question ${idx + 1} of ${qs.length}</span>
          <span>${q.marks} mark${q.marks > 1 ? "s" : ""}</span>
        </div>
        <div style="font-size:17px;font-weight:700;color:#fff;margin-bottom:14px;line-height:1.55;">${esc(q.text)}</div>
        <div style="display:grid;gap:9px;">
          ${q.options.map((o) => {
            const picked = answers[q.id] !== undefined && Number(answers[q.id]) === Number(o.idx);
            return `
              <button type="button" class="qz-opt-btn" data-qid="${esc(q.id)}" data-oidx="${o.idx}"
                style="text-align:left;padding:12px 14px;border-radius:10px;border:2px solid ${picked ? "#38bdf8" : "#334155"};background:${picked ? "#0c4a6e" : "#0f172a"};color:#f8fafc;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:10px;">
                <span style="width:18px;height:18px;border-radius:50%;border:2px solid ${picked ? "#38bdf8" : "#64748b"};background:${picked ? "#38bdf8" : "transparent"};display:inline-block;flex-shrink:0;"></span>
                <span>${esc(o.text)}</span>
              </button>`;
          }).join("")}
        </div>
      </div>`;

    overlay.innerHTML = `
      ${watermarkHtml}
      <div style="position:relative;z-index:2;background:#020617;border-bottom:1px solid #1e293b;padding:12px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <div style="font-weight:800;font-size:15px;color:#38bdf8;">📝 ${esc(quiz.title)}</div>
          <div style="font-size:11.5px;color:#94a3b8;">Answered ${answeredCount} of ${qs.length} questions</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          ${st.secondsPerQuestion > 0 ? `<span id="qz-qtimer" style="background:#7c2d12;color:#fed7aa;padding:6px 12px;border-radius:8px;font-weight:800;font-family:monospace;">Q: ${qSecLeft}s</span>` : ""}
          <span id="qz-gtimer" style="background:${globalSecLeft <= 60 ? "#dc2626" : "#1e293b"};color:#fff;padding:6px 14px;border-radius:8px;font-weight:800;font-size:15px;font-family:monospace;">⏱️ ${fmtClock(globalSecLeft)}</span>
          <span id="qz-viol-badge" style="background:${tabSwitches > 0 ? "#7f1d1d" : "#1e293b"};color:${tabSwitches > 0 ? "#fecaca" : "#94a3b8"};padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;">⚠️ Violations: ${tabSwitches}${maxT ? `/${maxT}` : ""}</span>
        </div>
      </div>
      <div id="qz-warn-banner" style="display:none;position:relative;z-index:3;background:#dc2626;color:#fff;text-align:center;padding:8px;font-weight:700;font-size:13px;"></div>
      <div style="position:relative;z-index:2;flex:1;overflow-y:auto;padding:20px 14px;max-width:780px;width:100%;margin:0 auto;">
        ${oneMode ? renderQ(qs[currentIdx], currentIdx) : qs.map((q, i) => renderQ(q, i)).join("")}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;padding-bottom:30px;">
          ${oneMode && !st.preventBacktrack && currentIdx > 0 ? `<button id="qz-prev-btn" type="button" class="btn btn-soft">← Previous</button>` : `<span></span>`}
          ${oneMode && currentIdx < qs.length - 1
            ? `<button id="qz-next-btn" type="button" class="btn btn-cyan">Next Question →</button>`
            : `<button id="qz-submit-btn" type="button" class="btn btn-success" style="padding:11px 22px;font-size:14px;">✅ Submit Quiz</button>`}
        </div>
      </div>`;

    overlay.querySelectorAll(".qz-opt-btn").forEach((b) => {
      b.onclick = () => { answers[b.dataset.qid] = Number(b.dataset.oidx); renderQuizUI(); };
    });
    const prevBtn = document.getElementById("qz-prev-btn");
    if (prevBtn) prevBtn.onclick = () => { currentIdx--; renderQuizUI(); };
    const nextBtn = document.getElementById("qz-next-btn");
    if (nextBtn) nextBtn.onclick = () => { currentIdx++; if (st.secondsPerQuestion > 0) qSecLeft = Number(st.secondsPerQuestion); renderQuizUI(); };
    const subBtn = document.getElementById("qz-submit-btn");
    if (subBtn) subBtn.onclick = () => {
      if (confirm(`Submit your quiz now? (${Object.keys(answers).length} of ${qs.length} answered)`)) submitNow(false, "");
    };
  };

  renderQuizUI();

  timerHandle = setInterval(() => {
    if (submitting) return;
    globalSecLeft--;
    const gEl = document.getElementById("qz-gtimer");
    if (gEl) { gEl.textContent = `⏱️ ${fmtClock(globalSecLeft)}`; if (globalSecLeft <= 60) gEl.style.background = "#dc2626"; }
    if (globalSecLeft <= 0) { submitNow(true, "Time limit expired"); return; }
    if (st.secondsPerQuestion > 0) {
      qSecLeft--;
      const qEl = document.getElementById("qz-qtimer");
      if (qEl) qEl.textContent = `Q: ${Math.max(0, qSecLeft)}s`;
      if (qSecLeft <= 0) {
        if (currentIdx < (quiz.questions || []).length - 1) { currentIdx++; qSecLeft = Number(st.secondsPerQuestion); renderQuizUI(); }
        else submitNow(true, "Final question timer expired");
      }
    }
  }, 1000);
}

function renderApp() {
  if (!hubData) return renderLogin();
  if (currentView === "course" && selectedCourseId) renderCoursePage();
  else renderMyCourses();
}

window.addEventListener("csai:checkin-success", async () => {
  if (hubData && hubData.student) {
    await fetchHub(hubData.student.id).catch(() => {});
    renderApp();
  }
});

async function bootstrap() {
  const locked = getLockedSid();
  if (!locked) return renderLogin();
  try { await fetchHub(locked); renderApp(); }
  catch (e) { renderLogin(e.message); }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootstrap);
else bootstrap();
