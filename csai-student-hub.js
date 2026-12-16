import { CONFIG } from "./config.js";

const API = CONFIG.apiBaseUrl;
const MUC_LAT = 29.8437400;
const MUC_LNG = 31.3613829;
const MUC_RADIUS_M = 450;

// Clean any legacy dark-mode preference so the exact design palette renders immediately
localStorage.removeItem("muc_dark");

// =========================================================
// STATE
// =========================================================
let hubData = null;
let route = "home"; // home | courses | attend | schedule | profile | course | quizzes | grades | history | notifications
let prevRoute = "home";
let selectedCourseId = "";
let courseTab = "overview";
let courseSearch = "";
let courseFilter = "all"; // all | low | live | quiz
let selectedDay = new Date().getDay(); // 0..6, or -1 for all
let historyCourseId = "";
let quizFilter = "all"; // all | active | upcoming | done
let readNotifs = new Set(JSON.parse(localStorage.getItem("muc_read_notifs") || "[]"));

// Attendance Flow State (embedded cleanly inside the "الحضور" tab)
let attStep = 1; // 1=location, 2=code/qr, 3=shape, 4=receipt
let attMode = "code"; // code | qr
let attPin = "";
let attSessionId = "";
let attCourseId = "";
let attPulse = "";
let attMethod = "PIN_PULSE";
let attGeo = { loading: false, checked: false };
let attError = "";
let attReceipt = null;
let attTimer = null;
let qrInstance = null;

// =========================================================
// LUCIDE LINEAR ICONS (stroke-width 1.75, size 20 or 24, currentColor)
// =========================================================
const icon = (path, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

const IC = {
  home: (s = 24) => icon(`<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"/>`, s),
  book: (s = 24) => icon(`<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>`, s),
  scan: (s = 24) => icon(`<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/>`, s),
  calendar: (s = 24) => icon(`<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>`, s),
  user: (s = 24) => icon(`<circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/>`, s),
  bell: (s = 20) => icon(`<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>`, s),
  search: (s = 20) => icon(`<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>`, s),
  chevLeft: (s = 20) => icon(`<polyline points="15 18 9 12 15 6"/>`, s),
  chevRight: (s = 20) => icon(`<polyline points="9 18 15 12 9 6"/>`, s),
  file: (s = 20) => icon(`<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>`, s),
  download: (s = 20) => icon(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>`, s),
  check: (s = 20) => icon(`<polyline points="20 6 9 17 4 12"/>`, s),
  close: (s = 20) => icon(`<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>`, s),
  mapPin: (s = 20) => icon(`<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>`, s),
  camera: (s = 20) => icon(`<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>`, s),
  hash: (s = 20) => icon(`<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>`, s),
  clipboard: (s = 20) => icon(`<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>`, s),
  chart: (s = 20) => icon(`<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>`, s),
  shield: (s = 20) => icon(`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`, s),
  logout: (s = 20) => icon(`<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>`, s),
  refresh: (s = 20) => icon(`<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>`, s),
  clock: (s = 20) => icon(`<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`, s),
  alert: (s = 20) => icon(`<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>`, s),
  backspace: (s = 20) => icon(`<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/>`, s)
};

// =========================================================
// DATE & FORMATTING HELPERS (Arabic text + Latin digits strictly)
// =========================================================
const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

function formatArabicDate(dateObj = new Date()) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  return `${AR_DAYS[d.getDay()]} ${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
}

function formatShortDate(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
}

function formatTimeLatin(dateObj = new Date()) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  const period = h >= 12 ? "م" : "ص";
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${period}`;
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(msg, type = "ok") {
  const prev = document.getElementById("app-toast");
  if (prev) prev.remove();
  const el = document.createElement("div");
  el.id = "app-toast";
  el.className = `toast ${type}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// Normalize any course day format ("Sat", "Saturday", "السبت", "Mon", 1, etc.) to JS day (0..6)
function parseDayTokens(course) {
  const found = new Set();
  const map = {
    sun: 0, sunday: 0, "الأحد": 0, "الاحد": 0, "أحد": 0, "احد": 0,
    mon: 1, monday: 1, "الاثنين": 1, "الإثنين": 1, "اثنين": 1,
    tue: 2, tues: 2, tuesday: 2, "الثلاثاء": 2, "ثلاثاء": 2,
    wed: 3, wednesday: 3, "الأربعاء": 3, "الاربعاء": 3, "أربعاء": 3, "اربعاء": 3,
    thu: 4, thur: 4, thurs: 4, thursday: 4, "الخميس": 4, "خميس": 4,
    fri: 5, friday: 5, "الجمعة": 5, "جمعة": 5,
    sat: 6, saturday: 6, "السبت": 6, "سبت": 6
  };
  const inspect = (val) => {
    if (val === null || val === undefined) return;
    if (typeof val === "number" && val >= 0 && val <= 6) { found.add(val); return; }
    if (Array.isArray(val)) { val.forEach(inspect); return; }
    if (typeof val === "object") { Object.values(val).forEach(inspect); return; }
    const str = String(val).toLowerCase();
    for (const [token, idx] of Object.entries(map)) {
      if (str.includes(token)) found.add(idx);
    }
  };
  inspect(course.lectureDay);
  inspect(course.weeklyDay);
  inspect(course.day);
  inspect(course.schedule);
  return [...found];
}

function getCourseDayLabel(course) {
  const days = parseDayTokens(course);
  if (!days.length) return "بدون يوم محدد";
  return days.map((d) => AR_DAYS[d]).join("، ");
}

// =========================================================
// CORE HELPERS & API
// =========================================================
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

function haversineMeters(lat1, lng1, lat2, lng2) {
  const rad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function requestGeo() {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve({ ok: false, reason: "المتصفح لا يدعم تحديد الموقع" });
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; resolve({ ok: false, reason: "انتهت مهلة تحديد الموقع" }); } }, 8000);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (done) return; done = true; clearTimeout(t);
        const dist = Math.round(haversineMeters(p.coords.latitude, p.coords.longitude, MUC_LAT, MUC_LNG));
        resolve({
          ok: true,
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: Math.round(p.coords.accuracy || 0),
          distance: dist,
          inside: dist <= MUC_RADIUS_M
        });
      },
      (err) => {
        if (done) return; done = true; clearTimeout(t);
        resolve({
          ok: false,
          reason: err.code === 1 ? "يجب السماح بالوصول إلى الموقع الجغرافي" : "تعذر تحديد موقعك بدقة"
        });
      },
      { enableHighAccuracy: true, timeout: 7500, maximumAge: 0 }
    );
  });
}

async function fetchHub(studentId) {
  const res = await fetch(`${API}/api/student/hub/${encodeURIComponent(studentId)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "الرقم الجامعي غير مسجل في المنظومة");
  hubData = data;
  localStorage.setItem("muc_csai_locked_sid", studentId);
  localStorage.setItem("muc_student_id", studentId);
  return data;
}

function getStats() {
  const courses = (hubData && hubData.courses) || [];
  let ses = 0, att = 0, openQz = 0, doneQz = 0;
  for (const c of courses) {
    ses += (c.attendance && c.attendance.totalSessions) || 0;
    att += (c.attendance && c.attendance.attendedCount) || 0;
    for (const q of c.quizzes || []) {
      if (q.status === "active") openQz++;
      if (q.status === "submitted") doneQz++;
    }
  }
  return {
    coursesCount: courses.length,
    overallPct: ses > 0 ? Math.round((att / ses) * 100) : 100,
    openQz,
    doneQz
  };
}

function getActionItems() {
  const rows = [];
  const courses = (hubData && hubData.courses) || [];
  for (const c of courses) {
    if (c.attendance && c.attendance.activeSession && c.attendance.activeSession.status !== "present") {
      rows.push({
        id: `live_${c.id}`,
        title: `محاضرة مفتوحة في ${c.courseName}`,
        sub: "سجّل حضورك قبل إغلاق الجلسة",
        status: "ok",
        tag: "مفتوحة",
        action: () => startAttendanceFlow(c)
      });
    }
    for (const q of c.quizzes || []) {
      if (q.status === "active") {
        rows.push({
          id: `quiz_${q.id}`,
          title: `اختبار متاح: ${q.title}`,
          sub: `${c.courseName} · ${q.durationMinutes} دقيقة`,
          status: "primary",
          tag: "متاح",
          action: () => openQuizPreStart(q, c)
        });
      }
    }
    if (c.attendance && c.attendance.totalSessions > 0 && c.attendance.percentage < 75) {
      rows.push({
        id: `low_${c.id}`,
        title: `نسبة حضورك في ${c.courseName} هي ${c.attendance.percentage}%`,
        sub: "أقل من الحد الأدنى المطلوب 75%",
        status: "danger",
        tag: "تنبيه",
        action: () => { historyCourseId = c.id; navigate("history"); }
      });
    }
  }
  return rows;
}

function getAllUpdates() {
  const items = [];
  const courses = (hubData && hubData.courses) || [];
  for (const a of getActionItems()) items.push(a);
  for (const c of courses) {
    for (const q of c.quizzes || []) {
      if (q.submission && q.submission.showScore) {
        items.push({
          id: `grade_${q.id}`,
          title: `ظهرت نتيجة ${q.title}`,
          sub: `${c.courseName} · الدرجة ${q.submission.score} من ${q.submission.totalMarks}`,
          status: "ok",
          tag: "نتيجة",
          action: () => openCourse(c.id, "grades")
        });
      }
    }
    for (const m of (c.materials || []).slice(0, 3)) {
      items.push({
        id: `mat_${m.id}`,
        title: m.title,
        sub: `${c.courseName}${m.createdAt ? ` · ${formatShortDate(m.createdAt)}` : ""}`,
        status: "",
        tag: "ملف",
        action: () => window.open(m.fileUrl, "_blank", "noopener")
      });
    }
  }
  return items;
}

async function stopQrCamera() {
  if (qrInstance) {
    try { await qrInstance.stop(); } catch {}
    try { qrInstance.clear(); } catch {}
    qrInstance = null;
  }
}

function clearAttTimer() {
  if (attTimer) { clearInterval(attTimer); attTimer = null; }
}

async function navigate(next) {
  if (route === "attend" && next !== "attend") {
    await stopQrCamera();
    clearAttTimer();
  }
  prevRoute = route;
  route = next;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function openCourse(cid, tab = "overview") {
  selectedCourseId = cid;
  courseTab = tab;
  navigate("course");
}

function startAttendanceFlow(course = null, prefill = {}) {
  attStep = prefill.pin ? 3 : 1;
  attMode = "code";
  attPin = prefill.pin || "";
  attCourseId = course ? course.id : "";
  attSessionId = prefill.sessionId || (course && course.attendance && course.attendance.activeSession ? course.attendance.activeSession.sessionId : "");
  attPulse = prefill.pulse || "";
  attMethod = prefill.sessionId ? "QR_PULSE" : "PIN_PULSE";
  attError = "";
  attReceipt = null;
  attGeo = { loading: true, checked: false };
  navigate("attend");
  requestGeo().then((g) => {
    attGeo = { loading: false, checked: true, ...g };
    if (route === "attend" && attStep === 1) render();
  });
}

// =========================================================
// BOTTOM NAVIGATION (5 flat tabs, 56px + safe area)
// =========================================================
function bottomNavHtml(active) {
  const tabs = [
    { key: "home", label: "الرئيسية", ic: IC.home(24) },
    { key: "courses", label: "المقررات", ic: IC.book(24) },
    { key: "attend", label: "الحضور", ic: IC.scan(24) },
    { key: "schedule", label: "الجدول", ic: IC.calendar(24) },
    { key: "profile", label: "حسابي", ic: IC.user(24) }
  ];
  return `
    <nav class="bottom-nav" aria-label="التنقل الرئيسي">
      ${tabs.map((tb) => `
        <button type="button" class="bnav-tab ${active === tb.key ? "active" : ""}" data-tab="${tb.key}">
          ${tb.ic}
          <span>${tb.label}</span>
        </button>`).join("")}
    </nav>`;
}

function bindBottomNav(root) {
  root.querySelectorAll(".bnav-tab").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.tab === "attend") startAttendanceFlow(null);
      else navigate(b.dataset.tab);
    };
  });
}

// =========================================================
// SCREEN: LOGIN
// =========================================================
function renderLogin(errMsg = "") {
  const root = document.getElementById("app");
  root.innerHTML = `
    <main class="screen" style="justify-content:center;padding-bottom:32px;">
      <div style="display:flex;flex-direction:column;gap:8px;">
        <h1 class="t-screen">بوابة الطالب</h1>
        <p class="t-sub">جامعة مايو بالقاهرة · كلية الحاسبات والذكاء الاصطناعي</p>
      </div>

      <div class="card" style="gap:16px;">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h2 class="t-section">تسجيل الدخول</h2>
          <p class="t-sub">أدخل الرقم الجامعي المدون على بطاقة الطالب.</p>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <label for="sid-input" class="t-label">الرقم الجامعي</label>
          <input id="sid-input" class="input" type="text" inputmode="numeric" dir="ltr" placeholder="25120905" />
        </div>

        ${errMsg ? `<div class="notice-box danger">${esc(errMsg)}</div>` : ""}

        <button id="sid-submit" type="button" class="btn btn-primary btn-full">تسجيل الدخول</button>

        <p class="t-label">يتم ربط الرقم الجامعي بهذا الجهاز تلقائياً لحماية سجل الحضور والاختبارات.</p>
      </div>

      <p class="t-label" style="text-align:center;">كلية الهندسة · جامعة مايو بالقاهرة</p>
    </main>
  `;

  const inp = document.getElementById("sid-input");
  const btn = document.getElementById("sid-submit");
  const go = async () => {
    const sid = (inp.value || "").replace(/\D/g, "").trim();
    if (!/^\d{5,12}$/.test(sid)) return renderLogin("أدخل رقماً جامعياً صحيحاً بالأرقام فقط.");
    btn.disabled = true;
    btn.textContent = "جاري التحقق...";
    try {
      await fetchHub(sid);
      route = "home";
      render();
    } catch (e) {
      renderLogin(e.message);
    }
  };
  btn.onclick = go;
  inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
  setTimeout(() => inp.focus(), 60);
}

// =========================================================
// SCREEN 1: HOME (Strict 4-part hierarchy)
// =========================================================
function renderHome() {
  const root = document.getElementById("app");
  const { student, courses } = hubData;
  const stats = getStats();
  const actions = getActionItems();
  const updates = getAllUpdates();
  const unread = updates.some((u) => !readNotifs.has(u.id));

  const liveCourse = courses.find((c) => c.attendance && c.attendance.activeSession);
  const todayCourses = courses.filter((c) => parseDayTokens(c).includes(new Date().getDay()));
  const priorityCourse = liveCourse || todayCourses[0] || courses[0] || null;
  const isLive = Boolean(liveCourse);

  root.innerHTML = `
    <main class="screen">
      <!-- 1. Screen Title + Context Line -->
      <header class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-screen">مرحباً، ${esc(student.name.split(/\s+/)[0])}</h1>
          <p class="t-sub">${formatArabicDate()}${student.academicYear ? ` · ${esc(student.academicYear)}` : ""}</p>
        </div>
        <button id="btn-notifs" type="button" class="icon-btn" aria-label="الإشعارات">
          ${IC.bell(20)}
          ${unread ? `<span class="dot-indicator"></span>` : ""}
        </button>
      </header>

      <!-- 2. Priority Card (1 most important item, 1 primary action) -->
      <section class="card">
        <div class="section-head">
          <span class="t-label">${isLive ? "محاضرة مفتوحة الآن" : "المقرر الحالي"}</span>
          ${priorityCourse ? `<span class="status-chip ${isLive ? "ok" : ""}">${esc(priorityCourse.courseCode)}</span>` : ""}
        </div>
        ${priorityCourse ? `
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h2 class="t-section">${esc(priorityCourse.courseName)}</h2>
            <p class="t-sub">${esc(priorityCourse.doctorName)} · الحضور ${priorityCourse.attendance.percentage}%</p>
          </div>` : `
          <p class="t-sub">لا توجد مقررات مسجلة على حسابك بعد.</p>`}
        <button id="home-primary-cta" type="button" class="btn btn-primary btn-full">سجّل الحضور</button>
      </section>

      <!-- 3. "محتاج منك" — max 3 rows, 2 lines each -->
      <section class="section-block">
        <div class="section-head">
          <h2 class="t-section">محتاج منك</h2>
          <button id="home-see-all" type="button" class="btn-link">عرض الكل</button>
        </div>
        ${actions.length === 0 ? `
          <div class="card">
            <p class="t-sub">لا توجد مهام عاجلة الآن.</p>
          </div>` : `
          <div class="list-card">
            ${actions.slice(0, 3).map((item, idx) => `
              <button type="button" class="list-row home-act" data-idx="${idx}">
                <div class="row-main">
                  <span class="row-line-1">${esc(item.title)}</span>
                  <span class="row-line-2">${esc(item.sub)}</span>
                </div>
                <span class="status-chip ${item.status}">${esc(item.tag)}</span>
              </button>`).join("")}
          </div>`}
      </section>

      <!-- 4. Detailed Summary Below -->
      <section class="section-block">
        <h2 class="t-section">ملخصك الأكاديمي</h2>
        <div class="metrics-bar">
          <div class="metric-cell">
            <span class="metric-val">${stats.overallPct}%</span>
            <span class="metric-lbl">الحضور الكلي</span>
          </div>
          <div class="metric-cell">
            <span class="metric-val">${stats.coursesCount}</span>
            <span class="metric-lbl">المقررات</span>
          </div>
          <div class="metric-cell">
            <span class="metric-val">${stats.openQz}</span>
            <span class="metric-lbl">اختبارات متاحة</span>
          </div>
        </div>

        <div class="list-card">
          <button type="button" class="list-row" id="go-quizzes">
            <div class="row-main">
              <span class="row-line-1">الاختبارات الإلكترونية</span>
              <span class="row-line-2">متاح الآن ${stats.openQz} · مكتمل ${stats.doneQz}</span>
            </div>
            ${IC.chevLeft(20)}
          </button>
          <button type="button" class="list-row" id="go-grades">
            <div class="row-main">
              <span class="row-line-1">كشف الدرجات</span>
              <span class="row-line-2">درجات الاختبارات وأعمال السنة</span>
            </div>
            ${IC.chevLeft(20)}
          </button>
          <button type="button" class="list-row" id="go-history">
            <div class="row-main">
              <span class="row-line-1">سجل الحضور</span>
              <span class="row-line-2">تفاصيل المحاضرات ونسب الغياب</span>
            </div>
            ${IC.chevLeft(20)}
          </button>
        </div>
      </section>
    </main>
    ${bottomNavHtml("home")}
  `;

  document.getElementById("btn-notifs").onclick = () => navigate("notifications");
  document.getElementById("home-primary-cta").onclick = () => startAttendanceFlow(liveCourse || priorityCourse);
  document.getElementById("home-see-all").onclick = () => navigate("notifications");
  document.getElementById("go-quizzes").onclick = () => navigate("quizzes");
  document.getElementById("go-grades").onclick = () => navigate("grades");
  document.getElementById("go-history").onclick = () => navigate("history");
  root.querySelectorAll(".home-act").forEach((b) => {
    b.onclick = () => { const it = actions[Number(b.dataset.idx)]; if (it && it.action) it.action(); };
  });
  bindBottomNav(root);
}

// =========================================================
// SCREEN 2: COURSES (Clean white cards, 1px border, zero colored banners)
// =========================================================
function renderCourses() {
  const root = document.getElementById("app");
  const all = (hubData && hubData.courses) || [];
  const q = courseSearch.trim().toLowerCase();

  const filtered = all.filter((c) => {
    if (courseFilter === "low" && !(c.attendance.totalSessions > 0 && c.attendance.percentage < 75)) return false;
    if (courseFilter === "live" && !(c.attendance && c.attendance.activeSession)) return false;
    if (courseFilter === "quiz" && !(c.quizzes || []).some((qz) => qz.status === "active")) return false;
    if (q && !(String(c.courseName).toLowerCase().includes(q) || String(c.courseCode).toLowerCase().includes(q) || String(c.doctorName).toLowerCase().includes(q))) return false;
    return true;
  });

  const lowCount = all.filter((c) => c.attendance.totalSessions > 0 && c.attendance.percentage < 75).length;

  root.innerHTML = `
    <main class="screen">
      <!-- 1. Title + Context -->
      <header class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-screen">المقررات</h1>
          <p class="t-sub">${all.length} مقرر مسجل${lowCount > 0 ? ` · ${lowCount} يحتاج متابعة حضور` : ""}</p>
        </div>
        <button id="c-refresh" type="button" class="icon-btn" aria-label="تحديث">${IC.refresh(20)}</button>
      </header>

      <!-- Search & Filter Chips -->
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div class="search-wrap">
          ${IC.search(20)}
          <input id="c-search" class="input" type="text" value="${esc(courseSearch)}" placeholder="ابحث باسم المقرر أو الكود" />
        </div>
        <div class="chips-row">
          <button type="button" class="chip ${courseFilter === "all" ? "active" : ""}" data-cf="all">الكل</button>
          <button type="button" class="chip ${courseFilter === "low" ? "active" : ""}" data-cf="low">نقص حضور</button>
          <button type="button" class="chip ${courseFilter === "live" ? "active" : ""}" data-cf="live">مفتوحة الآن</button>
          <button type="button" class="chip ${courseFilter === "quiz" ? "active" : ""}" data-cf="quiz">اختبار متاح</button>
        </div>
      </div>

      <!-- Courses List -->
      <section class="section-block">
        ${filtered.length === 0 ? `
          <div class="card">
            <p class="t-sub">لا توجد مقررات مطابقة للبحث الحالي.</p>
          </div>` : filtered.map((c) => {
            const pct = c.attendance.percentage;
            const low = c.attendance.totalSessions > 0 && pct < 75;
            const dayLbl = getCourseDayLabel(c);
            return `
              <div class="card open-course-card" data-cid="${esc(c.id)}" style="cursor:pointer;">
                <div class="section-head">
                  <span class="status-chip">${esc(c.courseCode)}</span>
                  <span class="status-chip ${low ? "danger" : "ok"}">${pct}% حضور</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:4px;">
                  <h2 class="t-title">${esc(c.courseName)}</h2>
                  <p class="t-sub">${esc(c.doctorName)} · ${esc(dayLbl)}</p>
                </div>
                <div class="bar-track">
                  <div class="bar-fill ${low ? "danger" : "ok"}" style="width:${pct}%;"></div>
                </div>
                <div class="kv-row">
                  <span class="t-label">${c.materials.length} ملف · ${c.quizzes.length} اختبار</span>
                  <span class="t-label">${c.attendance.attendedCount} من ${c.attendance.totalSessions} جلسة</span>
                </div>
              </div>`;
          }).join("")}
      </section>
    </main>
    ${bottomNavHtml("courses")}
  `;

  document.getElementById("c-refresh").onclick = async () => {
    await fetchHub(hubData.student.id).catch(() => {});
    renderCourses();
    showToast("تم تحديث قائمة المقررات");
  };
  const sInp = document.getElementById("c-search");
  sInp.oninput = (e) => {
    courseSearch = e.target.value;
    renderCourses();
    const again = document.getElementById("c-search");
    if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
  };
  root.querySelectorAll("[data-cf]").forEach((b) => {
    b.onclick = () => { courseFilter = b.dataset.cf; renderCourses(); };
  });
  root.querySelectorAll(".open-course-card").forEach((el) => {
    el.onclick = () => openCourse(el.dataset.cid, "overview");
  });
  bindBottomNav(root);
}

// =========================================================
// SCREEN 3: COURSE DETAIL (Dynamic doctor sections + overview + grades)
// =========================================================
function getCourseSections(course) {
  if (Array.isArray(course.sections) && course.sections.length) return course.sections;
  return [
    { id: "lectures", title: "المحاضرات", sectionType: "lectures" },
    { id: "sheets", title: "الشيتات", sectionType: "sheets" },
    { id: "assignments", title: "الواجبات", sectionType: "assignments" },
    { id: "quizzes", title: "الاختبارات", sectionType: "quizzes" }
  ];
}

function getSectionItems(course, sec) {
  if (sec.sectionType === "quizzes") return course.quizzes || [];
  return (course.materials || []).filter((m) => {
    if (m.sectionId) return m.sectionId === sec.id;
    const ft = String(m.fileType || "").toLowerCase();
    if (sec.sectionType === "sheets") return ft === "sheet";
    if (sec.sectionType === "assignments") return ft === "assignment";
    if (sec.sectionType === "general") return ["announcement", "general"].includes(ft);
    if (sec.sectionType === "lectures") return !["sheet", "assignment", "announcement", "general"].includes(ft);
    return false;
  });
}

function localizeSectionTitle(sec) {
  const map = {
    general: "عام",
    lectures: "المحاضرات",
    sheets: "الشيتات",
    assignments: "الواجبات",
    quizzes: "الاختبارات"
  };
  if (sec.sectionType && map[sec.sectionType] && /^(General|Lectures|Sheets|Assignments|Online Quizzes)$/i.test(String(sec.title || "").trim())) {
    return map[sec.sectionType];
  }
  return sec.title;
}

function renderCourseDetail() {
  const root = document.getElementById("app");
  const course = (hubData.courses || []).find((c) => c.id === selectedCourseId);
  if (!course) return navigate("courses");

  const att = course.attendance;
  const low = att.totalSessions > 0 && att.percentage < 75;
  const sections = getCourseSections(course);
  const tabs = [
    { key: "overview", label: "نظرة عامة" },
    ...sections.filter((s) => s.sectionType !== "general").map((s) => ({
      key: `sec:${s.id}`,
      label: localizeSectionTitle(s),
      sec: s
    })),
    { key: "grades", label: "الدرجات" }
  ];

  let tabContent = "";

  if (courseTab === "overview") {
    const latest = (course.materials || []).slice(0, 3);
    tabContent = `
      <!-- Priority Card -->
      <section class="card">
        <div class="section-head">
          <span class="t-label">نسبة الحضور في المقرر</span>
          <span class="status-chip ${low ? "danger" : "ok"}">${att.percentage}%</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill ${low ? "danger" : "ok"}" style="width:${att.percentage}%;"></div>
        </div>
        <p class="t-sub">حضرت ${att.attendedCount} من ${att.totalSessions} جلسة · ${low ? "تحت الحد الأدنى 75%" : "فوق الحد الأدنى 75%"}</p>
        <button id="cd-attend" type="button" class="btn btn-primary btn-full">سجّل الحضور</button>
      </section>

      <!-- Recent Files (max 3 rows, 2 lines each) -->
      <section class="section-block">
        <div class="section-head">
          <h2 class="t-section">أحدث الملفات</h2>
          <button id="cd-history" type="button" class="btn-link">سجل الحضور</button>
        </div>
        ${latest.length === 0 ? `
          <div class="card">
            <p class="t-sub">لم يتم رفع ملفات لهذا المقرر بعد.</p>
          </div>` : `
          <div class="list-card">
            ${latest.map((m) => `
              <a class="list-row" href="${esc(m.fileUrl)}" target="_blank" rel="noopener">
                <div class="row-main">
                  <span class="row-line-1">${esc(m.title)}</span>
                  <span class="row-line-2">${m.createdAt ? formatShortDate(m.createdAt) : "ملف دراسي"}</span>
                </div>
                ${IC.download(20)}
              </a>`).join("")}
          </div>`}
      </section>`;
  } else if (courseTab === "grades") {
    const manual = (course.grades && course.grades.items) || [];
    const syncedIds = new Set(manual.map((g) => g.quizId).filter(Boolean));
    const quizExtra = (course.quizzes || []).filter((q) => q.submission && !syncedIds.has(q.id));
    tabContent = `
      <section class="section-block">
        <h2 class="t-section">درجات المقرر</h2>
        ${manual.length === 0 && quizExtra.length === 0 ? `
          <div class="card">
            <p class="t-sub">لا توجد درجات منشورة لهذا المقرر حتى الآن.</p>
          </div>` : `
          <div class="list-card">
            ${manual.map((g) => `
              <div class="list-row static">
                <div class="row-main">
                  <span class="row-line-1">${esc(g.label)}</span>
                  <span class="row-line-2">كشف الدرجات</span>
                </div>
                <span class="t-title">${esc(g.value)}</span>
              </div>`).join("")}
            ${quizExtra.map((q) => `
              <div class="list-row static">
                <div class="row-main">
                  <span class="row-line-1">${esc(q.title)}</span>
                  <span class="row-line-2">اختبار إلكتروني</span>
                </div>
                <span class="t-title">${q.submission.showScore ? `${q.submission.score} / ${q.submission.totalMarks}` : "قيد المراجعة"}</span>
              </div>`).join("")}
          </div>`}
      </section>`;
  } else if (courseTab.startsWith("sec:")) {
    const sec = sections.find((s) => s.id === courseTab.slice(4));
    const items = sec ? getSectionItems(course, sec) : [];

    if (sec && sec.sectionType === "quizzes") {
      tabContent = `
        <section class="section-block">
          <h2 class="t-section">الاختبارات</h2>
          ${items.length === 0 ? `
            <div class="card"><p class="t-sub">لا توجد اختبارات منشورة في هذا المقرر حالياً.</p></div>` :
            items.map((q) => renderQuizCard(q, course)).join("")}
        </section>`;
    } else {
      tabContent = `
        <section class="section-block">
          <div class="section-head">
            <h2 class="t-section">${esc(sec ? localizeSectionTitle(sec) : "الملفات")}</h2>
            <span class="t-label">${items.length} ملف</span>
          </div>
          ${items.length === 0 ? `
            <div class="card">
              <p class="t-sub">لم يضف الدكتور ملفات في هذا القسم بعد.</p>
            </div>` : `
            <div class="list-card">
              ${items.map((m) => `
                <a class="list-row" href="${esc(m.fileUrl)}" target="_blank" rel="noopener">
                  <div class="row-main">
                    <span class="row-line-1">${esc(m.title)}</span>
                    <span class="row-line-2">${m.description ? esc(m.description) : (m.createdAt ? formatShortDate(m.createdAt) : "فتح الملف")}</span>
                  </div>
                  ${IC.download(20)}
                </a>`).join("")}
            </div>`}
        </section>`;
    }
  }

  root.innerHTML = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:flex-start;gap:12px;min-width:0;">
          <button id="cd-back" type="button" class="icon-btn" aria-label="رجوع">${IC.chevRight(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;min-width:0;">
            <h1 class="t-screen" style="font-size:20px;">${esc(course.courseName)}</h1>
            <p class="t-sub">${esc(course.doctorName)} · ${esc(course.courseCode)}</p>
          </div>
        </div>
      </header>

      <div class="tabs-strip">
        ${tabs.map((tb) => `
          <button type="button" class="tab-item ${courseTab === tb.key ? "active" : ""}" data-ct="${esc(tb.key)}">${esc(tb.label)}</button>`).join("")}
      </div>

      ${tabContent}
    </main>
    ${bottomNavHtml("courses")}
  `;

  document.getElementById("cd-back").onclick = () => navigate("courses");
  root.querySelectorAll("[data-ct]").forEach((b) => { b.onclick = () => { courseTab = b.dataset.ct; renderCourseDetail(); }; });
  const attBtn = document.getElementById("cd-attend");
  if (attBtn) attBtn.onclick = () => startAttendanceFlow(course);
  const histBtn = document.getElementById("cd-history");
  if (histBtn) histBtn.onclick = () => { historyCourseId = course.id; navigate("history"); };
  bindQuizButtons(root, course);
  bindBottomNav(root);
}

// =========================================================
// SCREEN 4: ATTENDANCE FLOW (Dedicated flat tab — 3 steps: Location -> Code/QR -> Shape -> Receipt)
// =========================================================
function parseScannedQr(rawText) {
  const txt = String(rawText || "").trim();
  if (/^https?:\/\//i.test(txt) || txt.includes("pin=")) {
    try {
      const u = new URL(txt.startsWith("http") ? txt : "https://x.local/" + txt);
      const pin = (u.searchParams.get("pin") || "").replace(/\D/g, "");
      const sessionId = u.searchParams.get("session") || u.searchParams.get("sessionId") || "";
      const pulse = u.searchParams.get("pulse") || "";
      if (pin.length === 6) return { pin, sessionId, pulse };
    } catch {}
  }
  if (txt.startsWith("{")) {
    try {
      const o = JSON.parse(txt);
      const pin = String(o.pin || o.p || o.code || "").replace(/\D/g, "");
      const sessionId = String(o.sessionId || o.session || o.s || "");
      const pulse = String(o.pulse || o.pulseId || "");
      if (pin.length === 6) return { pin, sessionId, pulse };
    } catch {}
  }
  const digits = txt.replace(/\D/g, "");
  if (digits.length === 6) return { pin: digits, sessionId: "", pulse: "" };
  return null;
}

const VERIFICATION_SHAPES = [
  { id: "green_triangle", label: "مثلث أخضر", svg: `<svg width="44" height="44" viewBox="0 0 64 64"><polygon points="32,8 58,54 6,54" fill="#0F9D58"/></svg>` },
  { id: "blue_circle", label: "دائرة زرقاء", svg: `<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#0F172A"/></svg>` },
  { id: "yellow_star", label: "نجمة صفراء", svg: `<svg width="44" height="44" viewBox="0 0 64 64"><polygon points="32,6 40,24 59,26 44,39 48,58 32,48 16,58 20,39 5,26 24,24" fill="#B45309"/></svg>` },
  { id: "red_square", label: "مربع أحمر", svg: `<svg width="44" height="44" viewBox="0 0 64 64"><rect x="10" y="10" width="44" height="44" rx="10" fill="#8B1A2B"/></svg>` }
];

async function startQrCamera() {
  await stopQrCamera();
  const el = document.getElementById("att-qr-reader");
  if (!el || typeof window.Html5Qrcode === "undefined") {
    if (el) el.innerHTML = `<p class="t-sub" style="padding:16px;text-align:center;">تعذر تشغيل الكاميرا، استخدم خيار رمز الحضور.</p>`;
    return;
  }
  try {
    qrInstance = new window.Html5Qrcode("att-qr-reader");
    await qrInstance.start(
      { facingMode: "environment" },
      { fps: 12, qrbox: { width: 220, height: 220 } },
      async (decoded) => {
        const parsed = parseScannedQr(decoded);
        if (!parsed) return;
        attPin = parsed.pin;
        if (parsed.sessionId) attSessionId = parsed.sessionId;
        if (parsed.pulse) attPulse = parsed.pulse;
        attMethod = "QR_PULSE";
        await stopQrCamera();
        attStep = 3;
        renderAttendance();
        showToast("تم قراءة الرمز بنجاح، اختر الشكل المعروض الآن");
      },
      () => {}
    );
  } catch {
    el.innerHTML = `<p class="t-sub" style="padding:16px;text-align:center;">يرجى السماح بصلاحية الكاميرا أو التبديل إلى رمز الحضور.</p>`;
  }
}

async function confirmAttendanceSubmit() {
  attError = "";
  const btn = document.getElementById("att-confirm-btn");
  if (btn) { btn.disabled = true; btn.textContent = "جاري التأكيد..."; }
  try {
    const sid = hubData ? hubData.student.id : getLockedSid();
    const res = await fetch(`${API}/api/attendance/checkin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: attSessionId || undefined,
        studentId: sid,
        pin: attPin,
        pulseId: attPulse,
        lat: attGeo.ok ? attGeo.lat : undefined,
        lng: attGeo.ok ? attGeo.lng : undefined,
        accuracy: attGeo.ok ? attGeo.accuracy : undefined,
        geoError: attGeo.ok ? undefined : attGeo.reason,
        deviceId: getDeviceId(),
        deviceName: (navigator.userAgent || "").slice(0, 80),
        method: attMethod
      })
    });
    const data = await res.json();
    if (!res.ok) {
      attError = data.error || "تعذر تسجيل الحضور، تحقق من الرمز والشكل.";
      renderAttendance();
      return;
    }
    attReceipt = data;
    clearAttTimer();
    if (hubData && hubData.student) await fetchHub(hubData.student.id).catch(() => {});
    attStep = 4;
    renderAttendance();
  } catch (e) {
    attError = e.message;
    renderAttendance();
  }
}

function renderAttendance() {
  const root = document.getElementById("app");
  const courses = (hubData && hubData.courses) || [];
  const course = courses.find((c) => c.id === attCourseId) || courses.find((c) => c.attendance && c.attendance.activeSession) || courses[0] || null;

  clearAttTimer();
  let body = "";

  if (attStep === 1) {
    const statusText = attGeo.loading
      ? "جاري التحقق من موقعك الجغرافي..."
      : attGeo.ok && attGeo.inside
        ? "أنت داخل نطاق الحرم الجامعي"
        : attGeo.ok
          ? "أنت خارج نطاق الحرم الجامعي"
          : (attGeo.reason || "تعذر التحقق من الموقع");
    const statusCls = attGeo.loading ? "warn" : (attGeo.ok && attGeo.inside) ? "ok" : "danger";
    const subText = attGeo.ok
      ? `المسافة للحرم ${attGeo.distance} متر · دقة ${attGeo.accuracy} متر`
      : "يتم التحقق تلقائياً ضمن نطاق 450 متر حول الجامعة.";

    body = `
      <div class="card">
        <div class="section-head">
          <span class="t-label">الخطوة 1 من 3 · التحقق من الموقع</span>
          <span class="status-chip ${statusCls}">${attGeo.loading ? "جاري الفحص" : (attGeo.ok && attGeo.inside ? "داخل النطاق" : "خارج النطاق")}</span>
        </div>
        ${course ? `<p class="t-title">${esc(course.courseName)}</p>` : ""}
        <div style="display:flex;align-items:center;gap:12px;">
          ${IC.mapPin(20)}
          <div style="display:flex;flex-direction:column;gap:4px;">
            <p class="t-body">${esc(statusText)}</p>
            <p class="t-sub">${esc(subText)}</p>
          </div>
        </div>
        <button id="att-next-2" type="button" class="btn btn-primary btn-full">التالي: إدخال رمز الحضور</button>
      </div>

      <div class="notice-box">
        في حال ظهر أنك خارج الحرم، أغلق برامج تغيير الموقع ثم اضغط إعادة الفحص.
      </div>

      <button id="att-recheck-geo" type="button" class="btn btn-secondary btn-full">إعادة فحص الموقع</button>
    `;
  } else if (attStep === 2) {
    const secLeft = 10 - (Math.floor(Date.now() / 1000) % 10);
    body = `
      <div class="seg-row">
        <button id="mode-code" type="button" class="seg-btn ${attMode === "code" ? "active" : ""}">${IC.hash(20)}<span>رمز الحضور</span></button>
        <button id="mode-qr" type="button" class="seg-btn ${attMode === "qr" ? "active" : ""}">${IC.camera(20)}<span>مسح بالكاميرا</span></button>
      </div>

      ${attMode === "code" ? `
        <div class="card">
          <div class="section-head">
            <span class="t-label">الخطوة 2 من 3 · رمز الجلسة</span>
            <span id="att-sec-txt" class="t-label">يتجدد خلال ${secLeft} ثوانٍ</span>
          </div>
          <p class="t-sub">أدخل الأرقام الستة المعروضة على شاشة المحاضرة.</p>
          <div class="code-grid">
            ${Array.from({ length: 6 }, (_, i) => `<div class="code-cell ${i === attPin.length ? "focus" : ""}">${attPin[i] || ""}</div>`).join("")}
          </div>
          <div class="bar-track">
            <div id="att-sec-bar" class="bar-fill warn" style="width:${(secLeft / 10) * 100}%;"></div>
          </div>
          <div class="keypad">
            ${["1","2","3","4","5","6","7","8","9","","0","del"].map((k) => {
              if (!k) return `<div></div>`;
              if (k === "del") return `<button type="button" class="key-btn att-k" data-k="del" aria-label="مسح">${IC.backspace(20)}</button>`;
              return `<button type="button" class="key-btn att-k" data-k="${k}">${k}</button>`;
            }).join("")}
          </div>
          <button id="att-next-3" type="button" class="btn btn-primary btn-full" ${attPin.length !== 6 ? "disabled" : ""}>التالي: تأكيد الشكل</button>
        </div>` : `
        <div class="card">
          <span class="t-label">الخطوة 2 من 3 · مسح رمز المحاضرة</span>
          <div id="att-qr-reader" style="width:100%;min-height:240px;border:1px solid var(--border);border-radius:10px;overflow:hidden;"></div>
          <p class="t-sub">وجّه الكاميرا نحو الرمز المعروض على شاشة القاعة.</p>
        </div>`}
    `;

    if (attMode === "code") {
      attTimer = setInterval(() => {
        const s = 10 - (Math.floor(Date.now() / 1000) % 10);
        const lbl = document.getElementById("att-sec-txt");
        const bar = document.getElementById("att-sec-bar");
        if (lbl) lbl.textContent = `يتجدد خلال ${s} ثوانٍ`;
        if (bar) bar.style.width = `${(s / 10) * 100}%`;
      }, 500);
    }
  } else if (attStep === 3) {
    body = `
      <div class="card">
        <span class="t-label">الخطوة 3 من 3 · تأكيد الشكل البصري</span>
        <p class="t-sub">اختر الشكل الظاهر حالياً على شاشة المحاضرة.</p>
        <div class="shape-grid">
          ${VERIFICATION_SHAPES.map((sh) => `
            <button type="button" class="shape-btn ${attPulse === sh.id ? "selected" : ""}" data-sh="${sh.id}">
              ${sh.svg}
              <span>${sh.label}</span>
            </button>`).join("")}
        </div>
        ${attError ? `<div class="notice-box danger">${esc(attError)}</div>` : ""}
        <button id="att-confirm-btn" type="button" class="btn btn-success btn-full" ${!attPulse ? "disabled" : ""}>تأكيد الحضور</button>
        <button id="att-back-2" type="button" class="btn btn-secondary btn-full">العودة لتعديل الرمز</button>
      </div>
    `;
  } else {
    const updated = course ? (hubData.courses || []).find((c) => c.id === course.id) : null;
    const pct = updated ? updated.attendance.percentage : 100;
    body = `
      <div class="card">
        <div class="section-head">
          <h2 class="t-section">تم تسجيل حضورك</h2>
          <span class="status-chip ok">تم الحفظ</span>
        </div>
        <p class="t-sub">${formatArabicDate()} · ${formatTimeLatin()}</p>
        <div class="kv-row"><span class="t-sub">المقرر</span><span>${esc(updated ? updated.courseName : (attReceipt?.courseName || "المقرر"))}</span></div>
        <div class="kv-row"><span class="t-sub">الطريقة</span><span>${attMethod === "QR_PULSE" ? "مسح الكاميرا + الموقع + الشكل" : "رمز الحضور + الموقع + الشكل"}</span></div>
        <div class="kv-row"><span class="t-sub">نسبة الحضور الآن</span><span>${pct}%</span></div>
        <div class="bar-track"><div class="bar-fill ok" style="width:${pct}%;"></div></div>
        <button id="att-done" type="button" class="btn btn-primary btn-full">العودة للرئيسية</button>
        <button id="att-go-log" type="button" class="btn btn-secondary btn-full">عرض سجل الحضور</button>
      </div>
    `;
  }

  root.innerHTML = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-screen">تسجيل الحضور</h1>
          <p class="t-sub">${attStep <= 3 ? `الخطوة ${attStep} من 3` : "اكتمل التسجيل بنجاح"}</p>
        </div>
      </header>

      ${attStep <= 3 ? `
        <div class="step-track">
          <div class="step-part ${attStep >= 1 ? "active" : ""}"></div>
          <div class="step-part ${attStep >= 2 ? "active" : ""}"></div>
          <div class="step-part ${attStep >= 3 ? "active" : ""}"></div>
        </div>` : ""}

      ${body}
    </main>
    ${bottomNavHtml("attend")}
  `;

  if (attStep === 1) {
    document.getElementById("att-next-2").onclick = () => { attStep = 2; renderAttendance(); };
    document.getElementById("att-recheck-geo").onclick = () => {
      attGeo = { loading: true, checked: false };
      renderAttendance();
      requestGeo().then((g) => { attGeo = { loading: false, checked: true, ...g }; if (route === "attend" && attStep === 1) renderAttendance(); });
    };
  } else if (attStep === 2) {
    document.getElementById("mode-code").onclick = async () => { await stopQrCamera(); attMode = "code"; attMethod = "PIN_PULSE"; renderAttendance(); };
    document.getElementById("mode-qr").onclick = () => { attMode = "qr"; renderAttendance(); startQrCamera(); };
    if (attMode === "code") {
      root.querySelectorAll(".att-k").forEach((b) => {
        b.onclick = () => {
          const k = b.dataset.k;
          if (k === "del") attPin = attPin.slice(0, -1);
          else if (attPin.length < 6) attPin += k;
          renderAttendance();
        };
      });
      const n3 = document.getElementById("att-next-3");
      if (n3) n3.onclick = () => { if (attPin.length === 6) { attStep = 3; renderAttendance(); } };
    }
  } else if (attStep === 3) {
    root.querySelectorAll(".shape-btn").forEach((b) => {
      b.onclick = () => { attPulse = b.dataset.sh; attError = ""; renderAttendance(); };
    });
    document.getElementById("att-confirm-btn").onclick = confirmAttendanceSubmit;
    document.getElementById("att-back-2").onclick = () => { attStep = 2; attError = ""; renderAttendance(); };
  } else {
    document.getElementById("att-done").onclick = () => navigate("home");
    document.getElementById("att-go-log").onclick = () => {
      if (course) historyCourseId = course.id;
      navigate("history");
    };
  }
  bindBottomNav(root);
}

// =========================================================
// SCREEN 5: SCHEDULE (REAL DAY FILTERING FIXED!)
// =========================================================
function renderSchedule() {
  const root = document.getElementById("app");
  const courses = (hubData && hubData.courses) || [];
  const dayChips = [
    { d: -1, label: "الكل" },
    { d: 6, label: "السبت" },
    { d: 0, label: "الأحد" },
    { d: 1, label: "الاثنين" },
    { d: 2, label: "الثلاثاء" },
    { d: 3, label: "الأربعاء" },
    { d: 4, label: "الخميس" }
  ];

  // If today is Friday (5), default to Saturday (6)
  if (selectedDay === 5) selectedDay = 6;

  const matching = selectedDay === -1
    ? courses
    : courses.filter((c) => parseDayTokens(c).includes(selectedDay));

  const dayName = selectedDay === -1 ? "جميع الأيام" : AR_DAYS[selectedDay];

  root.innerHTML = `
    <main class="screen">
      <!-- 1. Screen Title + Context -->
      <header class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-screen">الجدول الدراسي</h1>
          <p class="t-sub">${dayName} · ${matching.length} مقرر</p>
        </div>
        <button id="sch-refresh" type="button" class="icon-btn" aria-label="تحديث">${IC.refresh(20)}</button>
      </header>

      <!-- Day Filter Chips -->
      <div class="chips-row">
        ${dayChips.map((x) => `
          <button type="button" class="chip ${selectedDay === x.d ? "active" : ""}" data-day="${x.d}">${x.label}</button>`).join("")}
      </div>

      <!-- Filtered Day Courses -->
      <section class="section-block">
        ${matching.length === 0 ? `
          <div class="card">
            <h2 class="t-title">لا توجد محاضرات يوم ${dayName}</h2>
            <p class="t-sub">اختر يوماً آخر من الأعلى أو اعرض جميع مقرراتك.</p>
            <button id="sch-show-all" type="button" class="btn btn-secondary btn-full">عرض جميع المقررات</button>
          </div>` : matching.map((c) => {
            const live = Boolean(c.attendance && c.attendance.activeSession);
            const hallTxt = c.lectureHall ? `قاعة ${c.lectureHall}` : getCourseDayLabel(c);
            const timeTxt = c.lectureTime ? ` · ${c.lectureTime}` : "";
            return `
              <div class="card">
                <div class="section-head">
                  <span class="status-chip">${esc(c.courseCode)}</span>
                  <span class="status-chip ${live ? "ok" : ""}">${live ? "مفتوحة الآن" : esc(getCourseDayLabel(c))}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:4px;">
                  <h2 class="t-title">${esc(c.courseName)}</h2>
                  <p class="t-sub">${esc(c.doctorName)} · ${esc(hallTxt)}${esc(timeTxt)}</p>
                </div>
                <button type="button" class="btn ${live ? "btn-primary" : "btn-secondary"} btn-full sch-attend" data-cid="${esc(c.id)}">سجّل الحضور</button>
              </div>`;
          }).join("")}
      </section>
    </main>
    ${bottomNavHtml("schedule")}
  `;

  document.getElementById("sch-refresh").onclick = async () => {
    await fetchHub(hubData.student.id).catch(() => {});
    renderSchedule();
    showToast("تم تحديث الجدول الدراسي");
  };
  root.querySelectorAll("[data-day]").forEach((b) => {
    b.onclick = () => { selectedDay = Number(b.dataset.day); renderSchedule(); };
  });
  const showAll = document.getElementById("sch-show-all");
  if (showAll) showAll.onclick = () => { selectedDay = -1; renderSchedule(); };
  root.querySelectorAll(".sch-attend").forEach((b) => {
    b.onclick = () => {
      const c = courses.find((x) => x.id === b.dataset.cid);
      startAttendanceFlow(c || null);
    };
  });
  bindBottomNav(root);
}

// =========================================================
// SCREEN 6: PROFILE
// =========================================================
function renderProfile() {
  const root = document.getElementById("app");
  const { student } = hubData;
  const stats = getStats();

  root.innerHTML = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-screen">حسابي</h1>
          <p class="t-sub">الرقم الجامعي ${esc(student.id)}</p>
        </div>
        <button id="pf-refresh" type="button" class="icon-btn" aria-label="تحديث">${IC.refresh(20)}</button>
      </header>

      <section class="card">
        <h2 class="t-section">${esc(student.name)}</h2>
        <p class="t-sub">${esc(student.department)}${student.academicYear ? ` · ${esc(student.academicYear)}` : ""}</p>
      </section>

      <div class="metrics-bar">
        <div class="metric-cell">
          <span class="metric-val">${stats.overallPct}%</span>
          <span class="metric-lbl">الحضور</span>
        </div>
        <div class="metric-cell">
          <span class="metric-val">${stats.coursesCount}</span>
          <span class="metric-lbl">المقررات</span>
        </div>
        <div class="metric-cell">
          <span class="metric-val">${stats.doneQz}</span>
          <span class="metric-lbl">الاختبارات</span>
        </div>
      </div>

      <section class="list-card">
        <button type="button" class="list-row" id="pf-grades">
          <div class="row-main">
            <span class="row-line-1">كشف الدرجات</span>
            <span class="row-line-2">عرض درجات جميع المقررات</span>
          </div>
          ${IC.chevLeft(20)}
        </button>
        <button type="button" class="list-row" id="pf-history">
          <div class="row-main">
            <span class="row-line-1">سجل الحضور</span>
            <span class="row-line-2">مراجعة الحضور والغياب لكل مقرر</span>
          </div>
          ${IC.chevLeft(20)}
        </button>
        <button type="button" class="list-row" id="pf-quizzes">
          <div class="row-main">
            <span class="row-line-1">الاختبارات الإلكترونية</span>
            <span class="row-line-2">المتاح الآن والاختبارات السابقة</span>
          </div>
          ${IC.chevLeft(20)}
        </button>
        <div class="list-row static">
          <div class="row-main">
            <span class="row-line-1">قفل الجهاز</span>
            <span class="row-line-2">مربوط بالرقم الجامعي ${esc(student.id)}</span>
          </div>
          <span class="status-chip ok">مفعّل</span>
        </div>
      </section>

      <button id="pf-logout" type="button" class="btn btn-danger btn-full">تسجيل الخروج</button>

      <p class="t-label" style="text-align:center;">كلية الهندسة · جامعة مايو بالقاهرة</p>
    </main>
    ${bottomNavHtml("profile")}
  `;

  document.getElementById("pf-refresh").onclick = async () => {
    await fetchHub(hubData.student.id).catch(() => {});
    renderProfile();
    showToast("تم تحديث بيانات الحساب");
  };
  document.getElementById("pf-grades").onclick = () => navigate("grades");
  document.getElementById("pf-history").onclick = () => navigate("history");
  document.getElementById("pf-quizzes").onclick = () => navigate("quizzes");
  document.getElementById("pf-logout").onclick = () => {
    if (confirm("هل تريد تسجيل الخروج من هذا الجهاز؟")) {
      localStorage.removeItem("muc_csai_locked_sid");
      localStorage.removeItem("muc_student_id");
      hubData = null;
      renderLogin();
    }
  };
  bindBottomNav(root);
}

// =========================================================
// SUB-SCREENS: QUIZZES, GRADES, ATTENDANCE HISTORY, NOTIFICATIONS
// =========================================================
function renderQuizCard(q, course) {
  const statusTag = q.status === "active" ? { cls: "ok", lbl: "متاح الآن" }
    : q.status === "submitted" ? { cls: "", lbl: "تم التسليم" }
    : q.status === "upcoming" ? { cls: "warn", lbl: "قادم" }
    : { cls: "", lbl: "منتهي" };

  let actionHtml = "";
  if (q.status === "active") {
    actionHtml = `<button type="button" class="btn btn-primary btn-full start-qz-btn" data-qid="${esc(q.id)}" data-cid="${esc(course.id)}">ابدأ الاختبار</button>`;
  } else if (q.status === "submitted" && q.submission) {
    actionHtml = `<p class="t-sub">${q.submission.showScore ? `درجتك: ${q.submission.score} من ${q.submission.totalMarks}` : "تم التسليم وبانتظار إعلان الدرجة"}</p>`;
  } else {
    actionHtml = `<p class="t-sub">${q.status === "upcoming" ? "سيُفتح الاختبار في الموعد المحدد" : "انتهى وقت هذا الاختبار"}</p>`;
  }

  return `
    <div class="card">
      <div class="section-head">
        <span class="status-chip">${esc(course.courseCode)}</span>
        <span class="status-chip ${statusTag.cls}">${statusTag.lbl}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;">
        <h3 class="t-title">${esc(q.title)}</h3>
        <p class="t-sub">${q.questionsCount} سؤال · ${q.durationMinutes} دقيقة · ${q.totalMarks} درجة</p>
      </div>
      ${actionHtml}
    </div>`;
}

function bindQuizButtons(root, singleCourse = null) {
  root.querySelectorAll(".start-qz-btn").forEach((b) => {
    b.onclick = () => {
      const c = singleCourse || (hubData.courses || []).find((x) => x.id === b.dataset.cid);
      const q = c && (c.quizzes || []).find((x) => x.id === b.dataset.qid);
      if (q && c) openQuizPreStart(q, c);
    };
  });
}

function renderQuizzes() {
  const root = document.getElementById("app");
  const all = [];
  for (const c of hubData.courses || []) {
    for (const q of c.quizzes || []) all.push({ q, c });
  }
  const filtered = all.filter(({ q }) => {
    if (quizFilter === "all") return true;
    if (quizFilter === "active") return q.status === "active";
    if (quizFilter === "upcoming") return q.status === "upcoming";
    return q.status === "submitted" || q.status === "ended";
  });

  root.innerHTML = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:center;gap:12px;">
          <button id="qz-back" type="button" class="icon-btn" aria-label="رجوع">${IC.chevRight(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">الاختبارات</h1>
            <p class="t-sub">${all.length} اختبار</p>
          </div>
        </div>
      </header>

      <div class="chips-row">
        <button type="button" class="chip ${quizFilter === "all" ? "active" : ""}" data-qf="all">الكل</button>
        <button type="button" class="chip ${quizFilter === "active" ? "active" : ""}" data-qf="active">متاح الآن</button>
        <button type="button" class="chip ${quizFilter === "upcoming" ? "active" : ""}" data-qf="upcoming">قادم</button>
        <button type="button" class="chip ${quizFilter === "done" ? "active" : ""}" data-qf="done">مكتمل</button>
      </div>

      <section class="section-block">
        ${filtered.length === 0 ? `<div class="card"><p class="t-sub">لا توجد اختبارات في هذا التصنيف حالياً.</p></div>` :
          filtered.map(({ q, c }) => renderQuizCard(q, c)).join("")}
      </section>
    </main>
    ${bottomNavHtml("courses")}
  `;

  document.getElementById("qz-back").onclick = () => navigate("home");
  root.querySelectorAll("[data-qf]").forEach((b) => { b.onclick = () => { quizFilter = b.dataset.qf; renderQuizzes(); }; });
  bindQuizButtons(root);
  bindBottomNav(root);
}

function renderGrades() {
  const root = document.getElementById("app");
  const courses = (hubData && hubData.courses) || [];
  root.innerHTML = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:center;gap:12px;">
          <button id="gr-back" type="button" class="icon-btn" aria-label="رجوع">${IC.chevRight(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">الدرجات</h1>
            <p class="t-sub">${courses.length} مقرر</p>
          </div>
        </div>
      </header>

      <section class="section-block">
        ${courses.map((c) => {
          const manual = (c.grades && c.grades.items) || [];
          const syncedIds = new Set(manual.map((g) => g.quizId).filter(Boolean));
          const extra = (c.quizzes || []).filter((q) => q.submission && !syncedIds.has(q.id));
          return `
            <div class="card">
              <div class="section-head">
                <h2 class="t-title">${esc(c.courseName)}</h2>
                <span class="status-chip">${esc(c.courseCode)}</span>
              </div>
              ${manual.length === 0 && extra.length === 0
                ? `<p class="t-sub">لم تُرصد درجات لهذا المقرر بعد.</p>`
                : `${manual.map((g) => `<div class="kv-row"><span class="t-sub">${esc(g.label)}</span><span>${esc(g.value)}</span></div>`).join("")}
                   ${extra.map((q) => `<div class="kv-row"><span class="t-sub">${esc(q.title)}</span><span>${q.submission.showScore ? `${q.submission.score} / ${q.submission.totalMarks}` : "قيد المراجعة"}</span></div>`).join("")}`}
            </div>`;
        }).join("")}
      </section>
    </main>
    ${bottomNavHtml("home")}
  `;
  document.getElementById("gr-back").onclick = () => navigate(prevRoute === "profile" ? "profile" : "home");
  bindBottomNav(root);
}

function renderHistory() {
  const root = document.getElementById("app");
  const courses = (hubData && hubData.courses) || [];
  if (!historyCourseId || !courses.some((c) => c.id === historyCourseId)) {
    historyCourseId = courses[0] ? courses[0].id : "";
  }
  const course = courses.find((c) => c.id === historyCourseId) || courses[0];

  root.innerHTML = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:center;gap:12px;">
          <button id="hs-back" type="button" class="icon-btn" aria-label="رجوع">${IC.chevRight(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">سجل الحضور</h1>
            <p class="t-sub">${course ? esc(course.courseName) : ""}</p>
          </div>
        </div>
      </header>

      <div class="chips-row">
        ${courses.map((c) => `<button type="button" class="chip ${c.id === historyCourseId ? "active" : ""}" data-hc="${esc(c.id)}">${esc(c.courseCode)}</button>`).join("")}
      </div>

      ${course ? (() => {
        const att = course.attendance;
        const low = att.totalSessions > 0 && att.percentage < 75;
        return `
          <section class="card">
            <div class="section-head">
              <span class="t-title">نسبة الحضور ${att.percentage}%</span>
              <span class="status-chip ${low ? "danger" : "ok"}">${low ? "أقل من 75%" : "منتظم"}</span>
            </div>
            <div class="bar-track"><div class="bar-fill ${low ? "danger" : "ok"}" style="width:${att.percentage}%;"></div></div>
            <p class="t-sub">حضور ${att.attendedCount} · غياب ${att.absentCount} · إجمالي ${att.totalSessions} جلسة</p>
          </section>

          <section class="section-block">
            <div class="section-head">
              <h2 class="t-section">الجلسات السابقة</h2>
              <button id="hs-print" type="button" class="btn-link">طباعة السجل</button>
            </div>
            ${att.history.length === 0 ? `<div class="card"><p class="t-sub">لا توجد جلسات مسجلة حتى الآن.</p></div>` : `
              <div class="list-card">
                ${att.history.map((h) => `
                  <div class="list-row static">
                    <div class="row-main">
                      <span class="row-line-1">${h.type === "section" ? "سكشن" : "محاضرة"} ${esc(h.number)}</span>
                      <span class="row-line-2">${esc(h.date)}</span>
                    </div>
                    <span class="status-chip ${h.status === "present" ? "ok" : "danger"}">${h.status === "present" ? "حضر" : "غائب"}</span>
                  </div>`).join("")}
              </div>`}
          </section>`;
      })() : ""}
    </main>
    ${bottomNavHtml("courses")}
  `;

  document.getElementById("hs-back").onclick = () => navigate(prevRoute === "course" ? "course" : "home");
  root.querySelectorAll("[data-hc]").forEach((b) => { b.onclick = () => { historyCourseId = b.dataset.hc; renderHistory(); }; });
  const pr = document.getElementById("hs-print");
  if (pr) pr.onclick = () => window.print();
  bindBottomNav(root);
}

function renderNotifications() {
  const root = document.getElementById("app");
  const items = getAllUpdates();
  root.innerHTML = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:center;gap:12px;">
          <button id="nf-back" type="button" class="icon-btn" aria-label="رجوع">${IC.chevRight(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">الإشعارات</h1>
            <p class="t-sub">${items.length} تحديث</p>
          </div>
        </div>
        <button id="nf-read-all" type="button" class="btn-link">تعليم الكل</button>
      </header>

      ${items.length === 0 ? `<div class="card"><p class="t-sub">لا توجد إشعارات حالياً.</p></div>` : `
        <div class="list-card">
          ${items.map((it, idx) => `
            <button type="button" class="list-row nf-row" data-idx="${idx}">
              <div class="row-main">
                <span class="row-line-1">${esc(it.title)}</span>
                <span class="row-line-2">${esc(it.sub)}</span>
              </div>
              <span class="status-chip ${it.status}">${esc(it.tag)}</span>
            </button>`).join("")}
        </div>`}
    </main>
    ${bottomNavHtml("home")}
  `;

  document.getElementById("nf-back").onclick = () => navigate("home");
  document.getElementById("nf-read-all").onclick = () => {
    items.forEach((x) => readNotifs.add(x.id));
    localStorage.setItem("muc_read_notifs", JSON.stringify([...readNotifs]));
    showToast("تم تعليم جميع الإشعارات كمقروءة");
  };
  root.querySelectorAll(".nf-row").forEach((b) => {
    b.onclick = () => {
      const it = items[Number(b.dataset.idx)];
      if (!it) return;
      readNotifs.add(it.id);
      localStorage.setItem("muc_read_notifs", JSON.stringify([...readNotifs]));
      if (it.action) it.action();
    };
  });
  bindBottomNav(root);
}

// =========================================================
// PROCTORED ONLINE QUIZ ENGINE (Clean System UI + Full Anti-Cheat)
// =========================================================
function openQuizPreStart(qMeta, course) {
  const prev = document.getElementById("quiz-modal");
  if (prev) prev.remove();
  const r = qMeta.rules || {};
  const rules = [
    `المدة المحددة ${qMeta.durationMinutes} دقيقة ويُحسب الوقت من السيرفر.`,
    r.oneQuestionMode ? "يظهر سؤال واحد فقط في كل شاشة." : "",
    r.preventBacktrack ? "لا يمكن الرجوع للسؤال السابق بعد الانتقال." : "",
    r.secondsPerQuestion > 0 ? `الوقت المخصص لكل سؤال ${r.secondsPerQuestion} ثانية.` : "",
    r.requireFullscreen ? "يعمل الاختبار في وضع ملء الشاشة." : "",
    r.maxTabSwitches > 0 ? `الحد الأقصى لمخالفات مغادرة الشاشة ${r.maxTabSwitches} ثم تسليم تلقائي.` : "",
    r.preventCopy ? "النسخ والتحديد معطلان مع علامة مائية برقمك الجامعي." : "",
    r.deviceLock ? "المحاولة مقفولة على هذا الجهاز فقط." : ""
  ].filter(Boolean);

  const modal = document.createElement("div");
  modal.id = "quiz-modal";
  modal.className = "modal-page";
  modal.innerHTML = `
    <div class="modal-inner">
      <div class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-screen" style="font-size:20px;">${esc(qMeta.title)}</h1>
          <p class="t-sub">${esc(course.courseName)}</p>
        </div>
        <button id="qp-close" type="button" class="icon-btn" aria-label="إغلاق">${IC.close(20)}</button>
      </div>

      <div class="card">
        <h2 class="t-title">تعليمات الاختبار</h2>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${rules.map((x) => `<p class="t-sub">${esc(x)}</p>`).join("")}
        </div>
        ${r.requiresCode ? `
          <div style="display:flex;flex-direction:column;gap:8px;">
            <label for="qp-code" class="t-label">رمز دخول الاختبار</label>
            <input id="qp-code" class="input" type="text" placeholder="أدخل الرمز" />
          </div>` : ""}
        <div id="qp-err" class="notice-box danger" style="display:none;"></div>
        <button id="qp-start" type="button" class="btn btn-primary btn-full">ابدأ الاختبار</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  document.getElementById("qp-close").onclick = () => modal.remove();
  const startBtn = document.getElementById("qp-start");
  const errBox = document.getElementById("qp-err");

  startBtn.onclick = async () => {
    const codeInp = document.getElementById("qp-code");
    const accessCode = codeInp ? codeInp.value.trim() : "";
    if (r.requiresCode && !accessCode) {
      errBox.style.display = "block";
      errBox.textContent = "أدخل رمز دخول الاختبار أولاً.";
      return;
    }
    startBtn.disabled = true;
    startBtn.textContent = "جاري تجهيز الأسئلة...";
    errBox.style.display = "none";

    let lat, lng;
    if (r.requireGeofence) {
      const g = await requestGeo();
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
        errBox.style.display = "block";
        errBox.textContent = data.error || "تعذر بدء الاختبار";
        startBtn.disabled = false;
        startBtn.textContent = "ابدأ الاختبار";
        return;
      }
      modal.remove();
      launchQuizRunner(data);
    } catch (e) {
      errBox.style.display = "block";
      errBox.textContent = e.message;
      startBtn.disabled = false;
      startBtn.textContent = "ابدأ الاختبار";
    }
  };
}

function launchQuizRunner(startData) {
  const { quiz, remainingSeconds } = startData;
  const st = quiz.settings || {};
  const qs = quiz.questions || [];
  const answers = {};
  let idx = 0;
  let globalSec = Math.max(1, Number(remainingSeconds) || quiz.durationMinutes * 60);
  let qSec = Number(st.secondsPerQuestion) || 0;
  let tabSwitches = 0;
  const violations = [];
  let lastViolMs = 0;
  let submitting = false;

  const modal = document.createElement("div");
  modal.id = "quiz-runner";
  modal.className = "modal-page" + (st.preventCopy ? " quiz-nocopy" : "");
  document.body.appendChild(modal);

  const listeners = [];
  const addSafe = (t, ev, fn) => { t.addEventListener(ev, fn); listeners.push(() => t.removeEventListener(ev, fn)); };
  let timer = null;

  const teardown = () => {
    if (timer) clearInterval(timer);
    listeners.forEach((f) => f());
    if (document.fullscreenElement) try { document.exitFullscreen(); } catch {}
  };

  const submitNow = async (autoSubmitted = false, autoReason = "") => {
    if (submitting) return;
    submitting = true;
    teardown();
    modal.innerHTML = `<div class="modal-inner" style="justify-content:center;text-align:center;"><p class="t-section">جاري تسليم وتصحيح إجاباتك...</p></div>`;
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
      modal.innerHTML = `
        <div class="modal-inner" style="justify-content:center;">
          <div class="card">
            <h2 class="t-section">${result.ok ? "تم تسليم الاختبار بنجاح" : "تنبيه أثناء التسليم"}</h2>
            ${autoReason ? `<p class="t-sub">${esc(autoReason)}</p>` : ""}
            ${result.ok && result.showScore
              ? `<p class="t-screen" style="color:var(--success);">${result.score} / ${result.totalMarks}</p>`
              : `<p class="t-sub">${result.ok ? "تم حفظ إجابتك بنجاح، وستظهر الدرجة عند إعلانها." : esc(result.error || "")}</p>`}
            <button id="qr-done" type="button" class="btn btn-primary btn-full">العودة</button>
          </div>
        </div>`;
      document.getElementById("qr-done").onclick = async () => {
        modal.remove();
        await fetchHub(hubData.student.id).catch(() => {});
        render();
      };
    } catch (e) {
      showToast(e.message, "danger");
      modal.remove();
    }
  };

  const recordViol = (reason) => {
    const now = Date.now();
    if (now - lastViolMs < 1300 || submitting) return;
    lastViolMs = now;
    tabSwitches++;
    violations.push({ at: now, reason });
    const maxT = Number(st.maxTabSwitches) || 0;
    showToast(`مخالفة (${tabSwitches}${maxT ? ` / ${maxT}` : ""}): ${reason}`, "danger");
    if (maxT > 0 && tabSwitches >= maxT) submitNow(true, `تجاوز الحد الأقصى للمخالفات (${maxT})`);
  };

  addSafe(document, "visibilitychange", () => { if (document.hidden) recordViol("مغادرة تبويب الاختبار"); });
  addSafe(window, "blur", () => recordViol("تبديل التطبيق أثناء الاختبار"));
  if (st.requireFullscreen) addSafe(document, "fullscreenchange", () => { if (!document.fullscreenElement && !submitting) recordViol("الخروج من ملء الشاشة"); });
  if (st.preventCopy) for (const ev of ["copy", "cut", "paste", "contextmenu"]) addSafe(modal, ev, (e) => e.preventDefault());

  const wmHtml = st.showWatermark
    ? `<div class="quiz-wm">${Array.from({ length: 18 }, () => `<span>${esc(hubData.student.id)} · ${esc(hubData.student.name)}</span>`).join("")}</div>` : "";
  const letters = ["أ", "ب", "ج", "د", "هـ", "و"];

  const renderQ = () => {
    const q = qs[idx];
    const pct = Math.round(((idx + 1) / Math.max(1, qs.length)) * 100);
    const isLast = idx >= qs.length - 1;

    modal.innerHTML = `
      <div class="modal-inner">
        ${wmHtml}
        <div class="screen-head" style="position:relative;z-index:1;align-items:center;">
          <button id="qr-exit" type="button" class="icon-btn" aria-label="خروج">${IC.close(20)}</button>
          <span class="t-title">سؤال ${idx + 1} من ${qs.length}</span>
          <span id="qr-clock" class="status-chip warn">${formatClock(globalSec)}</span>
        </div>

        <div class="bar-track" style="position:relative;z-index:1;">
          <div class="bar-fill" style="width:${pct}%;"></div>
        </div>

        <div class="card" style="position:relative;z-index:1;">
          <p class="t-label">${esc(quiz.title)}${st.secondsPerQuestion > 0 ? ` · المتبقي للسؤال ${qSec} ث` : ""}</p>
          <h2 class="t-section">${esc(q.text)}</h2>
          <p class="t-label">اختر إجابة واحدة</p>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${q.options.map((o, i) => {
              const picked = answers[q.id] !== undefined && Number(answers[q.id]) === Number(o.idx);
              return `
                <button type="button" class="opt-btn ${picked ? "selected" : ""}" data-oidx="${o.idx}">
                  <span class="opt-badge">${letters[i] || i + 1}</span>
                  <span>${esc(o.text)}</span>
                </button>`;
            }).join("")}
          </div>
        </div>

        <div style="margin-top:auto;position:relative;z-index:1;display:grid;grid-template-columns:${!st.preventBacktrack && idx > 0 ? "1fr 1fr" : "1fr"};gap:8px;">
          ${!st.preventBacktrack && idx > 0 ? `<button id="qr-prev" type="button" class="btn btn-secondary btn-full">السابق</button>` : ""}
          ${isLast
            ? `<button id="qr-submit" type="button" class="btn btn-success btn-full">تسليم الاختبار</button>`
            : `<button id="qr-next" type="button" class="btn btn-primary btn-full">التالي</button>`}
        </div>
      </div>`;

    document.getElementById("qr-exit").onclick = () => { if (confirm("الخروج الآن سيقوم بتسليم إجاباتك الحالية. متأكد؟")) submitNow(false, ""); };
    modal.querySelectorAll(".opt-btn").forEach((b) => { b.onclick = () => { answers[q.id] = Number(b.dataset.oidx); renderQ(); }; });
    const pv = document.getElementById("qr-prev");
    if (pv) pv.onclick = () => { idx--; renderQ(); };
    const nx = document.getElementById("qr-next");
    if (nx) nx.onclick = () => { idx++; if (st.secondsPerQuestion > 0) qSec = Number(st.secondsPerQuestion); renderQ(); };
    const sb = document.getElementById("qr-submit");
    if (sb) sb.onclick = () => { if (confirm(`تأكيد تسليم الاختبار؟ أجبت على ${Object.keys(answers).length} من ${qs.length}.`)) submitNow(false, ""); };
  };

  renderQ();

  timer = setInterval(() => {
    if (submitting) return;
    globalSec--;
    const ck = document.getElementById("qr-clock");
    if (ck) ck.textContent = formatClock(globalSec);
    if (globalSec <= 0) { submitNow(true, "انتهى الوقت المحدد للاختبار"); return; }
    if (st.secondsPerQuestion > 0) {
      qSec--;
      if (qSec <= 0) {
        if (idx < qs.length - 1) { idx++; qSec = Number(st.secondsPerQuestion); renderQ(); }
        else submitNow(true, "انتهى وقت السؤال الأخير");
      }
    }
  }, 1000);
}

// =========================================================
// ROUTER & BOOTSTRAP
// =========================================================
function render() {
  if (!hubData) return renderLogin();
  if (route === "courses") return renderCourses();
  if (route === "course") return renderCourseDetail();
  if (route === "attend") return renderAttendance();
  if (route === "schedule") return renderSchedule();
  if (route === "profile") return renderProfile();
  if (route === "quizzes") return renderQuizzes();
  if (route === "grades") return renderGrades();
  if (route === "history") return renderHistory();
  if (route === "notifications") return renderNotifications();
  return renderHome();
}

async function bootstrap() {
  const params = new URLSearchParams(window.location.search);
  const qSession = params.get("session");
  const qPin = params.get("pin");
  const qPulse = params.get("pulse");

  const locked = getLockedSid();
  if (!locked) return renderLogin();
  try {
    await fetchHub(locked);
    if (qSession && qPin) startAttendanceFlow(null, { sessionId: qSession, pin: qPin, pulse: qPulse || "" });
    else render();
  } catch (e) {
    renderLogin(e.message);
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootstrap);
else bootstrap();
