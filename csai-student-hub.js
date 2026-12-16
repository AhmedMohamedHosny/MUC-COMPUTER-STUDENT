import { CONFIG } from "./config.js";

const API = CONFIG.apiBaseUrl;
const MUC_LAT = 29.8437400;
const MUC_LNG = 31.3613829;
const MUC_RADIUS_M = 450;

// =========================================================
// APP STATE
// =========================================================
let lang = localStorage.getItem("muc_lang") || "ar";
let darkMode = localStorage.getItem("muc_dark") === "1";
let hubData = null;
let route = "home"; // home | courses | course | schedule | profile | notifications | search | quizzes | attendance-history | grades
let prevRoute = "home";
let selectedCourseId = "";
let activeCourseTab = "overview";
let coursesViewMode = "grid"; // grid | list
let coursesFilter = "all"; // all | low | live | quiz
let coursesSort = "name"; // name | attendance
let coursesSearch = "";
let quizzesFilter = "all"; // all | active | upcoming | submitted
let historyCourseId = "";
let scheduleDay = new Date().getDay(); // 0..6
let globalQuery = "";
let recentSearches = JSON.parse(localStorage.getItem("muc_recent_search") || '["تصميم التفاعل","CSAI101","كويز"]');
let readNotifs = new Set(JSON.parse(localStorage.getItem("muc_read_notifs") || "[]"));

// Active QR scanner instance for cleanup
let activeQrScanner = null;

// =========================================================
// I18N DICTIONARY (AR / EN)
// =========================================================
const I18N = {
  ar: {
    appName: "بوابة الطالب",
    appSub: "مقرراتك، حضورك، درجاتك، في مكان واحد.",
    uniSub: "جامعة مايو بالقاهرة · كلية الحاسبات والذكاء الاصطناعي",
    signIn: "تسجيل الدخول",
    signInHint: "استخدم رقم الطالب اللي على الكارنيه.",
    studentId: "رقم الطالب",
    rememberMe: "تذكرني على الجهاز",
    lockedHint: "بيتربط تلقائياً على جهازك لمنع التلاعب في الحضور والكويزات.",
    goodMorning: "صباح الخير",
    goodEvening: "مساء الخير",
    overallAtt: "الحضور الكلي",
    enrolledCourses: "مقررات مسجلة",
    openQuizzes: "كويزات متاحة",
    nextLecture: "المحاضرة القادمة",
    liveNow: "مفتوحة الآن",
    checkInNow: "تسجيل الحضور",
    recordYourAtt: "سجّل حضورك",
    home: "الرئيسية",
    courses: "المقررات",
    attendFab: "حضور",
    schedule: "الجدول",
    profile: "حسابي",
    quizzes: "الكويزات",
    grades: "الدرجات",
    announcements: "إعلانات وتحديثات",
    seeAll: "الكل",
    searchCourses: "ابحث بالكود أو اسم المقرر أو الدكتور",
    filterAll: "الكل",
    filterLow: "عندي نقص حضور",
    filterLive: "مفتوحة الآن",
    filterQuiz: "فيها كويز",
    sortName: "الاسم",
    sortAtt: "الحضور",
    overview: "نظرة عامة",
    latestFiles: "أحدث الملفات",
    historyBtn: "السجل",
    aboveMin: "فوق الحد الأدنى (75%)",
    belowMin: "تحت الحد الأدنى (75%)",
    attHistory: "سجل الحضور",
    present: "حضر",
    absent: "غايب",
    downloadPdf: "تحميل السجل كـ PDF",
    notifications: "الإشعارات",
    markAllRead: "تعليم الكل",
    searchCancel: "إلغاء",
    recentSearch: "آخر بحث",
    filesAndLecs: "ملفات ومحاضرات",
    noItemsTitle: "لسه مفيش ملفات هنا",
    noItemsSub: "الدكتور بينزّل الملفات هنا أول بأول. هتظهرلك فوراً أول ما تترفع.",
    enableNotifs: "فعّل الإشعارات",
    viewOverview: "شوف نظرة عامة بدل كده",
    langLabel: "اللغة",
    darkModeLabel: "الوضع الداكن",
    notifsLabel: "الإشعارات",
    securityLabel: "قفل الجهاز والأمان",
    gradesLabel: "كشف الدرجات الكامل",
    logoutLabel: "تسجيل الخروج",
    enabled: "مفعّل",
    disabled: "مقفول",
    stepOf: (a, b) => `${a} من ${b}`,
    attTitle: "تسجيل الحضور",
    inCampus: "أنت داخل الحرم الجامعي",
    outCampus: "أنت خارج نطاق الحرم الجامعي",
    checkingGeo: "جاري تحديد موقعك الجغرافي...",
    geoTipTitle: "الموقع بيتحدد تلقائياً",
    geoTipBody: "لو طلع إنك بره الحرم، اقفل الـ VPN وجرّب تاني. الحضور متاح داخل نطاق 450 متر من الجامعة.",
    nextPinQr: "التالي: كود الحضور أو QR",
    pinTab: "كود الحضور (PIN)",
    qrTab: "مسح QR بالكاميرا",
    enterPinTitle: "اكتب كود الحضور",
    enterPinSub: "الدكتور بيعرض 6 أرقام على شاشة المحاضرة، والكود بيتغيّر كل 10 ثواني.",
    pinTip: "الكود مش ظاهر؟ اسأل الدكتور يعرضه تاني، أو بدّل لتبويب «مسح QR بالكاميرا» فوق.",
    nextShape: "التالي: تأكيد الشكل",
    enterSixHint: "هيتفعّل الزرار لما تكتب الـ 6 أرقام",
    pickShapeTitle: "اختار الشكل اللي شفته",
    pickShapeSub: "الشكل بيظهر على شاشة المحاضرة 2.5 ثانية وبعدين يختفي. لو فاتك، استنى الدورة الجاية.",
    confirmAtt: "تأكيد الحضور",
    attSuccess: "تم تسجيل حضورك",
    done: "تمام",
    viewAttLog: "شوف سجل الحضور",
    quizActive: "متاح الآن",
    quizDone: "خلص",
    quizUpcoming: "قادم",
    startQuiz: "ابدأ الكويز",
    reviewScore: "درجتك",
    opensSoon: "هيتفتح قريب",
    prevQ: "السابق",
    nextQ: "التالي",
    submitQuiz: "تسليم الكويز",
    chooseOne: "اختار إجابة واحدة",
    flagReview: "علّم السؤال للمراجعة",
    autoSaved: "آخر إجابة بتتحفظ تلقائياً",
    allGrades: "الدرجات"
  },
  en: {
    appName: "Student Portal",
    appSub: "Your courses, attendance, and grades in one place.",
    uniSub: "May University in Cairo · Faculty of Computers & AI",
    signIn: "Sign In",
    signInHint: "Enter the Student ID printed on your university card.",
    studentId: "Student ID",
    rememberMe: "Remember me on this device",
    lockedHint: "Automatically locks to this device to protect attendance & quizzes.",
    goodMorning: "Good morning",
    goodEvening: "Good evening",
    overallAtt: "Attendance",
    enrolledCourses: "Courses",
    openQuizzes: "Open Quizzes",
    nextLecture: "Next / Active Session",
    liveNow: "Live Now",
    checkInNow: "Check In Now",
    recordYourAtt: "Check In",
    home: "Home",
    courses: "Courses",
    attendFab: "Attend",
    schedule: "Schedule",
    profile: "Profile",
    quizzes: "Quizzes",
    grades: "Grades",
    announcements: "Updates & Notices",
    seeAll: "All",
    searchCourses: "Search by code, course name, or doctor",
    filterAll: "All",
    filterLow: "Low Attendance",
    filterLive: "Live Now",
    filterQuiz: "Has Quiz",
    sortName: "Name",
    sortAtt: "Attendance",
    overview: "Overview",
    latestFiles: "Latest Files",
    historyBtn: "History",
    aboveMin: "Above minimum (75%)",
    belowMin: "Below minimum (75%)",
    attHistory: "Attendance History",
    present: "Present",
    absent: "Absent",
    downloadPdf: "Download as PDF",
    notifications: "Notifications",
    markAllRead: "Mark all read",
    searchCancel: "Cancel",
    recentSearch: "Recent searches",
    filesAndLecs: "Files & Lectures",
    noItemsTitle: "No files uploaded yet",
    noItemsSub: "Your instructor will upload course files here. They will appear immediately once posted.",
    enableNotifs: "Enable Notifications",
    viewOverview: "View overview instead",
    langLabel: "Language",
    darkModeLabel: "Dark Mode",
    notifsLabel: "Notifications",
    securityLabel: "Device Lock & Security",
    gradesLabel: "Full Gradebook Report",
    logoutLabel: "Sign Out",
    enabled: "Enabled",
    disabled: "Off",
    stepOf: (a, b) => `${a} of ${b}`,
    attTitle: "Attendance Check-In",
    inCampus: "Inside Campus Boundary",
    outCampus: "Outside Campus Boundary",
    checkingGeo: "Detecting your GPS location...",
    geoTipTitle: "Automatic Location Check",
    geoTipBody: "If shown outside campus, disable VPN and retry. Attendance requires being within 450m of campus.",
    nextPinQr: "Next: PIN Code or QR",
    pinTab: "6-Digit PIN",
    qrTab: "Scan QR Camera",
    enterPinTitle: "Enter Attendance PIN",
    enterPinSub: "Your instructor displays a 6-digit code that rotates every 10 seconds.",
    pinTip: "Can't see the code? Ask your doctor to display it again, or switch to the QR Camera tab above.",
    nextShape: "Next: Visual Shape",
    enterSixHint: "Button activates once all 6 digits are entered",
    pickShapeTitle: "Select the Shape You Saw",
    pickShapeSub: "The shape flashes on the lecture screen for 2.5 seconds. Wait for the next pulse if you missed it.",
    confirmAtt: "Confirm Attendance",
    attSuccess: "Attendance Recorded!",
    done: "Done",
    viewAttLog: "View Attendance Log",
    quizActive: "Open Now",
    quizDone: "Completed",
    quizUpcoming: "Upcoming",
    startQuiz: "Start Quiz",
    reviewScore: "Score",
    opensSoon: "Opens Soon",
    prevQ: "Previous",
    nextQ: "Next",
    submitQuiz: "Submit Quiz",
    chooseOne: "Select one answer",
    flagReview: "Flag question for review",
    autoSaved: "Answers are saved automatically",
    allGrades: "Grades"
  }
};

function t(key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.ar[key] || key;
}

function applyThemeAndLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.body.classList.toggle("dark", darkMode);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", darkMode ? "#31080D" : "#9B1B26");
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toast(msg, type = "ok") {
  const old = document.getElementById("muc-toast-bar");
  if (old) old.remove();
  const el = document.createElement("div");
  el.id = "muc-toast-bar";
  el.className = "toast-bar";
  el.style.background = type === "err" ? "#B91C1C" : type === "info" ? "#0369A1" : "#0E9F6E";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .25s"; setTimeout(() => el.remove(), 260); }, 3200);
}

// =========================================================
// SVG ICONS & PATTERNS
// =========================================================
const IC = {
  home: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"/></svg>`,
  courses: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/></svg>`,
  bolt: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  calendar: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>`,
  user: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/></svg>`,
  bell: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  quiz: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>`,
  chart: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>`,
  search: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>`,
  filter: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>`,
  back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
  close: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  file: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`,
  download: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  globe: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`,
  moon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  logout: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  grid: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  list: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>`,
  qr: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3"/></svg>`,
  pin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 12h.01M12 12h.01M17 12h.01"/></svg>`,
  trophy: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4M6 4h12v6a6 6 0 0 1-12 0V4zM12 16v4M8 20h8"/></svg>`,
  warn: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  info: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  check: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
};

const COURSE_THEMES = [
  { bg: "linear-gradient(145deg,#9B1B26,#6F111A)", solid: "#9B1B26", pat: "rings" },
  { bg: "linear-gradient(145deg,#0B75C2,#07528B)", solid: "#0B75C2", pat: "waves" },
  { bg: "linear-gradient(145deg,#0E7C7B,#095958)", solid: "#0E7C7B", pat: "grid" },
  { bg: "linear-gradient(145deg,#6D41B8,#4B2888)", solid: "#6D41B8", pat: "dots" },
  { bg: "linear-gradient(145deg,#7A2454,#501436)", solid: "#7A2454", pat: "rings" },
  { bg: "linear-gradient(145deg,#B45309,#7C2D12)", solid: "#B45309", pat: "waves" }
];

function getCourseTheme(seed) {
  let h = 0;
  for (let i = 0; i < String(seed).length; i++) h = (h * 31 + String(seed).charCodeAt(i)) >>> 0;
  return COURSE_THEMES[h % COURSE_THEMES.length];
}

function patternSvg(pat) {
  if (pat === "rings") {
    return `<svg class="c-banner-svg" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#fff" stroke-width="2"><circle cx="40" cy="30" r="24"/><circle cx="40" cy="30" r="12"/><circle cx="145" cy="70" r="30"/><circle cx="145" cy="70" r="15"/></g></svg>`;
  }
  if (pat === "grid") {
    return `<svg class="c-banner-svg" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><g stroke="#fff" stroke-width="1"><path d="M0 25h200M0 50h200M0 75h200M40 0v100M80 0v100M120 0v100M160 0v100"/></g></svg>`;
  }
  if (pat === "dots") {
    return `<svg class="c-banner-svg" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><g fill="#fff">${[20,60,100,140,180].map((x) => [20,50,80].map((y) => `<circle cx="${x}" cy="${y}" r="3.5"/>`).join("")).join("")}</g></svg>`;
  }
  return `<svg class="c-banner-svg" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><path d="M0 100 A100 100 0 0 1 100 0M60 100 A100 100 0 0 1 160 0M120 100 A100 100 0 0 1 200 20" fill="none" stroke="#fff" stroke-width="2"/></svg>`;
}

const PULSES = [
  { id: "green_triangle", ar: "مثلث أخضر", en: "Green Triangle", svg: `<svg viewBox="0 0 64 64" width="54" height="54"><polygon points="32,8 58,54 6,54" fill="#0E9F6E"/></svg>` },
  { id: "blue_circle", ar: "دايرة زرقا", en: "Blue Circle", svg: `<svg viewBox="0 0 64 64" width="54" height="54"><circle cx="32" cy="32" r="24" fill="#0077C8"/></svg>` },
  { id: "yellow_star", ar: "نجمة صفرا", en: "Yellow Star", svg: `<svg viewBox="0 0 64 64" width="54" height="54"><polygon points="32,6 40,24 59,26 44,39 48,58 32,48 16,58 20,39 5,26 24,24" fill="#B4760A"/></svg>` },
  { id: "red_square", ar: "مربع أحمر", en: "Red Square", svg: `<svg viewBox="0 0 64 64" width="54" height="54"><rect x="10" y="10" width="44" height="44" rx="11" fill="#9B1B26"/></svg>` }
];

// =========================================================
// HELPERS & API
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
    if (!("geolocation" in navigator)) return resolve({ ok: false, reason: lang === "ar" ? "المتصفح لا يدعم GPS" : "Browser lacks GPS support" });
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; resolve({ ok: false, reason: lang === "ar" ? "انتهت مهلة تحديد الموقع" : "GPS timed out" }); } }, 8000);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (done) return; done = true; clearTimeout(timer);
        const dist = Math.round(haversineMeters(pos.coords.latitude, pos.coords.longitude, MUC_LAT, MUC_LNG));
        resolve({
          ok: true,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
          distance: dist,
          inside: dist <= MUC_RADIUS_M
        });
      },
      (err) => {
        if (done) return; done = true; clearTimeout(timer);
        resolve({
          ok: false,
          reason: err.code === 1
            ? (lang === "ar" ? "يرجى السماح بالوصول للموقع الجغرافي" : "Please allow GPS permission")
            : (lang === "ar" ? "تعذر التقاط إشارة GPS بدقة" : "Unable to get accurate GPS fix")
        });
      },
      { enableHighAccuracy: true, timeout: 7500, maximumAge: 0 }
    );
  });
}

function fmtShortDate(ms) {
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { day: "numeric", month: "short" });
  } catch { return ""; }
}

function fmtDateTime(ms) {
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleString(lang === "ar" ? "ar-EG" : "en-US", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function getInitial(name) {
  return String(name || "ط").trim().charAt(0).toUpperCase();
}

function getTodayLabel() {
  try {
    return new Date().toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { weekday: "long", day: "numeric", month: "long" });
  } catch { return ""; }
}

function computeStats() {
  const courses = (hubData && hubData.courses) || [];
  let totalSes = 0, totalAtt = 0, openQz = 0, doneQz = 0;
  for (const c of courses) {
    totalSes += (c.attendance && c.attendance.totalSessions) || 0;
    totalAtt += (c.attendance && c.attendance.attendedCount) || 0;
    for (const q of c.quizzes || []) {
      if (q.status === "active") openQz++;
      if (q.status === "submitted") doneQz++;
    }
  }
  const overallPct = totalSes > 0 ? Math.round((totalAtt / totalSes) * 100) : 100;
  return { count: courses.length, overallPct, openQz, doneQz };
}

function buildNotifications() {
  const items = [];
  const courses = (hubData && hubData.courses) || [];
  for (const c of courses) {
    if (c.attendance && c.attendance.activeSession) {
      items.push({
        id: `live_${c.id}_${c.attendance.activeSession.sessionId}`,
        group: "today",
        type: "live",
        title: lang === "ar" ? `محاضرة مفتوحة الآن · ${c.courseCode}` : `Live Session Open · ${c.courseCode}`,
        body: lang === "ar" ? `${c.courseName} — اضغط لتسجيل حضورك الآن.` : `${c.courseName} — Tap to check in now.`,
        time: lang === "ar" ? "الآن" : "Now",
        action: () => openAttendanceWizard(c)
      });
    }
    for (const q of c.quizzes || []) {
      if (q.status === "active") {
        items.push({
          id: `qopen_${q.id}`,
          group: "today",
          type: "quiz",
          title: lang === "ar" ? `كويز متاح: ${q.title}` : `Quiz Open: ${q.title}`,
          body: `${c.courseName} · ${q.questionsCount} ${lang === "ar" ? "سؤال" : "Q"} · ${q.durationMinutes} ${lang === "ar" ? "دقيقة" : "min"}`,
          time: fmtShortDate(q.startsAt || Date.now()),
          action: () => openQuizPreStart(q, c)
        });
      } else if (q.submission && q.submission.showScore) {
        items.push({
          id: `qgrade_${q.id}`,
          group: "today",
          type: "grade",
          title: lang === "ar" ? `نتيجة ${q.title} · ${c.courseCode}` : `Grade Released: ${q.title}`,
          body: lang === "ar" ? `درجتك ${q.submission.score} من ${q.submission.totalMarks}. راجع صفحة المقرر.` : `Score: ${q.submission.score} / ${q.submission.totalMarks}.`,
          time: fmtShortDate(q.submission.submittedAt),
          action: () => navigateCourse(c.id, "grades")
        });
      }
    }
    if (c.attendance && c.attendance.totalSessions > 0 && c.attendance.percentage < 75) {
      items.push({
        id: `lowatt_${c.id}`,
        group: "earlier",
        type: "warn",
        title: lang === "ar" ? `حضورك في ${c.courseCode} وصل ${c.attendance.percentage}%` : `Attendance in ${c.courseCode} is ${c.attendance.percentage}%`,
        body: lang === "ar" ? "محتاج تحضر المحاضرات الجاية عشان توصل للحد الأدنى (75%)." : "Attend upcoming sessions to stay above the 75% requirement.",
        time: lang === "ar" ? "تنبيه" : "Alert",
        action: () => { historyCourseId = c.id; goTo("attendance-history"); }
      });
    }
    for (const m of (c.materials || []).slice(0, 2)) {
      items.push({
        id: `mat_${m.id}`,
        group: "earlier",
        type: "file",
        title: `${m.title} · ${c.courseCode}`,
        body: c.courseName,
        time: fmtShortDate(m.createdAt),
        action: () => window.open(m.fileUrl, "_blank", "noopener")
      });
    }
  }
  return items;
}

async function fetchHub(studentId) {
  const res = await fetch(`${API}/api/student/hub/${encodeURIComponent(studentId)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || (lang === "ar" ? "الرقم الجامعي غير مسجل في المنظومة." : "Student ID not found."));
  hubData = data;
  localStorage.setItem("muc_csai_locked_sid", studentId);
  localStorage.setItem("muc_student_id", studentId);
  return data;
}

function goTo(nextRoute) {
  prevRoute = route;
  route = nextRoute;
  renderApp();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function navigateCourse(cid, tab = "overview") {
  selectedCourseId = cid;
  activeCourseTab = tab;
  goTo("course");
}

function circularRingSvg(pct, color) {
  const r = 32;
  const circ = 2 * Math.PI * r;
  const off = circ * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return `
    <div class="ring-wrap">
      <svg viewBox="0 0 76 76">
        <circle cx="38" cy="38" r="${r}" fill="none" stroke="var(--surface-alt)" stroke-width="6.5"/>
        <circle cx="38" cy="38" r="${r}" fill="none" stroke="${color}" stroke-width="6.5" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
      </svg>
      <div class="ring-val" style="color:${color};">${pct}%</div>
    </div>`;
}

// =========================================================
// BOTTOM NAV BAR
// =========================================================
function renderBottomNav(activeKey) {
  return `
    <nav class="bottom-nav">
      <button type="button" class="bnav-btn ${activeKey === "home" ? "active" : ""}" data-bnav="home">
        ${IC.home}<span>${t("home")}</span>
      </button>
      <button type="button" class="bnav-btn ${activeKey === "courses" ? "active" : ""}" data-bnav="courses">
        ${IC.courses}<span>${t("courses")}</span>
      </button>
      <div class="bnav-fab-slot">
        <button type="button" id="bnav-attend-fab" class="bnav-fab" aria-label="${t("checkInNow")}">
          ${IC.bolt}<span>${t("attendFab")}</span>
        </button>
      </div>
      <button type="button" class="bnav-btn ${activeKey === "schedule" ? "active" : ""}" data-bnav="schedule">
        ${IC.calendar}<span>${t("schedule")}</span>
      </button>
      <button type="button" class="bnav-btn ${activeKey === "profile" ? "active" : ""}" data-bnav="profile">
        ${IC.user}<span>${t("profile")}</span>
      </button>
    </nav>`;
}

function bindBottomNav(root) {
  root.querySelectorAll("[data-bnav]").forEach((b) => {
    b.onclick = () => goTo(b.dataset.bnav);
  });
  const fab = root.querySelector("#bnav-attend-fab");
  if (fab) fab.onclick = () => openAttendanceWizard(null);
}

// =========================================================
// SCREEN 1: LOGIN (Exact Figma Match)
// =========================================================
function renderLoginScreen(errMsg = "") {
  const root = document.getElementById("muc-mobile-app");
  root.innerHTML = `
    <div class="wave-hero login-hero">
      <div style="display:flex;justify-content:flex-end;">
        <button id="login-lang-btn" type="button" class="lang-pill">${IC.globe}<span>${lang === "ar" ? "EN" : "عربي"}</span></button>
      </div>
      <div class="login-logo-box"><img src="./logo.png" alt="MUC Logo" /></div>
      <div style="font-size:15px;font-weight:800;letter-spacing:0.3px;">May University in Cairo</div>
      <div style="font-size:12px;opacity:0.86;margin-top:3px;">${t("uniSub")}</div>
      <h1 style="margin:18px 0 6px;font-size:32px;font-weight:900;">${t("appName")}</h1>
      <div style="font-size:13.5px;opacity:0.9;">${t("appSub")}</div>
    </div>

    <div class="login-sheet">
      <h2 style="margin:0 0 4px;font-size:23px;font-weight:900;color:var(--text);">${t("signIn")}</h2>
      <p style="margin:0 0 22px;font-size:13.5px;color:var(--muted);">${t("signInHint")}</p>

      <div style="margin-bottom:14px;">
        <label class="field-label">${t("studentId")}</label>
        <div class="input-shell">
          <span style="color:var(--muted);display:flex;">${IC.user}</span>
          <input id="login-sid-inp" type="text" inputmode="numeric" placeholder="25120905" dir="ltr" style="text-align:${lang === "ar" ? "left" : "left"};" />
          <span id="login-sid-ok" style="color:var(--ok);display:none;">${IC.check}</span>
        </div>
      </div>

      <div style="background:var(--surface-alt);border:1px solid var(--border);border-radius:12px;padding:10px 12px;font-size:12px;color:var(--text-sub);display:flex;align-items:center;gap:8px;margin-bottom:16px;">
        <span style="color:var(--crimson);display:flex;">${IC.shield}</span>
        <span>${t("lockedHint")}</span>
      </div>

      <label style="display:flex;align-items:center;gap:9px;margin-bottom:20px;cursor:pointer;font-size:13.5px;font-weight:700;color:var(--text);">
        <input id="login-rem" type="checkbox" checked style="width:19px;height:19px;accent-color:var(--crimson);border-radius:5px;" />
        <span>${t("rememberMe")}</span>
      </label>

      ${errMsg ? `<div style="background:var(--danger-soft);color:var(--danger);padding:10px 12px;border-radius:12px;font-size:13px;font-weight:800;margin-bottom:14px;">⚠️ ${esc(errMsg)}</div>` : ""}

      <button id="login-go-btn" type="button" class="btn-crimson">
        <span>${t("signIn")}</span>
        <span style="display:flex;transform:${lang === "ar" ? "rotate(180deg)" : "none"};">${IC.back}</span>
      </button>

      <div style="margin-top:auto;padding-top:26px;text-align:center;font-size:11.5px;font-weight:700;color:var(--muted);">
        Faculty of Engineering · May University in Cairo
      </div>
    </div>
  `;

  document.getElementById("login-lang-btn").onclick = () => {
    lang = lang === "ar" ? "en" : "ar";
    localStorage.setItem("muc_lang", lang);
    applyThemeAndLang();
    renderLoginScreen(errMsg);
  };

  const inp = document.getElementById("login-sid-inp");
  const okIc = document.getElementById("login-sid-ok");
  const btn = document.getElementById("login-go-btn");

  inp.oninput = () => {
    const clean = inp.value.replace(/\D/g, "");
    if (clean !== inp.value) inp.value = clean;
    okIc.style.display = /^\d{5,12}$/.test(clean) ? "flex" : "none";
  };

  const submit = async () => {
    const sid = (inp.value || "").replace(/\D/g, "").trim();
    if (!/^\d{5,12}$/.test(sid)) return renderLoginScreen(lang === "ar" ? "اكتب رقم جامعي صحيح (أرقام فقط)." : "Enter a valid numeric Student ID.");
    btn.disabled = true;
    btn.textContent = lang === "ar" ? "جاري التحقق..." : "Verifying...";
    try {
      await fetchHub(sid);
      route = "home";
      renderApp();
    } catch (e) {
      renderLoginScreen(e.message);
    }
  };
  btn.onclick = submit;
  inp.onkeydown = (e) => { if (e.key === "Enter") submit(); };
  setTimeout(() => inp.focus(), 100);
}

// =========================================================
// SCREEN 2: HOME (Exact Figma Match — NO GPA!)
// =========================================================
function renderHomeScreen() {
  const root = document.getElementById("muc-mobile-app");
  const { student, courses } = hubData;
  const stats = computeStats();
  const notifs = buildNotifications();
  const hasUnread = notifs.some((n) => !readNotifs.has(n.id));
  const hour = new Date().getHours();
  const greeting = hour < 15 ? t("goodMorning") : t("goodEvening");

  const liveCourse = courses.find((c) => c.attendance && c.attendance.activeSession);
  const featured = liveCourse || courses[0] || null;
  const isLive = Boolean(liveCourse);

  root.innerHTML = `
    <div class="wave-hero home-hero">
      <div class="home-top-row">
        <div class="home-user-block">
          <div class="avatar-sq" id="home-avatar-go" style="cursor:pointer;">${esc(getInitial(student.name))}</div>
          <div>
            <div style="font-size:12px;opacity:0.85;">${greeting}</div>
            <div style="font-size:19px;font-weight:900;line-height:1.25;">${esc(student.name)}</div>
            <div style="font-size:11.5px;opacity:0.82;margin-top:2px;">${esc(getTodayLabel())}${student.academicYear ? ` · ${esc(student.academicYear)}` : ""}</div>
          </div>
        </div>
        <button id="home-bell-btn" type="button" class="bell-btn" aria-label="${t("notifications")}">
          ${IC.bell}
          ${hasUnread ? `<span class="bell-dot"></span>` : ""}
        </button>
      </div>

      <div class="hero-stats">
        <div class="hero-stat-item">
          <div class="hero-stat-val">${stats.overallPct}%</div>
          <div class="hero-stat-lbl">${t("overallAtt")}</div>
        </div>
        <div class="hero-stat-item">
          <div class="hero-stat-val">${stats.count}</div>
          <div class="hero-stat-lbl">${t("enrolledCourses")}</div>
        </div>
        <div class="hero-stat-item">
          <div class="hero-stat-val">${stats.openQz}</div>
          <div class="hero-stat-lbl">${t("openQuizzes")}</div>
        </div>
      </div>
    </div>

    <div class="screen-body">
      <div class="overlap-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:12px;font-weight:700;color:var(--muted);">${isLive ? t("liveNow") : t("nextLecture")}</span>
          ${isLive
            ? `<span class="pill pill-ok">● ${t("liveNow")}</span>`
            : `<span class="pill pill-warn">${featured ? esc(featured.courseCode) : "MUC"}</span>`}
        </div>
        ${featured ? `
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            <span class="pill pill-blue">${esc(featured.courseCode)}</span>
            <div style="font-size:16.5px;font-weight:900;color:var(--text);">${esc(featured.courseName)}</div>
          </div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:14px;">
            ${esc(featured.doctorName)} · ${t("overallAtt")}: <b style="color:${featured.attendance.percentage >= 75 ? "var(--ok)" : "var(--crimson)"};">${featured.attendance.percentage}%</b>
          </div>` : `
          <div style="font-size:14px;font-weight:700;color:var(--muted);margin-bottom:14px;">${lang === "ar" ? "لا توجد مقررات مسجلة بعد" : "No courses enrolled yet"}</div>`}
        <button id="home-checkin-btn" type="button" class="btn-crimson" style="height:48px;">
          ${IC.bolt}<span>${t("checkInNow")}</span>
        </button>
      </div>

      <div class="quick-grid">
        <button type="button" class="quick-tile" id="qt-attend">
          <div class="quick-ic">${IC.bolt}</div><span>${t("checkInNow")}</span>
        </button>
        <button type="button" class="quick-tile" id="qt-sched">
          <div class="quick-ic">${IC.calendar}</div><span>${t("schedule")}</span>
        </button>
        <button type="button" class="quick-tile" id="qt-quiz">
          <div class="quick-ic">${IC.quiz}</div><span>${t("quizzes")}</span>
        </button>
        <button type="button" class="quick-tile" id="qt-grades">
          <div class="quick-ic">${IC.chart}</div><span>${t("grades")}</span>
        </button>
      </div>

      <div class="sec-row">
        <h3 class="sec-title">${t("announcements")}</h3>
        <button id="home-all-notifs" type="button" class="sec-link">${t("seeAll")}</button>
      </div>

      <div style="display:grid;gap:10px;">
        ${notifs.length === 0 ? `
          <div class="card" style="text-align:center;color:var(--muted);font-size:13px;font-weight:700;padding:24px;">
            ${lang === "ar" ? "لا توجد تحديثات جديدة حالياً." : "You're all caught up!"}
          </div>` : notifs.slice(0, 4).map((n, idx) => {
            const icStyle = n.type === "grade" ? "background:var(--blue-soft);color:var(--blue);"
              : n.type === "live" ? "background:var(--ok-soft);color:var(--ok);"
              : n.type === "quiz" ? "background:var(--warn-soft);color:var(--warn);"
              : "background:var(--crimson-soft);color:var(--crimson);";
            const icSvg = n.type === "grade" ? IC.trophy : n.type === "live" ? IC.bolt : n.type === "quiz" ? IC.quiz : n.type === "warn" ? IC.warn : IC.file;
            return `
              <div class="feed-card home-notif-item" data-nidx="${idx}">
                <div class="feed-ic" style="${icStyle}">${icSvg}</div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:14px;font-weight:800;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(n.title)}</div>
                  <div style="font-size:12px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(n.body)}</div>
                  <div style="font-size:11px;color:var(--muted);margin-top:3px;">${esc(n.time)}</div>
                </div>
              </div>`;
          }).join("")}
      </div>
    </div>

    ${renderBottomNav("home")}
  `;

  document.getElementById("home-avatar-go").onclick = () => goTo("profile");
  document.getElementById("home-bell-btn").onclick = () => goTo("notifications");
  document.getElementById("home-all-notifs").onclick = () => goTo("notifications");
  document.getElementById("home-checkin-btn").onclick = () => openAttendanceWizard(liveCourse || null);
  document.getElementById("qt-attend").onclick = () => openAttendanceWizard(liveCourse || null);
  document.getElementById("qt-sched").onclick = () => goTo("schedule");
  document.getElementById("qt-quiz").onclick = () => goTo("quizzes");
  document.getElementById("qt-grades").onclick = () => goTo("grades");
  root.querySelectorAll(".home-notif-item").forEach((el) => {
    el.onclick = () => { const n = notifs[Number(el.dataset.nidx)]; if (n && n.action) n.action(); };
  });
  bindBottomNav(root);
}

// =========================================================
// SCREEN 3: COURSES (Grid & List — Exact Figma Match)
// =========================================================
function renderCoursesScreen() {
  const root = document.getElementById("muc-mobile-app");
  const all = (hubData && hubData.courses) || [];
  const q = coursesSearch.trim().toLowerCase();

  let list = all.filter((c) => {
    if (coursesFilter === "low" && !(c.attendance.totalSessions > 0 && c.attendance.percentage < 75)) return false;
    if (coursesFilter === "live" && !(c.attendance && c.attendance.activeSession)) return false;
    if (coursesFilter === "quiz" && !c.quizzes.some((qz) => qz.status === "active")) return false;
    if (q && !(String(c.courseName).toLowerCase().includes(q) || String(c.courseCode).toLowerCase().includes(q) || String(c.doctorName).toLowerCase().includes(q))) return false;
    return true;
  });

  if (coursesSort === "name") list.sort((a, b) => String(a.courseName).localeCompare(String(b.courseName)));
  else list.sort((a, b) => a.attendance.percentage - b.attendance.percentage);

  root.innerHTML = `
    <div style="background:var(--surface);padding:18px 16px 14px;border-bottom:1px solid var(--border);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <div>
          <h1 style="margin:0;font-size:24px;font-weight:900;color:var(--text);">${t("courses")}</h1>
          <div style="font-size:12.5px;color:var(--muted);font-weight:600;">${all.length} ${t("courses")} · ${esc(hubData.student.academicYear || "2026")}</div>
        </div>
        <button id="courses-global-search" type="button" class="sq-btn" title="${t("searchCourses")}">${IC.filter}</button>
      </div>

      <div class="input-shell" style="height:44px;border-radius:14px;margin-bottom:12px;">
        <span style="color:var(--muted);display:flex;">${IC.search}</span>
        <input id="c-search-inp" type="text" value="${esc(coursesSearch)}" placeholder="${t("searchCourses")}" style="font-size:13.5px;font-weight:600;" />
      </div>

      <div class="chips-row">
        <button type="button" class="chip ${coursesFilter === "all" ? "active" : ""}" data-cf="all">${t("filterAll")}</button>
        <button type="button" class="chip ${coursesFilter === "low" ? "active" : ""}" data-cf="low">${t("filterLow")}</button>
        <button type="button" class="chip ${coursesFilter === "live" ? "active" : ""}" data-cf="live">${t("filterLive")}</button>
        <button type="button" class="chip ${coursesFilter === "quiz" ? "active" : ""}" data-cf="quiz">${t("filterQuiz")}</button>
      </div>
    </div>

    <div class="screen-body" style="padding-top:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div style="font-size:12.5px;font-weight:700;color:var(--muted);">${list.length} ${t("courses")}</div>
        <div style="display:flex;align-items:center;gap:8px;">
          <select id="c-sort-sel" style="height:34px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text);padding:0 10px;font-family:inherit;font-size:12px;font-weight:700;">
            <option value="name" ${coursesSort === "name" ? "selected" : ""}>${t("sortName")}</option>
            <option value="attendance" ${coursesSort === "attendance" ? "selected" : ""}>${t("sortAtt")}</option>
          </select>
          <div style="display:flex;background:var(--surface);border:1px solid var(--border);border-radius:10px;overflow:hidden;">
            <button id="c-view-grid" type="button" style="width:36px;height:32px;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;background:${coursesViewMode === "grid" ? "var(--text)" : "transparent"};color:${coursesViewMode === "grid" ? "var(--surface)" : "var(--muted)"};">${IC.grid}</button>
            <button id="c-view-list" type="button" style="width:36px;height:32px;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;background:${coursesViewMode === "list" ? "var(--text)" : "transparent"};color:${coursesViewMode === "list" ? "var(--surface)" : "var(--muted)"};">${IC.list}</button>
          </div>
        </div>
      </div>

      ${list.length === 0 ? `
        <div class="card" style="text-align:center;padding:38px 18px;color:var(--muted);font-weight:700;">
          ${lang === "ar" ? "لا توجد مقررات مطابقة للبحث." : "No courses match your filter."}
        </div>` : coursesViewMode === "grid" ? `
        <div class="courses-grid">
          ${list.map((c) => {
            const th = getCourseTheme(c.id + c.courseCode);
            const pct = c.attendance.percentage;
            const barColor = pct >= 75 ? "var(--ok)" : "var(--crimson)";
            return `
              <div class="c-grid-card open-c" data-cid="${esc(c.id)}">
                <div class="c-banner" style="background:${th.bg};">
                  ${patternSvg(th.pat)}
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:12px;font-weight:900;letter-spacing:0.4px;">${esc(c.courseCode)}</span>
                    ${c.attendance.activeSession ? `<span style="width:9px;height:9px;border-radius:50%;background:#4ADE80;box-shadow:0 0 0 3px rgba(74,222,128,0.35);"></span>` : ""}
                  </div>
                  <div style="font-size:11px;opacity:0.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.doctorName)}</div>
                </div>
                <div style="font-size:13.5px;font-weight:900;color:var(--text);line-height:1.35;min-height:36px;">${esc(c.courseName)}</div>
                <div style="font-size:11px;color:var(--muted);">${c.materials.length} ${lang === "ar" ? "ملف" : "files"} · ${c.quizzes.length} ${t("quizzes")}</div>
                <div class="prog-track"><div class="prog-fill" style="width:${pct}%;background:${barColor};"></div></div>
                <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;">
                  <span style="color:var(--muted);">${t("attendFab")}</span>
                  <span style="color:${barColor};">${pct}%</span>
                </div>
              </div>`;
          }).join("")}
        </div>` : `
        <div style="display:grid;gap:10px;">
          ${list.map((c) => {
            const th = getCourseTheme(c.id + c.courseCode);
            const pct = c.attendance.percentage;
            const barColor = pct >= 75 ? "var(--ok)" : "var(--crimson)";
            return `
              <div class="c-list-card open-c" data-cid="${esc(c.id)}">
                <div class="c-list-thumb" style="background:${th.bg};">
                  ${patternSvg(th.pat)}<span style="position:relative;z-index:1;">${esc(c.courseCode)}</span>
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:14.5px;font-weight:900;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.courseName)}</div>
                  <div style="font-size:11.5px;color:var(--muted);margin:2px 0 7px;">${esc(c.doctorName)} · ${esc(c.courseCode)}</div>
                  <div class="prog-track"><div class="prog-fill" style="width:${pct}%;background:${barColor};"></div></div>
                  <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;margin-top:4px;">
                    <span style="color:var(--muted);">${t("attendFab")} (${c.attendance.attendedCount}/${c.attendance.totalSessions})</span>
                    <span style="color:${barColor};">${pct}%</span>
                  </div>
                </div>
                <span style="color:var(--muted);display:flex;transform:${lang === "ar" ? "rotate(180deg)" : "none"};">${IC.back}</span>
              </div>`;
          }).join("")}
        </div>`}
    </div>

    ${renderBottomNav("courses")}
  `;

  document.getElementById("courses-global-search").onclick = () => goTo("search");
  const sInp = document.getElementById("c-search-inp");
  sInp.oninput = (e) => { coursesSearch = e.target.value; renderCoursesScreen(); const x = document.getElementById("c-search-inp"); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } };
  root.querySelectorAll("[data-cf]").forEach((b) => b.onclick = () => { coursesFilter = b.dataset.cf; renderCoursesScreen(); });
  document.getElementById("c-sort-sel").onchange = (e) => { coursesSort = e.target.value; renderCoursesScreen(); };
  document.getElementById("c-view-grid").onclick = () => { coursesViewMode = "grid"; renderCoursesScreen(); };
  document.getElementById("c-view-list").onclick = () => { coursesViewMode = "list"; renderCoursesScreen(); };
  root.querySelectorAll(".open-c").forEach((el) => el.onclick = () => navigateCourse(el.dataset.cid, "overview"));
  bindBottomNav(root);
}

// =========================================================
// SCREEN 4: COURSE DETAIL (Exact Figma Match + Dynamic Doctor Sections)
// =========================================================
function getCourseSections(course) {
  const secs = Array.isArray(course.sections) && course.sections.length
    ? course.sections
    : [
        { id: "lectures", title: lang === "ar" ? "المحاضرات" : "Lectures", sectionType: "lectures" },
        { id: "sheets", title: lang === "ar" ? "الشيتات" : "Sheets", sectionType: "sheets" },
        { id: "assignments", title: lang === "ar" ? "الواجبات" : "Assignments", sectionType: "assignments" },
        { id: "quizzes", title: t("quizzes"), sectionType: "quizzes" }
      ];
  return secs;
}

function getItemsForSection(course, sec) {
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

function renderCourseDetailScreen() {
  const root = document.getElementById("muc-mobile-app");
  const course = (hubData.courses || []).find((c) => c.id === selectedCourseId);
  if (!course) return goTo("courses");

  const th = getCourseTheme(course.id + course.courseCode);
  const att = course.attendance;
  const ringColor = att.percentage >= 75 ? "var(--ok)" : "var(--crimson)";
  const sections = getCourseSections(course);

  const tabs = [
    { key: "overview", label: t("overview") },
    ...sections.filter((s) => s.sectionType !== "general").map((s) => ({
      key: `sec:${s.id}`,
      label: s.sectionType === "quizzes" ? t("quizzes") : s.title,
      sec: s
    })),
    { key: "grades", label: t("grades") }
  ];

  let bodyHtml = "";

  if (activeCourseTab === "overview") {
    const latestFiles = (course.materials || []).slice(0, 4);
    bodyHtml = `
      <div style="display:grid;gap:14px;padding-top:16px;">
        <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div style="display:flex;align-items:center;gap:11px;min-width:0;">
            <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.calendar}</div>
            <div style="min-width:0;">
              <div style="font-size:11.5px;color:var(--muted);font-weight:700;">${att.activeSession ? t("liveNow") : t("nextLecture")}</div>
              <div style="font-size:14.5px;font-weight:900;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(course.courseName)}</div>
              <div style="font-size:11.5px;color:var(--muted);">${esc(course.doctorName)}</div>
            </div>
          </div>
          <button id="cd-checkin-btn" type="button" class="btn-crimson" style="width:auto;height:40px;padding:0 16px;font-size:13px;border-radius:12px;flex-shrink:0;">
            ${t("recordYourAtt")}
          </button>
        </div>

        <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div style="display:flex;align-items:center;gap:14px;">
            ${circularRingSvg(att.percentage, ringColor)}
            <div>
              <div style="font-size:15.5px;font-weight:900;color:var(--text);">${t("attendFab")}</div>
              <div style="font-size:12.5px;color:var(--muted);margin-top:2px;">${att.attendedCount} ${lang === "ar" ? "من" : "of"} ${att.totalSessions} ${lang === "ar" ? "محاضرة" : "sessions"}</div>
              <div style="font-size:12px;font-weight:800;color:${ringColor};margin-top:3px;">${att.percentage >= 75 ? t("aboveMin") : t("belowMin")}</div>
            </div>
          </div>
          <button id="cd-history-btn" type="button" class="btn-outline" style="width:auto;height:38px;padding:0 16px;font-size:12.5px;border-radius:11px;">
            ${t("historyBtn")}
          </button>
        </div>

        <div class="sec-row" style="margin:6px 0 0;">
          <h3 class="sec-title">${t("latestFiles")}</h3>
          ${sections.find((s) => s.sectionType !== "quizzes" && s.sectionType !== "general")
            ? `<button id="cd-all-files" type="button" class="sec-link">${t("seeAll")}</button>` : ""}
        </div>

        ${latestFiles.length === 0 ? `
          <div class="card" style="text-align:center;padding:24px;color:var(--muted);font-size:13px;font-weight:700;">
            ${t("noItemsTitle")}
          </div>` : latestFiles.map((m) => `
          <a href="${esc(m.fileUrl)}" target="_blank" rel="noopener" class="feed-card" style="text-decoration:none;">
            <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.file}</div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:14px;font-weight:800;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.title)}</div>
              <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">${esc((m.fileType || "PDF").toUpperCase())} · ${fmtShortDate(m.createdAt)}</div>
            </div>
            <span style="color:var(--muted);display:flex;">${IC.download}</span>
          </a>`).join("")}
      </div>`;
  } else if (activeCourseTab === "grades") {
    const manual = (course.grades && course.grades.items) || [];
    const syncedIds = new Set(manual.map((g) => g.quizId).filter(Boolean));
    const quizRows = (course.quizzes || []).filter((q) => q.submission && !syncedIds.has(q.id));
    bodyHtml = `
      <div style="display:grid;gap:10px;padding-top:16px;">
        ${manual.length === 0 && quizRows.length === 0 ? `
          <div class="card" style="text-align:center;padding:42px 20px;">
            <div style="font-size:34px;margin-bottom:8px;">📊</div>
            <div style="font-weight:900;font-size:15px;">${lang === "ar" ? "لسه مفيش درجات منشورة" : "No grades published yet"}</div>
            <div style="font-size:12.5px;color:var(--muted);margin-top:4px;">${lang === "ar" ? "أي كويز أو درجة يرصدها الدكتور هتظهر هنا تلقائياً." : "Quiz scores and gradebook entries will appear here automatically."}</div>
          </div>` : `
          ${manual.map((g) => `
            <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:14.5px;font-weight:800;color:var(--text);">${esc(g.label)}</div>
                <div style="font-size:11.5px;color:var(--muted);">Gradebook</div>
              </div>
              <span class="pill pill-blue" style="font-size:13.5px;padding:6px 12px;">${esc(g.value)}</span>
            </div>`).join("")}
          ${quizRows.map((q) => `
            <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:14.5px;font-weight:800;color:var(--text);">${esc(q.title)}</div>
                <div style="font-size:11.5px;color:var(--muted);">${fmtShortDate(q.submission.submittedAt)}</div>
              </div>
              <span class="pill ${q.submission.showScore ? "pill-ok" : "pill-muted"}" style="font-size:13px;padding:6px 12px;">
                ${q.submission.showScore ? `${q.submission.score} / ${q.submission.totalMarks}` : (lang === "ar" ? "قيد المراجعة" : "Pending")}
              </span>
            </div>`).join("")}`}
      </div>`;
  } else if (activeCourseTab.startsWith("sec:")) {
    const secId = activeCourseTab.slice(4);
    const sec = sections.find((s) => s.id === secId);
    const items = sec ? getItemsForSection(course, sec) : [];

    if (sec && sec.sectionType === "quizzes") {
      bodyHtml = `
        <div style="display:grid;gap:12px;padding-top:16px;">
          ${items.length === 0 ? renderEmptyStateCard() : items.map((q) => renderQuizCard(q, course)).join("")}
        </div>`;
    } else {
      bodyHtml = `
        <div style="padding-top:16px;">
          <div class="sec-row" style="margin-top:0;">
            <h3 class="sec-title">${esc(sec ? sec.title : "")}</h3>
            <span style="font-size:12px;font-weight:700;color:var(--muted);">${items.length} ${lang === "ar" ? "ملف" : "files"}</span>
          </div>
          ${items.length === 0 ? renderEmptyStateCard() : `
            <div style="display:grid;gap:10px;">
              ${items.map((m, idx) => {
                const num = m.lectureNumber || (items.length - idx);
                const isNew = m.createdAt && (Date.now() - m.createdAt) < 7 * 86400000;
                return `
                  <a href="${esc(m.fileUrl)}" target="_blank" rel="noopener" class="feed-card" style="text-decoration:none;">
                    <div class="feed-ic" style="background:var(--blue-soft);color:var(--blue);font-size:16px;font-weight:900;">${String(num).padStart(2, "0")}</div>
                    <div style="flex:1;min-width:0;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span style="font-size:14.5px;font-weight:800;color:var(--text);">${esc(m.title)}</span>
                        ${isNew ? `<span class="pill pill-crimson">${lang === "ar" ? "جديد" : "New"}</span>` : ""}
                      </div>
                      <div style="font-size:11.5px;color:var(--muted);margin-top:3px;">${esc((m.fileType || "PDF").toUpperCase())} · ${fmtShortDate(m.createdAt)}${m.description ? ` · ${esc(m.description)}` : ""}</div>
                    </div>
                    <span style="color:var(--muted);display:flex;">${IC.download}</span>
                  </a>`;
              }).join("")}
            </div>`}
        </div>`;
    }
  }

  root.innerHTML = `
    <div class="course-detail-hero" style="background:${th.bg};">
      ${patternSvg(th.pat)}
      <div style="position:relative;z-index:1;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <button id="cd-back-btn" type="button" class="bell-btn" style="width:40px;height:40px;">
            <span style="display:flex;transform:${lang === "ar" ? "none" : "rotate(180deg)"};">${IC.back}</span>
          </button>
          <button id="cd-refresh-btn" type="button" class="bell-btn" style="width:40px;height:40px;font-size:16px;font-weight:800;">↻</button>
        </div>
        <span class="pill" style="background:rgba(255,255,255,0.22);color:#fff;margin-bottom:8px;">${esc(course.courseCode)}</span>
        <h1 style="margin:0 0 4px;font-size:22px;font-weight:900;line-height:1.3;">${esc(course.courseName)}</h1>
        <div style="font-size:12.5px;opacity:0.9;margin-bottom:12px;">${esc(course.doctorName)}${course.academicYear ? ` · ${esc(course.academicYear)}` : ""}</div>
        <span class="pill" style="background:rgba(255,255,255,0.2);color:#fff;padding:6px 14px;font-size:12px;">
          ${t("attendFab")} ${att.percentage}% (${att.attendedCount}/${att.totalSessions})
        </span>
      </div>
    </div>

    <div class="course-tabs">
      ${tabs.map((tb) => `
        <button type="button" class="course-tab-btn ${activeCourseTab === tb.key ? "active" : ""}" data-ctab="${esc(tb.key)}">${esc(tb.label)}</button>`).join("")}
    </div>

    <div class="screen-body">${bodyHtml}</div>
    ${renderBottomNav("courses")}
  `;

  document.getElementById("cd-back-btn").onclick = () => goTo("courses");
  document.getElementById("cd-refresh-btn").onclick = async () => {
    await fetchHub(hubData.student.id).catch(() => {});
    renderCourseDetailScreen();
    toast(lang === "ar" ? "تم تحديث بيانات المقرر" : "Course refreshed", "info");
  };
  root.querySelectorAll("[data-ctab]").forEach((b) => b.onclick = () => { activeCourseTab = b.dataset.ctab; renderCourseDetailScreen(); });

  const ciBtn = document.getElementById("cd-checkin-btn");
  if (ciBtn) ciBtn.onclick = () => openAttendanceWizard(course);
  const hBtn = document.getElementById("cd-history-btn");
  if (hBtn) hBtn.onclick = () => { historyCourseId = course.id; goTo("attendance-history"); };
  const afBtn = document.getElementById("cd-all-files");
  if (afBtn) afBtn.onclick = () => {
    const firstFileSec = sections.find((s) => s.sectionType !== "quizzes" && s.sectionType !== "general");
    if (firstFileSec) { activeCourseTab = `sec:${firstFileSec.id}`; renderCourseDetailScreen(); }
  };
  bindEmptyStateActions(root);
  bindQuizCardButtons(root, course);
  bindBottomNav(root);
}

function renderEmptyStateCard() {
  return `
    <div style="text-align:center;padding:34px 18px;">
      <div style="width:74px;height:74px;border-radius:20px;background:var(--surface);border:1px solid var(--border);margin:0 auto 16px;display:flex;align-items:center;justify-content:center;position:relative;box-shadow:var(--shadow-sm);">
        <span style="color:var(--muted);">${IC.file}</span>
        <span style="position:absolute;bottom:-6px;inset-inline-start:-6px;width:28px;height:28px;border-radius:50%;background:var(--crimson-soft);color:var(--crimson);display:flex;align-items:center;justify-content:center;font-weight:900;">!</span>
      </div>
      <div style="font-size:18px;font-weight:900;color:var(--text);margin-bottom:6px;">${t("noItemsTitle")}</div>
      <div style="font-size:13px;color:var(--muted);max-width:270px;margin:0 auto 20px;line-height:1.6;">${t("noItemsSub")}</div>
      <button type="button" class="empty-notif-btn" style="background:var(--crimson-soft);color:var(--crimson);border:none;height:44px;padding:0 24px;border-radius:14px;font-family:inherit;font-size:14px;font-weight:800;display:inline-flex;align-items:center;gap:8px;cursor:pointer;">
        ${IC.bell}<span>${t("enableNotifs")}</span>
      </button>
      <div style="margin-top:12px;">
        <button type="button" class="empty-back-ov sec-link">${t("viewOverview")}</button>
      </div>
    </div>`;
}

function bindEmptyStateActions(root) {
  const nBtn = root.querySelector(".empty-notif-btn");
  if (nBtn) nBtn.onclick = () => {
    if ("Notification" in window) Notification.requestPermission().catch(() => {});
    localStorage.setItem("muc_notifs_on", "1");
    toast(lang === "ar" ? "🔔 تم تفعيل الإشعارات بنجاح" : "🔔 Notifications enabled");
  };
  const bBtn = root.querySelector(".empty-back-ov");
  if (bBtn) bBtn.onclick = () => { activeCourseTab = "overview"; renderCourseDetailScreen(); };
}

// =========================================================
// SCREEN 5: QUIZZES LIST (Exact Figma Match)
// =========================================================
function renderQuizCard(q, course) {
  const pillHtml = q.status === "active"
    ? `<span class="pill pill-ok">${t("quizActive")}</span>`
    : q.status === "submitted"
      ? `<span class="pill pill-muted">${t("quizDone")}</span>`
      : `<span class="pill pill-warn">${t("quizUpcoming")}</span>`;

  let btnHtml = "";
  if (q.status === "active") {
    btnHtml = `<button type="button" class="btn-crimson start-qz-btn" data-qid="${esc(q.id)}" data-cid="${esc(course.id)}" style="height:44px;font-size:14px;">${t("startQuiz")}</button>`;
  } else if (q.status === "submitted" && q.submission) {
    btnHtml = `<div style="background:var(--surface-alt);border:1px solid var(--border);border-radius:12px;padding:10px 14px;text-align:center;font-size:13.5px;font-weight:800;color:${q.submission.showScore ? "var(--ok)" : "var(--text-sub)"};">
      ${q.submission.showScore ? `🏆 ${t("reviewScore")}: ${q.submission.score} / ${q.submission.totalMarks}` : (lang === "ar" ? "✅ تم التسليم — بانتظار إعلان الدرجة" : "✅ Submitted — Pending Release")}
    </div>`;
  } else {
    btnHtml = `<button type="button" class="btn-outline" disabled style="height:42px;color:var(--muted);">${q.status === "upcoming" ? t("opensSoon") : (lang === "ar" ? "مغلق" : "Closed")}</button>`;
  }

  return `
    <div class="card">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
        <span class="pill pill-muted">${esc(course.courseCode)}</span>
        ${pillHtml}
      </div>
      <div style="font-size:16px;font-weight:900;color:var(--text);margin-bottom:4px;">${esc(q.title)}</div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:14px;">
        ${q.questionsCount} ${lang === "ar" ? "سؤال" : "questions"} · ${q.durationMinutes} ${lang === "ar" ? "دقيقة" : "min"} · ${q.totalMarks} ${lang === "ar" ? "درجة" : "marks"}
        ${q.endsAt ? ` · ${fmtDateTime(q.endsAt)}` : ""}
      </div>
      ${btnHtml}
    </div>`;
}

function bindQuizCardButtons(root, singleCourse = null) {
  root.querySelectorAll(".start-qz-btn").forEach((b) => {
    b.onclick = () => {
      const course = singleCourse || (hubData.courses || []).find((c) => c.id === b.dataset.cid);
      const q = course && (course.quizzes || []).find((x) => x.id === b.dataset.qid);
      if (q && course) openQuizPreStart(q, course);
    };
  });
}

function renderQuizzesScreen() {
  const root = document.getElementById("muc-mobile-app");
  const all = [];
  for (const c of hubData.courses || []) {
    for (const q of c.quizzes || []) all.push({ q, c });
  }
  const list = all.filter(({ q }) => {
    if (quizzesFilter === "all") return true;
    if (quizzesFilter === "active") return q.status === "active";
    if (quizzesFilter === "upcoming") return q.status === "upcoming";
    return q.status === "submitted" || q.status === "ended";
  });

  root.innerHTML = `
    <div class="sub-topbar">
      <button id="qz-back" type="button" class="sq-btn"><span style="display:flex;transform:${lang === "ar" ? "none" : "rotate(180deg)"};">${IC.back}</span></button>
      <h1>${t("quizzes")}</h1>
      <div style="width:38px;"></div>
    </div>

    <div class="screen-body" style="padding-top:14px;">
      <div class="chips-row" style="margin-bottom:14px;">
        <button type="button" class="chip ${quizzesFilter === "all" ? "active" : ""}" data-qf="all">${t("filterAll")}</button>
        <button type="button" class="chip ${quizzesFilter === "active" ? "active" : ""}" data-qf="active">${t("quizActive")}</button>
        <button type="button" class="chip ${quizzesFilter === "upcoming" ? "active" : ""}" data-qf="upcoming">${t("quizUpcoming")}</button>
        <button type="button" class="chip ${quizzesFilter === "submitted" ? "active" : ""}" data-qf="submitted">${t("quizDone")}</button>
      </div>

      <div style="display:grid;gap:12px;">
        ${list.length === 0 ? `
          <div class="card" style="text-align:center;padding:40px 18px;color:var(--muted);font-weight:700;">
            ${lang === "ar" ? "لا توجد كويزات في هذا التصنيف حالياً." : "No quizzes in this category yet."}
          </div>` : list.map(({ q, c }) => renderQuizCard(q, c)).join("")}
      </div>
    </div>
    ${renderBottomNav("courses")}
  `;

  document.getElementById("qz-back").onclick = () => goTo("home");
  root.querySelectorAll("[data-qf]").forEach((b) => b.onclick = () => { quizzesFilter = b.dataset.qf; renderQuizzesScreen(); });
  bindQuizCardButtons(root);
  bindBottomNav(root);
}

// =========================================================
// SCREEN 6: ATTENDANCE HISTORY (Exact Figma Match + PDF)
// =========================================================
function renderAttendanceHistoryScreen() {
  const root = document.getElementById("muc-mobile-app");
  const courses = hubData.courses || [];
  if (!historyCourseId || !courses.some((c) => c.id === historyCourseId)) {
    historyCourseId = courses[0] ? courses[0].id : "";
  }
  const course = courses.find((c) => c.id === historyCourseId) || courses[0];

  root.innerHTML = `
    <div class="sub-topbar">
      <button id="ah-back" type="button" class="sq-btn"><span style="display:flex;transform:${lang === "ar" ? "none" : "rotate(180deg)"};">${IC.back}</span></button>
      <h1>${t("attHistory")}</h1>
      <div style="width:38px;"></div>
    </div>

    <div class="screen-body" style="padding-top:14px;">
      <div class="chips-row" style="margin-bottom:14px;">
        ${courses.map((c) => `
          <button type="button" class="chip ${c.id === historyCourseId ? "active" : ""}" data-hc="${esc(c.id)}">${esc(c.courseCode)}</button>`).join("")}
      </div>

      ${course ? (() => {
        const att = course.attendance;
        const col = att.percentage >= 75 ? "var(--ok)" : "var(--crimson)";
        return `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
              <div>
                <div style="font-size:17px;font-weight:900;color:var(--text);">${esc(course.courseName)}</div>
                <div style="font-size:12.5px;color:var(--muted);margin:3px 0 8px;">${att.attendedCount} ${lang === "ar" ? "من" : "of"} ${att.totalSessions} · ${att.absentCount} ${lang === "ar" ? "غياب" : "absent"}</div>
                <span class="pill ${att.percentage >= 75 ? "pill-ok" : "pill-danger"}">${att.percentage >= 75 ? t("aboveMin") : t("belowMin")}</span>
              </div>
              ${circularRingSvg(att.percentage, col)}
            </div>
            <div style="font-size:11.5px;color:var(--muted);margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
              ${lang === "ar" ? "الحد الأدنى للحضور 75%. لو نزلت عنه ممكن تتعرّض لحرمان من الامتحان النهائي." : "Minimum attendance is 75% to remain eligible for final exams."}
            </div>
          </div>

          <div style="display:grid;gap:10px;">
            ${att.history.length === 0 ? `
              <div class="card" style="text-align:center;padding:28px;color:var(--muted);font-weight:700;">
                ${lang === "ar" ? "لا توجد محاضرات مسجلة بعد." : "No sessions recorded yet."}
              </div>` : att.history.map((h) => `
              <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <div style="min-width:68px;">
                  <div style="font-size:12px;font-weight:900;color:var(--text);">${esc(h.date)}</div>
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:14px;font-weight:800;color:var(--text);">${h.type === "section" ? (lang === "ar" ? "سكشن" : "Section") : (lang === "ar" ? "محاضرة" : "Lecture")} #${esc(h.number)}</div>
                  <div style="font-size:11.5px;color:var(--muted);">${h.status === "present" ? "PIN / QR + GPS + Pulse" : (lang === "ar" ? "بدون تسجيل" : "Not recorded")}</div>
                </div>
                <span class="pill ${h.status === "present" ? "pill-ok" : "pill-danger"}" style="padding:5px 12px;">${h.status === "present" ? t("present") : t("absent")}</span>
              </div>`).join("")}
          </div>

          <div style="text-align:center;margin-top:18px;">
            <button id="ah-print-pdf" type="button" class="sec-link" style="font-size:14px;">📄 ${t("downloadPdf")}</button>
          </div>`;
      })() : ""}
    </div>
    ${renderBottomNav("courses")}
  `;

  document.getElementById("ah-back").onclick = () => goTo(prevRoute === "course" ? "course" : "home");
  root.querySelectorAll("[data-hc]").forEach((b) => b.onclick = () => { historyCourseId = b.dataset.hc; renderAttendanceHistoryScreen(); });
  const pdfBtn = document.getElementById("ah-print-pdf");
  if (pdfBtn) pdfBtn.onclick = () => window.print();
  bindBottomNav(root);
}

// =========================================================
// SCREEN 7: NOTIFICATIONS (Exact Figma Match)
// =========================================================
function renderNotificationsScreen() {
  const root = document.getElementById("muc-mobile-app");
  const items = buildNotifications();
  const today = items.filter((x) => x.group === "today");
  const earlier = items.filter((x) => x.group !== "today");

  const renderItem = (n, idx) => {
    const unread = !readNotifs.has(n.id);
    const icStyle = n.type === "grade" ? "background:var(--blue-soft);color:var(--blue);"
      : n.type === "live" ? "background:var(--ok-soft);color:var(--ok);"
      : n.type === "quiz" ? "background:var(--warn-soft);color:var(--warn);"
      : "background:var(--crimson-soft);color:var(--crimson);";
    const icSvg = n.type === "grade" ? IC.trophy : n.type === "live" ? IC.bolt : n.type === "quiz" ? IC.quiz : n.type === "warn" ? IC.warn : IC.file;
    return `
      <div class="feed-card notif-click" data-idx="${idx}">
        <div class="feed-ic" style="${icStyle}">${icSvg}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:800;color:var(--text);">${esc(n.title)}</div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px;line-height:1.5;">${esc(n.body)}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:4px;">${esc(n.time)}</div>
        </div>
        ${unread ? `<span style="width:9px;height:9px;border-radius:50%;background:var(--crimson);flex-shrink:0;"></span>` : ""}
      </div>`;
  };

  root.innerHTML = `
    <div class="sub-topbar">
      <button id="nf-back" type="button" class="sq-btn"><span style="display:flex;transform:${lang === "ar" ? "none" : "rotate(180deg)"};">${IC.back}</span></button>
      <h1>${t("notifications")}</h1>
      <button id="nf-mark-all" type="button" class="sec-link">${t("markAllRead")}</button>
    </div>

    <div class="screen-body" style="padding-top:12px;">
      ${items.length === 0 ? `
        <div class="card" style="text-align:center;padding:42px 18px;color:var(--muted);font-weight:700;">
          ${lang === "ar" ? "لا توجد إشعارات حالياً." : "No notifications yet."}
        </div>` : `
        ${today.length ? `<div style="font-size:12.5px;font-weight:800;color:var(--muted);margin:6px 0 8px;">${lang === "ar" ? "اليوم" : "Today"}</div><div style="display:grid;gap:10px;margin-bottom:16px;">${today.map((n) => renderItem(n, items.indexOf(n))).join("")}</div>` : ""}
        ${earlier.length ? `<div style="font-size:12.5px;font-weight:800;color:var(--muted);margin:6px 0 8px;">${lang === "ar" ? "تحديثات سابقة" : "Earlier"}</div><div style="display:grid;gap:10px;">${earlier.map((n) => renderItem(n, items.indexOf(n))).join("")}</div>` : ""}`}
    </div>
    ${renderBottomNav("home")}
  `;

  document.getElementById("nf-back").onclick = () => goTo("home");
  document.getElementById("nf-mark-all").onclick = () => {
    items.forEach((n) => readNotifs.add(n.id));
    localStorage.setItem("muc_read_notifs", JSON.stringify([...readNotifs]));
    renderNotificationsScreen();
    toast(lang === "ar" ? "تم تعليم الكل كمقروء" : "All marked as read", "info");
  };
  root.querySelectorAll(".notif-click").forEach((el) => {
    el.onclick = () => {
      const n = items[Number(el.dataset.idx)];
      if (!n) return;
      readNotifs.add(n.id);
      localStorage.setItem("muc_read_notifs", JSON.stringify([...readNotifs]));
      if (n.action) n.action();
    };
  });
  bindBottomNav(root);
}

// =========================================================
// SCREEN 8: GLOBAL SEARCH (Exact Figma Match)
// =========================================================
function renderSearchScreen() {
  const root = document.getElementById("muc-mobile-app");
  const q = globalQuery.trim().toLowerCase();
  const courses = hubData.courses || [];

  const matchedCourses = courses.filter((c) => !q || String(c.courseName).toLowerCase().includes(q) || String(c.courseCode).toLowerCase().includes(q) || String(c.doctorName).toLowerCase().includes(q));
  const matchedFiles = [];
  for (const c of courses) {
    for (const m of c.materials || []) {
      if (!q || String(m.title).toLowerCase().includes(q) || String(c.courseCode).toLowerCase().includes(q)) {
        matchedFiles.push({ m, c });
      }
    }
  }

  root.innerHTML = `
    <div style="background:var(--surface);padding:14px 16px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;position:sticky;top:0;z-index:30;">
      <div class="input-shell" style="flex:1;height:44px;border-radius:14px;">
        <span style="color:var(--muted);display:flex;">${IC.search}</span>
        <input id="gs-inp" type="text" value="${esc(globalQuery)}" placeholder="${t("searchCourses")}" style="font-size:14px;font-weight:700;" />
      </div>
      <button id="gs-cancel" type="button" class="sec-link">${t("searchCancel")}</button>
    </div>

    <div class="screen-body" style="padding-top:14px;">
      <div style="font-size:12px;font-weight:800;color:var(--muted);margin-bottom:8px;">${t("recentSearch")}</div>
      <div class="chips-row" style="margin-bottom:16px;">
        ${recentSearches.map((rs) => `<button type="button" class="chip gs-chip" data-val="${esc(rs)}">${esc(rs)}</button>`).join("")}
      </div>

      <div class="sec-row" style="margin-top:4px;">
        <h3 class="sec-title">${t("courses")}</h3>
        <span style="font-size:12px;color:var(--muted);font-weight:700;">${matchedCourses.length} ${lang === "ar" ? "نتيجة" : "results"}</span>
      </div>
      <div style="display:grid;gap:10px;margin-bottom:18px;">
        ${matchedCourses.slice(0, 6).map((c) => {
          const th = getCourseTheme(c.id + c.courseCode);
          return `
            <div class="feed-card gs-open-c" data-cid="${esc(c.id)}">
              <div class="c-list-thumb" style="width:48px;height:48px;border-radius:13px;background:${th.bg};">${patternSvg(th.pat)}</div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:14.5px;font-weight:800;color:var(--text);">${esc(c.courseName)}</div>
                <div style="font-size:12px;color:var(--muted);">${esc(c.courseCode)} · ${esc(c.doctorName)}</div>
              </div>
            </div>`;
        }).join("")}
      </div>

      <div class="sec-row">
        <h3 class="sec-title">${t("filesAndLecs")}</h3>
        <span style="font-size:12px;color:var(--muted);font-weight:700;">${matchedFiles.length} ${lang === "ar" ? "نتائج" : "results"}</span>
      </div>
      <div style="display:grid;gap:10px;">
        ${matchedFiles.length === 0 ? `<div class="card" style="text-align:center;color:var(--muted);font-size:13px;">${lang === "ar" ? "لا توجد ملفات مطابقة." : "No matching files."}</div>` :
          matchedFiles.slice(0, 10).map(({ m, c }) => `
            <a href="${esc(m.fileUrl)}" target="_blank" rel="noopener" class="feed-card" style="text-decoration:none;">
              <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.file}</div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:14px;font-weight:800;color:var(--text);">${esc(m.title)}</div>
                <div style="font-size:11.5px;color:var(--muted);">${esc(c.courseCode)} · ${esc((m.fileType || "PDF").toUpperCase())}</div>
              </div>
            </a>`).join("")}
      </div>
    </div>
  `;

  const inp = document.getElementById("gs-inp");
  setTimeout(() => { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }, 30);
  inp.oninput = (e) => { globalQuery = e.target.value; renderSearchScreen(); };
  inp.onkeydown = (e) => {
    if (e.key === "Enter" && globalQuery.trim()) {
      recentSearches = [globalQuery.trim(), ...recentSearches.filter((x) => x !== globalQuery.trim())].slice(0, 5);
      localStorage.setItem("muc_recent_search", JSON.stringify(recentSearches));
    }
  };
  document.getElementById("gs-cancel").onclick = () => { globalQuery = ""; goTo(prevRoute === "search" ? "courses" : prevRoute); };
  root.querySelectorAll(".gs-chip").forEach((b) => b.onclick = () => { globalQuery = b.dataset.val; renderSearchScreen(); });
  root.querySelectorAll(".gs-open-c").forEach((el) => el.onclick = () => navigateCourse(el.dataset.cid, "overview"));
}

// =========================================================
// SCREEN 9: SCHEDULE & FULL GRADES
// =========================================================
function renderScheduleScreen() {
  const root = document.getElementById("muc-mobile-app");
  const days = lang === "ar"
    ? [{ d: 6, l: "السبت" }, { d: 0, l: "الأحد" }, { d: 1, l: "الاثنين" }, { d: 2, l: "الثلاثاء" }, { d: 3, l: "الأربعاء" }, { d: 4, l: "الخميس" }]
    : [{ d: 6, l: "Sat" }, { d: 0, l: "Sun" }, { d: 1, l: "Mon" }, { d: 2, l: "Tue" }, { d: 3, l: "Wed" }, { d: 4, l: "Thu" }];
  const courses = hubData.courses || [];

  root.innerHTML = `
    <div class="sub-topbar">
      <div style="width:38px;"></div>
      <h1>${t("schedule")}</h1>
      <button id="sch-refresh" type="button" class="sq-btn" style="font-weight:800;">↻</button>
    </div>

    <div class="screen-body" style="padding-top:14px;">
      <div class="chips-row" style="margin-bottom:16px;">
        ${days.map((x) => `<button type="button" class="chip ${scheduleDay === x.d ? "active" : ""}" data-sday="${x.d}">${x.l}</button>`).join("")}
      </div>

      <div style="display:grid;gap:12px;">
        ${courses.length === 0 ? `<div class="card" style="text-align:center;color:var(--muted);padding:34px;">${lang === "ar" ? "لا توجد محاضرات مسجلة." : "No courses scheduled."}</div>` :
          courses.map((c) => {
            const th = getCourseTheme(c.id + c.courseCode);
            const live = Boolean(c.attendance && c.attendance.activeSession);
            return `
              <div class="card" style="border-inline-start:4px solid ${th.solid};display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
                    <span class="pill pill-blue">${esc(c.courseCode)}</span>
                    ${live ? `<span class="pill pill-ok">● ${t("liveNow")}</span>` : ""}
                  </div>
                  <div style="font-size:15px;font-weight:900;color:var(--text);">${esc(c.courseName)}</div>
                  <div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(c.doctorName)}</div>
                </div>
                <button type="button" class="btn-crimson sch-ci" data-cid="${esc(c.id)}" style="width:auto;height:38px;padding:0 14px;font-size:12.5px;border-radius:11px;flex-shrink:0;">
                  ${t("recordYourAtt")}
                </button>
              </div>`;
          }).join("")}
      </div>
    </div>
    ${renderBottomNav("schedule")}
  `;

  document.getElementById("sch-refresh").onclick = async () => { await fetchHub(hubData.student.id).catch(() => {}); renderScheduleScreen(); };
  root.querySelectorAll("[data-sday]").forEach((b) => b.onclick = () => { scheduleDay = Number(b.dataset.sday); renderScheduleScreen(); });
  root.querySelectorAll(".sch-ci").forEach((b) => b.onclick = () => {
    const c = courses.find((x) => x.id === b.dataset.cid);
    openAttendanceWizard(c || null);
  });
  bindBottomNav(root);
}

function renderGradesScreen() {
  const root = document.getElementById("muc-mobile-app");
  const courses = hubData.courses || [];
  root.innerHTML = `
    <div class="sub-topbar">
      <button id="gr-back" type="button" class="sq-btn"><span style="display:flex;transform:${lang === "ar" ? "none" : "rotate(180deg)"};">${IC.back}</span></button>
      <h1>${t("allGrades")}</h1>
      <div style="width:38px;"></div>
    </div>

    <div class="screen-body" style="padding-top:14px;display:grid;gap:14px;">
      ${courses.map((c) => {
        const manual = (c.grades && c.grades.items) || [];
        const syncedIds = new Set(manual.map((g) => g.quizId).filter(Boolean));
        const extraQz = (c.quizzes || []).filter((q) => q.submission && !syncedIds.has(q.id));
        return `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <div>
                <span class="pill pill-blue">${esc(c.courseCode)}</span>
                <div style="font-size:15px;font-weight:900;color:var(--text);margin-top:4px;">${esc(c.courseName)}</div>
              </div>
              <span class="pill ${c.attendance.percentage >= 75 ? "pill-ok" : "pill-danger"}">${c.attendance.percentage}%</span>
            </div>
            ${manual.length === 0 && extraQz.length === 0
              ? `<div style="font-size:12.5px;color:var(--muted);padding:6px 0;">${lang === "ar" ? "لم تُرصد درجات لهذا المقرر بعد." : "No grades recorded yet."}</div>`
              : `<div style="display:grid;gap:8px;border-top:1px solid var(--border);padding-top:10px;">
                  ${manual.map((g) => `<div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:700;"><span>${esc(g.label)}</span><b style="color:var(--blue);">${esc(g.value)}</b></div>`).join("")}
                  ${extraQz.map((q) => `<div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:700;"><span>${esc(q.title)}</span><b style="color:var(--ok);">${q.submission.showScore ? `${q.submission.score} / ${q.submission.totalMarks}` : (lang === "ar" ? "قيد المراجعة" : "Pending")}</b></div>`).join("")}
                </div>`}
          </div>`;
      }).join("")}
    </div>
    ${renderBottomNav("home")}
  `;
  document.getElementById("gr-back").onclick = () => goTo("home");
  bindBottomNav(root);
}

// =========================================================
// SCREEN 10: PROFILE (Exact Figma Match — NO GPA / NO GRAD PLAN)
// =========================================================
function renderProfileScreen() {
  const root = document.getElementById("muc-mobile-app");
  const { student } = hubData;
  const stats = computeStats();
  const notifsOn = localStorage.getItem("muc_notifs_on") === "1";

  root.innerHTML = `
    <div class="sub-topbar">
      <div style="width:38px;"></div>
      <h1>${t("profile")}</h1>
      <button id="pf-refresh" type="button" class="sq-btn" title="Refresh">↻</button>
    </div>

    <div class="screen-body" style="padding-top:16px;display:grid;gap:12px;">
      <div class="card" style="display:flex;align-items:center;gap:14px;">
        <div class="avatar-sq" style="width:62px;height:62px;border-radius:18px;background:var(--crimson);font-size:26px;">${esc(getInitial(student.name))}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:17px;font-weight:900;color:var(--text);">${esc(student.name)}</div>
          <div style="font-size:12px;color:var(--muted);margin:2px 0 8px;">${esc(student.id)} · ${esc(student.department)}</div>
          ${student.academicYear ? `<span class="pill pill-crimson">${esc(student.academicYear)}</span>` : ""}
        </div>
      </div>

      <div class="card" style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center;padding:16px 8px;">
        <div>
          <div style="font-size:21px;font-weight:900;color:var(--text);">${stats.overallPct}%</div>
          <div style="font-size:11.5px;color:var(--muted);font-weight:700;">${t("attendFab")}</div>
        </div>
        <div style="border-inline:1px solid var(--border);">
          <div style="font-size:21px;font-weight:900;color:var(--text);">${stats.count}</div>
          <div style="font-size:11.5px;color:var(--muted);font-weight:700;">${t("courses")}</div>
        </div>
        <div>
          <div style="font-size:21px;font-weight:900;color:var(--text);">${stats.doneQz}</div>
          <div style="font-size:11.5px;color:var(--muted);font-weight:700;">${t("quizzes")}</div>
        </div>
      </div>

      <div class="feed-card" id="pf-lang-row">
        <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.globe}</div>
        <div style="flex:1;font-size:14.5px;font-weight:800;">${t("langLabel")}</div>
        <span style="font-size:13px;font-weight:700;color:var(--muted);">${lang === "ar" ? "العربية" : "English"}</span>
      </div>

      <div class="feed-card" style="cursor:default;">
        <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.moon}</div>
        <div style="flex:1;font-size:14.5px;font-weight:800;">${t("darkModeLabel")}</div>
        <button id="pf-dark-toggle" type="button" class="toggle-pill ${darkMode ? "on" : ""}" aria-label="Dark mode">
          <span class="toggle-knob"></span>
        </button>
      </div>

      <div class="feed-card" id="pf-notifs-row">
        <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.bell}</div>
        <div style="flex:1;font-size:14.5px;font-weight:800;">${t("notifsLabel")}</div>
        <span style="font-size:13px;font-weight:700;color:var(--muted);">${notifsOn ? t("enabled") : t("disabled")}</span>
      </div>

      <div class="feed-card" id="pf-grades-row">
        <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.chart}</div>
        <div style="flex:1;font-size:14.5px;font-weight:800;">${t("gradesLabel")}</div>
        <span style="color:var(--muted);display:flex;transform:${lang === "ar" ? "rotate(180deg)" : "none"};">${IC.back}</span>
      </div>

      <div class="feed-card" id="pf-sec-row">
        <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.shield}</div>
        <div style="flex:1;font-size:14.5px;font-weight:800;">${t("securityLabel")}</div>
        <span style="font-size:11.5px;font-family:monospace;color:var(--ok);font-weight:800;">🔒 ${esc(student.id)}</span>
      </div>

      <div class="feed-card" id="pf-logout-row">
        <div class="feed-ic" style="background:var(--danger-soft);color:var(--danger);">${IC.logout}</div>
        <div style="flex:1;font-size:14.5px;font-weight:800;color:var(--danger);">${t("logoutLabel")}</div>
        <span style="color:var(--muted);display:flex;transform:${lang === "ar" ? "rotate(180deg)" : "none"};">${IC.back}</span>
      </div>

      <div style="text-align:center;font-size:11.5px;font-weight:700;color:var(--muted);padding:10px 0;">
        Faculty of Engineering · May University in Cairo
      </div>
    </div>

    ${renderBottomNav("profile")}
  `;

  document.getElementById("pf-refresh").onclick = async () => {
    await fetchHub(hubData.student.id).catch(() => {});
    renderProfileScreen();
    toast(lang === "ar" ? "تم تحديث البيانات" : "Refreshed", "info");
  };
  document.getElementById("pf-lang-row").onclick = () => {
    lang = lang === "ar" ? "en" : "ar";
    localStorage.setItem("muc_lang", lang);
    applyThemeAndLang();
    renderProfileScreen();
  };
  document.getElementById("pf-dark-toggle").onclick = () => {
    darkMode = !darkMode;
    localStorage.setItem("muc_dark", darkMode ? "1" : "0");
    applyThemeAndLang();
    renderProfileScreen();
  };
  document.getElementById("pf-notifs-row").onclick = () => {
    const next = localStorage.getItem("muc_notifs_on") !== "1";
    localStorage.setItem("muc_notifs_on", next ? "1" : "0");
    if (next && "Notification" in window) Notification.requestPermission().catch(() => {});
    renderProfileScreen();
  };
  document.getElementById("pf-grades-row").onclick = () => goTo("grades");
  document.getElementById("pf-sec-row").onclick = () => toast(`🔒 ID: ${student.id} · Device: ${getDeviceId().slice(0, 12)}`, "info");
  document.getElementById("pf-logout-row").onclick = () => {
    if (confirm(lang === "ar" ? "هل تريد تسجيل الخروج من هذا الجهاز؟" : "Sign out from this device?")) {
      localStorage.removeItem("muc_csai_locked_sid");
      localStorage.removeItem("muc_student_id");
      hubData = null;
      renderLoginScreen();
    }
  };
  bindBottomNav(root);
}

// =========================================================
// 3-STEP ATTENDANCE WIZARD (GPS -> PIN OR QR -> VISUAL PULSE -> RECEIPT)
// =========================================================
async function stopQrCamera() {
  if (activeQrScanner) {
    try { await activeQrScanner.stop(); } catch {}
    try { activeQrScanner.clear(); } catch {}
    activeQrScanner = null;
  }
}

function parseScannedQr(rawText) {
  const txt = String(rawText || "").trim();
  // 1. URL format (?session=...&pin=...&pulse=...)
  if (/^https?:\/\//i.test(txt) || txt.includes("pin=")) {
    try {
      const u = new URL(txt.startsWith("http") ? txt : "https://x.local/" + txt);
      const pin = (u.searchParams.get("pin") || "").replace(/\D/g, "");
      const sessionId = u.searchParams.get("session") || u.searchParams.get("sessionId") || "";
      const pulse = u.searchParams.get("pulse") || "";
      if (pin.length === 6) return { pin, sessionId, pulse };
    } catch {}
  }
  // 2. JSON format
  if (txt.startsWith("{")) {
    try {
      const o = JSON.parse(txt);
      const pin = String(o.pin || o.p || o.code || "").replace(/\D/g, "");
      const sessionId = String(o.sessionId || o.session || o.s || "");
      const pulse = String(o.pulse || o.pulseId || "");
      if (pin.length === 6) return { pin, sessionId, pulse };
    } catch {}
  }
  // 3. Plain 6 digits
  const digits = txt.replace(/\D/g, "");
  if (digits.length === 6) return { pin: digits, sessionId: "", pulse: "" };
  return null;
}

function openAttendanceWizard(targetCourse = null, prefill = {}) {
  const prev = document.getElementById("muc-att-wizard");
  if (prev) prev.remove();

  const overlay = document.createElement("div");
  overlay.id = "muc-att-wizard";
  overlay.className = "full-modal";
  document.body.appendChild(overlay);

  const courses = (hubData && hubData.courses) || [];
  const liveCourse = targetCourse || courses.find((c) => c.attendance && c.attendance.activeSession) || courses[0] || null;

  let step = prefill.pin ? 3 : 1; // 1=GPS, 2=PIN/QR, 3=Pulse, 4=Success
  let step2Mode = "pin"; // 'pin' | 'qr'
  let pinVal = prefill.pin || "";
  let scannedSessionId = prefill.sessionId || (liveCourse && liveCourse.attendance && liveCourse.attendance.activeSession ? liveCourse.attendance.activeSession.sessionId : "");
  let selectedPulse = prefill.pulse || "";
  let usedMethod = prefill.sessionId ? "QR_PULSE" : "PIN_PULSE";
  let geoState = { loading: true };
  let pinCountdown = 10 - (Math.floor(Date.now() / 1000) % 10);
  let submitErr = "";
  let receiptData = null;

  const timerId = setInterval(() => {
    pinCountdown = 10 - (Math.floor(Date.now() / 1000) % 10);
    const lbl = document.getElementById("wiz-pin-sec");
    const bar = document.getElementById("wiz-pin-bar");
    if (lbl) lbl.textContent = lang === "ar" ? `فاضل ${pinCountdown} ثواني والكود بيتغيّر` : `Code refreshes in ${pinCountdown}s`;
    if (bar) bar.style.width = `${(pinCountdown / 10) * 100}%`;
  }, 500);

  const closeWizard = async () => {
    clearInterval(timerId);
    await stopQrCamera();
    window.removeEventListener("keydown", onPhysicalKey);
    overlay.remove();
  };

  const onPhysicalKey = (e) => {
    if (step !== 2 || step2Mode !== "pin") return;
    if (/^\d$/.test(e.key) && pinVal.length < 6) { pinVal += e.key; renderStep(); }
    else if (e.key === "Backspace" && pinVal.length > 0) { pinVal = pinVal.slice(0, -1); renderStep(); }
    else if (e.key === "Enter" && pinVal.length === 6) { step = 3; renderStep(); }
  };
  window.addEventListener("keydown", onPhysicalKey);

  // Trigger GPS immediately
  requestGeo().then((g) => {
    geoState = { loading: false, ...g };
    if (step === 1) renderStep();
  });

  const startQrScanner = async () => {
    await stopQrCamera();
    const el = document.getElementById("wiz-qr-reader");
    if (!el || typeof window.Html5Qrcode === "undefined") {
      if (el) el.innerHTML = `<div style="padding:24px;text-align:center;color:var(--danger);font-size:13px;font-weight:700;">${lang === "ar" ? "تعذر تحميل وحدة الكاميرا — استخدم كود الـ 6 أرقام." : "Camera scanner unavailable — use 6-digit PIN."}</div>`;
      return;
    }
    try {
      activeQrScanner = new window.Html5Qrcode("wiz-qr-reader");
      await activeQrScanner.start(
        { facingMode: "environment" },
        { fps: 12, qrbox: { width: 220, height: 220 } },
        async (decoded) => {
          const parsed = parseScannedQr(decoded);
          if (!parsed) return;
          pinVal = parsed.pin;
          if (parsed.sessionId) scannedSessionId = parsed.sessionId;
          if (parsed.pulse) selectedPulse = parsed.pulse;
          usedMethod = "QR_PULSE";
          await stopQrCamera();
          toast(lang === "ar" ? "✅ تم التقاط كود المحاضرة — اختر الشكل الآن" : "✅ QR Scanned — select the visual shape");
          step = 3;
          renderStep();
        },
        () => {}
      );
    } catch {
      el.innerHTML = `<div style="padding:24px;text-align:center;color:var(--danger);font-size:13px;font-weight:700;">${lang === "ar" ? "يرجى السماح بصلاحية الكاميرا أو استخدم كود الـ PIN." : "Camera permission denied — switch to 6-digit PIN."}</div>`;
    }
  };

  const submitCheckIn = async () => {
    submitErr = "";
    const btn = document.getElementById("wiz-confirm-btn");
    if (btn) { btn.disabled = true; btn.textContent = lang === "ar" ? "⏳ جاري التأكيد على السيرفر..." : "⏳ Verifying with server..."; }
    try {
      const sid = hubData ? hubData.student.id : getLockedSid();
      const payload = {
        sessionId: scannedSessionId || undefined,
        studentId: sid,
        pin: pinVal,
        pulseId: selectedPulse,
        lat: geoState.ok ? geoState.lat : undefined,
        lng: geoState.ok ? geoState.lng : undefined,
        accuracy: geoState.ok ? geoState.accuracy : undefined,
        geoError: geoState.ok ? undefined : geoState.reason,
        deviceId: getDeviceId(),
        deviceName: (navigator.userAgent || "").slice(0, 80),
        method: usedMethod
      };
      const res = await fetch(`${API}/api/attendance/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        submitErr = data.error || (lang === "ar" ? "تعذر تسجيل الحضور." : "Check-in rejected.");
        renderStep();
        return;
      }
      receiptData = data;
      if (hubData && hubData.student) await fetchHub(hubData.student.id).catch(() => {});
      step = 4;
      renderStep();
    } catch (e) {
      submitErr = e.message;
      renderStep();
    }
  };

  const renderStep = () => {
    if (step === 4) {
      const updatedCourse = liveCourse ? (hubData.courses || []).find((c) => c.id === liveCourse.id) : null;
      const pct = updatedCourse ? updatedCourse.attendance.percentage : 100;
      const attCnt = updatedCourse ? updatedCourse.attendance.attendedCount : 1;
      const totCnt = updatedCourse ? updatedCourse.attendance.totalSessions : 1;
      const nowTime = new Date().toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

      overlay.innerHTML = `
        <div class="full-modal-inner" style="background:linear-gradient(180deg,var(--ok-soft) 0%,var(--bg) 38%);padding:28px 20px 24px;overflow-y:auto;">
          <div style="text-align:center;margin:20px 0 24px;">
            <div style="width:94px;height:94px;border-radius:50%;background:var(--ok);color:#fff;margin:0 auto 18px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 14px rgba(14,159,110,0.14);">
              <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h1 style="margin:0 0 6px;font-size:26px;font-weight:900;color:var(--text);">${t("attSuccess")}</h1>
            <div style="font-size:13px;color:var(--muted);">${esc(getTodayLabel())} · ${esc(nowTime)}</div>
          </div>

          <div class="card" style="display:grid;gap:12px;margin-bottom:24px;">
            <div style="display:flex;justify-content:space-between;font-size:13.5px;">
              <span style="color:var(--muted);">${lang === "ar" ? "المقرر" : "Course"}</span>
              <b style="color:var(--text);">${esc(updatedCourse ? updatedCourse.courseName : (receiptData?.courseName || "CSAI"))}</b>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:13.5px;">
              <span style="color:var(--muted);">${lang === "ar" ? "الكود" : "Code"}</span>
              <b style="color:var(--text);">${esc(updatedCourse ? updatedCourse.courseCode : "—")}</b>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:13.5px;">
              <span style="color:var(--muted);">${lang === "ar" ? "الطريقة" : "Method"}</span>
              <b style="color:var(--text);">${usedMethod === "QR_PULSE" ? "QR + GPS + Pulse" : "PIN + GPS + Pulse"}</b>
            </div>
            <div style="border-top:1px solid var(--border);padding-top:12px;">
              <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;margin-bottom:7px;">
                <span style="color:var(--muted);">${lang === "ar" ? "الحضور بعد التسجيل" : "Updated Attendance"}</span>
                <span style="color:var(--ok);">${pct}% (${attCnt}/${totCnt})</span>
              </div>
              <div class="prog-track"><div class="prog-fill" style="width:${pct}%;background:var(--ok);"></div></div>
            </div>
          </div>

          <div style="display:grid;gap:10px;margin-top:auto;">
            <button id="wiz-done-btn" type="button" class="btn-crimson">${t("done")}</button>
            <button id="wiz-log-btn" type="button" class="btn-outline">${t("viewAttLog")}</button>
          </div>
          <div style="text-align:center;font-size:11.5px;color:var(--muted);margin-top:12px;">${lang === "ar" ? `تم الحفظ على السيرفر · ${nowTime}` : `Saved to server · ${nowTime}`}</div>
        </div>`;

      document.getElementById("wiz-done-btn").onclick = async () => { await closeWizard(); renderApp(); };
      document.getElementById("wiz-log-btn").onclick = async () => {
        if (updatedCourse) historyCourseId = updatedCourse.id;
        await closeWizard();
        goTo("attendance-history");
      };
      return;
    }

    let stepContent = "";

    if (step === 1) {
      const geoIconColor = geoState.loading ? "var(--warn)" : (geoState.ok && geoState.inside) ? "var(--ok)" : "var(--danger)";
      const geoTitle = geoState.loading ? t("checkingGeo") : (geoState.ok && geoState.inside) ? t("inCampus") : t("outCampus");
      const geoSub = geoState.loading
        ? (lang === "ar" ? "جاري فحص إحداثيات جامعة مايو..." : "Checking May University coordinates...")
        : geoState.ok
          ? (lang === "ar" ? `المسافة للحرم: ${geoState.distance} م · دقة ±${geoState.accuracy} م` : `Distance to campus: ${geoState.distance}m · ±${geoState.accuracy}m`)
          : geoState.reason;

      stepContent = `
        <div style="display:grid;gap:14px;">
          ${liveCourse ? `
            <div class="card" style="display:flex;align-items:center;gap:12px;">
              <div class="feed-ic" style="background:var(--crimson-soft);color:var(--crimson);">${IC.calendar}</div>
              <div>
                <div style="font-size:12px;color:var(--muted);font-weight:700;">${esc(liveCourse.courseCode)}</div>
                <div style="font-size:15px;font-weight:900;color:var(--text);">${esc(liveCourse.courseName)}</div>
                <div style="font-size:12px;color:var(--muted);">${esc(liveCourse.doctorName)}</div>
              </div>
            </div>` : ""}

          <div class="card" style="padding:0;overflow:hidden;">
            <div class="geo-map-box">
              <div class="geo-campus-rect">
                <div class="geo-radar-ring"><div class="geo-dot"></div></div>
              </div>
              <span class="pill" style="position:absolute;bottom:10px;inset-inline-end:12px;background:var(--surface);color:var(--text);box-shadow:var(--shadow-sm);">
                ${lang === "ar" ? "نطاق 450 م" : "450m Radius"}
              </span>
            </div>
            <div style="padding:14px 16px;display:flex;align-items:center;gap:12px;">
              <div style="width:44px;height:44px;border-radius:50%;background:${geoIconColor};color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                ${geoState.ok && geoState.inside ? IC.check : IC.info}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:15px;font-weight:900;color:${geoIconColor};">${esc(geoTitle)}</div>
                <div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(geoSub)}</div>
              </div>
            </div>
          </div>

          <div style="background:var(--blue-soft);border-radius:14px;padding:12px 14px;display:flex;align-items:flex-start;gap:10px;">
            <span style="color:var(--blue);display:flex;margin-top:2px;">${IC.info}</span>
            <div style="font-size:12px;color:var(--text-sub);line-height:1.6;">
              <b style="color:var(--blue);display:block;margin-bottom:2px;">${t("geoTipTitle")}</b>
              ${t("geoTipBody")}
            </div>
          </div>
        </div>

        <div style="margin-top:auto;padding-top:16px;">
          <button id="wiz-step1-next" type="button" class="btn-crimson">
            <span>${t("nextPinQr")}</span>
            <span style="display:flex;transform:${lang === "ar" ? "rotate(180deg)" : "none"};">${IC.back}</span>
          </button>
          <div style="text-align:center;font-size:11.5px;color:var(--muted);margin-top:8px;">${lang === "ar" ? "الخطوة 1 من 3 · التحقق من الموقع" : "Step 1 of 3 · Location Check"}</div>
        </div>`;
    } else if (step === 2) {
      stepContent = `
        <div>
          <div class="seg-switch">
            <button id="wiz-mode-pin" type="button" class="seg-btn ${step2Mode === "pin" ? "active" : ""}">${IC.pin}<span>${t("pinTab")}</span></button>
            <button id="wiz-mode-qr" type="button" class="seg-btn ${step2Mode === "qr" ? "active" : ""}">${IC.qr}<span>${t("qrTab")}</span></button>
          </div>

          ${step2Mode === "pin" ? `
            <h2 style="margin:4px 0 4px;font-size:21px;font-weight:900;color:var(--text);">${t("enterPinTitle")}</h2>
            <div style="font-size:12.5px;color:var(--muted);">${t("enterPinSub")}</div>

            <div class="pin-boxes">
              ${Array.from({ length: 6 }, (_, i) => {
                const ch = pinVal[i] || "";
                const isCur = i === pinVal.length;
                return `<div class="pin-box ${isCur ? "active" : ""}">${ch || (isCur ? "|" : "")}</div>`;
              }).join("")}
            </div>

            <div style="display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;font-weight:800;color:var(--warn);margin-bottom:6px;">
              <span>⏱️</span><span id="wiz-pin-sec">${lang === "ar" ? `فاضل ${pinCountdown} ثواني والكود بيتغيّر` : `Code refreshes in ${pinCountdown}s`}</span>
            </div>
            <div class="prog-track" style="margin-bottom:12px;"><div id="wiz-pin-bar" class="prog-fill" style="width:${(pinCountdown / 10) * 100}%;background:var(--warn);"></div></div>

            <div class="keypad-grid">
              ${["1","2","3","4","5","6","7","8","9","","0","⌫"].map((k) => {
                if (k === "") return `<div></div>`;
                return `<button type="button" class="key-btn wiz-key" data-k="${k}">${k}</button>`;
              }).join("")}
            </div>

            <div style="margin-top:8px;">
              <button id="wiz-step2-next" type="button" class="btn-crimson" ${pinVal.length !== 6 ? "disabled" : ""}>${t("nextShape")}</button>
              <div style="text-align:center;font-size:11.5px;color:var(--muted);margin-top:6px;">${t("enterSixHint")}</div>
            </div>
          ` : `
            <div class="card" style="padding:12px;text-align:center;">
              <div id="wiz-qr-reader" style="width:100%;border-radius:12px;overflow:hidden;min-height:240px;background:#000;"></div>
              <div style="font-size:12.5px;color:var(--muted);margin-top:10px;font-weight:700;">
                ${lang === "ar" ? "وجّه الكاميرا نحو كود QR المعروض على شاشة المحاضرة." : "Point your camera at the QR code on the lecture screen."}
              </div>
            </div>
          `}
        </div>`;
    } else if (step === 3) {
      stepContent = `
        <div style="display:flex;flex-direction:column;flex:1;">
          <h2 style="margin:6px 0 4px;font-size:22px;font-weight:900;color:var(--text);">${t("pickShapeTitle")}</h2>
          <div style="font-size:12.5px;color:var(--muted);line-height:1.55;">${t("pickShapeSub")}</div>

          <div class="pulse-grid">
            ${PULSES.map((p) => {
              const sel = selectedPulse === p.id;
              return `
                <button type="button" class="pulse-card ${sel ? "selected" : ""}" data-pid="${p.id}">
                  ${sel ? `<span class="pulse-check">✓</span>` : ""}
                  ${p.svg}
                  <span>${lang === "ar" ? p.ar : p.en}</span>
                </button>`;
            }).join("")}
          </div>

          ${submitErr ? `<div style="background:var(--danger-soft);color:var(--danger);padding:10px 12px;border-radius:12px;font-size:13px;font-weight:800;margin-bottom:10px;text-align:center;">❌ ${esc(submitErr)}</div>` : ""}

          <div style="margin-top:auto;padding-top:12px;display:grid;gap:8px;">
            <button id="wiz-confirm-btn" type="button" class="btn-green" ${!selectedPulse ? "disabled" : ""}>
              ${IC.check}<span>${t("confirmAtt")}</span>
            </button>
            <button id="wiz-back-step2" type="button" class="btn-outline" style="height:42px;font-size:13px;">
              ${lang === "ar" ? "تعديل كود الـ PIN / مسح QR" : "Back to PIN / QR"}
            </button>
            <div style="text-align:center;font-size:11.5px;color:var(--muted);">${lang === "ar" ? "الخطوة 3 من 3 · تأكيد الشكل" : "Step 3 of 3 · Visual Pulse"}</div>
          </div>
        </div>`;
    }

    overlay.innerHTML = `
      <div class="full-modal-inner">
        <div class="sub-topbar">
          <button id="wiz-close" type="button" class="sq-btn">${IC.close}</button>
          <h1>${t("attTitle")}</h1>
          <span style="font-size:12.5px;font-weight:800;color:var(--muted);">${t("stepOf")(step, 3)}</span>
        </div>
        <div class="step-bars">
          <div class="step-seg ${step >= 1 ? "done" : ""}"></div>
          <div class="step-seg ${step >= 2 ? "done" : ""}"></div>
          <div class="step-seg ${step >= 3 ? "done" : ""}"></div>
        </div>
        <div style="flex:1;overflow-y:auto;padding:16px 18px 22px;display:flex;flex-direction:column;">
          ${stepContent}
        </div>
      </div>`;

    document.getElementById("wiz-close").onclick = closeWizard;

    if (step === 1) {
      document.getElementById("wiz-step1-next").onclick = () => { step = 2; renderStep(); };
    } else if (step === 2) {
      document.getElementById("wiz-mode-pin").onclick = async () => { await stopQrCamera(); step2Mode = "pin"; usedMethod = "PIN_PULSE"; renderStep(); };
      document.getElementById("wiz-mode-qr").onclick = () => { step2Mode = "qr"; renderStep(); startQrScanner(); };
      if (step2Mode === "pin") {
        overlay.querySelectorAll(".wiz-key").forEach((b) => {
          b.onclick = () => {
            const k = b.dataset.k;
            if (k === "⌫") pinVal = pinVal.slice(0, -1);
            else if (pinVal.length < 6) pinVal += k;
            renderStep();
          };
        });
        const nxt = document.getElementById("wiz-step2-next");
        if (nxt) nxt.onclick = () => { if (pinVal.length === 6) { step = 3; renderStep(); } };
      }
    } else if (step === 3) {
      overlay.querySelectorAll(".pulse-card").forEach((b) => {
        b.onclick = () => { selectedPulse = b.dataset.pid; submitErr = ""; renderStep(); };
      });
      document.getElementById("wiz-confirm-btn").onclick = submitCheckIn;
      document.getElementById("wiz-back-step2").onclick = () => { step = 2; submitErr = ""; renderStep(); };
    }
  };

  renderStep();
}

// =========================================================
// PROCTORED ONLINE QUIZ ENGINE (Exact Figma Runner + Full Anti-Cheat)
// =========================================================
function openQuizPreStart(qMeta, course) {
  const r = qMeta.rules || {};
  const prev = document.getElementById("muc-quiz-pre");
  if (prev) prev.remove();

  const rules = [
    lang === "ar" ? `⏱️ المدة: ${qMeta.durationMinutes} دقيقة (عداد السيرفر لا يتوقف عند إعادة التحميل).` : `⏱️ Time Limit: ${qMeta.durationMinutes} min (server-enforced).`,
    r.oneQuestionMode ? (lang === "ar" ? "1️⃣ يظهر سؤال واحد فقط في الشاشة." : "1️⃣ One question per screen.") : "",
    r.preventBacktrack ? (lang === "ar" ? "⛔ لا يمكن الرجوع للسؤال السابق." : "⛔ No backtracking allowed.") : "",
    r.secondsPerQuestion > 0 ? (lang === "ar" ? `⚡ مؤقت خاص (${r.secondsPerQuestion} ثانية) لكل سؤال.` : `⚡ ${r.secondsPerQuestion}s per question.`) : "",
    r.requireFullscreen ? (lang === "ar" ? "🖥️ يعمل بوضع ملء الشاشة." : "🖥️ Fullscreen mode required.") : "",
    r.maxTabSwitches > 0 ? (lang === "ar" ? `👁️ حد مخالفات الخروج من التبويب: ${r.maxTabSwitches} ثم تسليم إجباري.` : `👁️ Max tab-switch violations: ${r.maxTabSwitches}.`) : "",
    r.preventCopy ? (lang === "ar" ? "🚫 منع النسخ + علامة مائية برقمك الجامعي." : "🚫 Anti-copy + Student ID watermark.") : "",
    r.deviceLock ? (lang === "ar" ? "📱 مقفول على هذا الجهاز فقط." : "📱 Locked to this device.") : ""
  ].filter(Boolean);

  const modal = document.createElement("div");
  modal.id = "muc-quiz-pre";
  modal.className = "full-modal";
  modal.style.background = "rgba(15,23,42,0.75)";
  modal.style.alignItems = "center";
  modal.style.padding = "16px";
  modal.innerHTML = `
    <div class="card" style="width:100%;max-width:440px;padding:22px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span class="pill pill-crimson">${esc(course.courseCode)}</span>
        <button id="qp-close" type="button" class="sq-btn" style="width:32px;height:32px;">${IC.close}</button>
      </div>
      <h3 style="margin:0 0 10px;font-size:18px;font-weight:900;color:var(--text);">🛡️ ${esc(qMeta.title)}</h3>
      <ul style="margin:0 0 14px;padding-inline-start:18px;font-size:13px;color:var(--text-sub);line-height:1.8;">
        ${rules.map((x) => `<li>${esc(x)}</li>`).join("")}
      </ul>
      ${r.requiresCode ? `
        <div style="margin-bottom:12px;">
          <label class="field-label">${lang === "ar" ? "🔑 كود دخول الكويز" : "🔑 Quiz Access Code"}</label>
          <div class="input-shell" style="height:46px;"><input id="qp-code" type="text" placeholder="Code" /></div>
        </div>` : ""}
      <div id="qp-err" style="display:none;background:var(--danger-soft);color:var(--danger);padding:9px;border-radius:10px;font-size:12.5px;font-weight:800;margin-bottom:10px;"></div>
      <button id="qp-go" type="button" class="btn-crimson">${t("startQuiz")}</button>
    </div>`;
  document.body.appendChild(modal);

  document.getElementById("qp-close").onclick = () => modal.remove();
  const goBtn = document.getElementById("qp-go");
  const errBox = document.getElementById("qp-err");

  goBtn.onclick = async () => {
    const codeInp = document.getElementById("qp-code");
    const accessCode = codeInp ? codeInp.value.trim() : "";
    if (r.requiresCode && !accessCode) { errBox.style.display = "block"; errBox.textContent = lang === "ar" ? "أدخل كود الدخول أولاً" : "Enter access code"; return; }
    goBtn.disabled = true; goBtn.textContent = lang === "ar" ? "⏳ جاري تجهيز الأسئلة..." : "⏳ Loading quiz..."; errBox.style.display = "none";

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
        errBox.style.display = "block"; errBox.textContent = "❌ " + (data.error || "Error");
        goBtn.disabled = false; goBtn.textContent = t("startQuiz");
        return;
      }
      modal.remove();
      launchQuizRunner(data);
    } catch (e) {
      errBox.style.display = "block"; errBox.textContent = "❌ " + e.message;
      goBtn.disabled = false; goBtn.textContent = t("startQuiz");
    }
  };
}

function launchQuizRunner(startData) {
  const { quiz, remainingSeconds } = startData;
  const st = quiz.settings || {};
  const qs = quiz.questions || [];
  const answers = {};
  const flagged = new Set();
  let currentIdx = 0;
  let globalSec = Math.max(1, Number(remainingSeconds) || quiz.durationMinutes * 60);
  let qSec = Number(st.secondsPerQuestion) || 0;
  let tabSwitches = 0;
  const violations = [];
  let lastViolMs = 0;
  let submitting = false;

  const overlay = document.createElement("div");
  overlay.id = "muc-quiz-runner";
  overlay.className = "full-modal" + (st.preventCopy ? " quiz-nocopy" : "");
  document.body.appendChild(overlay);

  const listeners = [];
  const addSafe = (tgt, ev, fn) => { tgt.addEventListener(ev, fn); listeners.push(() => tgt.removeEventListener(ev, fn)); };
  let timer = null;

  const teardown = () => {
    if (timer) clearInterval(timer);
    listeners.forEach((fn) => fn());
    if (document.fullscreenElement) try { document.exitFullscreen(); } catch {}
  };

  const submitNow = async (autoSubmitted = false, autoReason = "") => {
    if (submitting) return;
    submitting = true;
    teardown();
    overlay.innerHTML = `<div class="full-modal-inner" style="justify-content:center;align-items:center;text-align:center;padding:30px;"><div style="font-size:40px;margin-bottom:10px;">⏳</div><h2 style="margin:0;">${lang === "ar" ? "جاري تسليم وتصحيح إجاباتك..." : "Submitting & grading..."}</h2></div>`;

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
        <div class="full-modal-inner" style="justify-content:center;padding:24px;text-align:center;">
          <div class="card" style="padding:28px 20px;">
            <div style="font-size:46px;margin-bottom:8px;">${result.ok ? "🎉" : "⚠️"}</div>
            <h2 style="margin:0 0 8px;">${result.ok ? (lang === "ar" ? "تم تسليم الكويز بنجاح!" : "Quiz Submitted!") : (lang === "ar" ? "ملاحظة" : "Notice")}</h2>
            ${autoReason ? `<div class="pill pill-danger" style="margin-bottom:12px;">${esc(autoReason)}</div>` : ""}
            ${result.ok && result.showScore ? `
              <div style="background:var(--ok-soft);border-radius:16px;padding:18px;margin:14px 0;">
                <div style="font-size:12.5px;color:var(--muted);font-weight:700;">${t("reviewScore")}</div>
                <div style="font-size:36px;font-weight:900;color:var(--ok);">${result.score} / ${result.totalMarks}</div>
              </div>` : `
              <p style="font-size:13px;color:var(--muted);margin:12px 0 18px;">${result.ok ? (lang === "ar" ? "تم حفظ إجابتك وتصحيحها بأمان. ستظهر الدرجة فور إعلان الدكتور." : "Saved securely. Your grade will appear once released.") : esc(result.error || "")}</p>`}
            <button id="qr-done-close" type="button" class="btn-crimson">${t("done")}</button>
          </div>
        </div>`;
      document.getElementById("qr-done-close").onclick = async () => {
        overlay.remove();
        await fetchHub(hubData.student.id).catch(() => {});
        renderApp();
      };
    } catch (e) {
      toast(e.message, "err");
      overlay.remove();
    }
  };

  const recordViolation = (reason) => {
    const now = Date.now();
    if (now - lastViolMs < 1300 || submitting) return;
    lastViolMs = now;
    tabSwitches++;
    violations.push({ at: now, reason });
    const maxT = Number(st.maxTabSwitches) || 0;
    toast(`⚠️ ${lang === "ar" ? "مخالفة" : "Violation"} (${tabSwitches}${maxT ? `/${maxT}` : ""}): ${reason}`, "err");
    if (maxT > 0 && tabSwitches >= maxT) submitNow(true, lang === "ar" ? `تجاوز حد المخالفات (${maxT})` : `Exceeded max violations (${maxT})`);
  };

  addSafe(document, "visibilitychange", () => { if (document.hidden) recordViolation(lang === "ar" ? "خروج من تبويب الامتحان" : "Left exam tab"); });
  addSafe(window, "blur", () => recordViolation(lang === "ar" ? "تبديل التطبيق" : "Window lost focus"));
  if (st.requireFullscreen) addSafe(document, "fullscreenchange", () => { if (!document.fullscreenElement && !submitting) recordViolation(lang === "ar" ? "خروج من ملء الشاشة" : "Exited fullscreen"); });
  if (st.preventCopy) {
    for (const ev of ["copy", "cut", "paste", "contextmenu"]) addSafe(overlay, ev, (e) => e.preventDefault());
  }

  const wmHtml = st.showWatermark
    ? `<div class="quiz-watermark">${Array.from({ length: 18 }, () => `<span>${esc(hubData.student.id)} · ${esc(hubData.student.name)}</span>`).join("")}</div>` : "";
  const lettersAr = ["أ", "ب", "ج", "د", "هـ", "و"];
  const lettersEn = ["A", "B", "C", "D", "E", "F"];

  const renderQ = () => {
    const q = qs[currentIdx];
    const pct = Math.round(((currentIdx + 1) / Math.max(1, qs.length)) * 100);
    const isLast = currentIdx >= qs.length - 1;
    const isFlagged = flagged.has(q.id);

    overlay.innerHTML = `
      <div class="full-modal-inner">
        ${wmHtml}
        <div class="sub-topbar" style="position:relative;z-index:2;">
          <button id="qr-exit" type="button" class="sq-btn">${IC.close}</button>
          <span style="font-size:15px;font-weight:900;color:var(--text);">${t("stepOf")(currentIdx + 1, qs.length)}</span>
          <span id="qr-timer-pill" class="pill pill-warn" style="padding:6px 12px;font-size:13px;font-family:monospace;">⏱️ ${fmtClock(globalSec)}</span>
        </div>
        <div style="padding:10px 18px 0;position:relative;z-index:2;">
          <div class="prog-track" style="height:5px;"><div class="prog-fill" style="width:${pct}%;background:var(--crimson);"></div></div>
        </div>

        <div style="flex:1;overflow-y:auto;padding:18px;position:relative;z-index:2;display:flex;flex-direction:column;">
          <div style="font-size:12.5px;color:var(--muted);font-weight:700;margin-bottom:6px;">
            ${esc(quiz.title)}${st.secondsPerQuestion > 0 ? ` · <b id="qr-qsec" style="color:var(--crimson);">${qSec}s</b>` : ""}
          </div>
          <h2 style="margin:0 0 18px;font-size:21px;font-weight:900;line-height:1.5;color:var(--text);">${esc(q.text)}</h2>

          <div style="font-size:12px;color:var(--muted);font-weight:700;margin-bottom:10px;">${t("chooseOne")}</div>

          <div style="display:grid;gap:10px;">
            ${q.options.map((o, i) => {
              const picked = answers[q.id] !== undefined && Number(answers[q.id]) === Number(o.idx);
              const l = (lang === "ar" ? lettersAr : lettersEn)[i] || String(i + 1);
              return `
                <button type="button" class="q-opt-card ${picked ? "picked" : ""}" data-oidx="${o.idx}">
                  <span class="q-opt-letter">${l}</span>
                  <span style="flex:1;">${esc(o.text)}</span>
                </button>`;
            }).join("")}
          </div>

          ${!st.preventBacktrack ? `
            <div style="text-align:center;margin:20px 0 10px;">
              <button id="qr-flag" type="button" class="sec-link">${isFlagged ? "🚩 " : ""}${t("flagReview")}</button>
            </div>` : ""}

          <div style="margin-top:auto;padding-top:16px;">
            <div style="display:grid;grid-template-columns:${!st.preventBacktrack && currentIdx > 0 ? "1fr 1fr" : "1fr"};gap:10px;">
              ${!st.preventBacktrack && currentIdx > 0 ? `<button id="qr-prev" type="button" class="btn-outline" style="height:50px;">${t("prevQ")}</button>` : ""}
              ${isLast
                ? `<button id="qr-submit" type="button" class="btn-green" style="height:50px;">${IC.check}<span>${t("submitQuiz")}</span></button>`
                : `<button id="qr-next" type="button" class="btn-crimson" style="height:50px;">${t("nextQ")}</button>`}
            </div>
            <div style="text-align:center;font-size:11.5px;color:var(--muted);margin-top:10px;">${t("autoSaved")}</div>
          </div>
        </div>
      </div>`;

    document.getElementById("qr-exit").onclick = () => {
      if (confirm(lang === "ar" ? "الخروج الآن سيقوم بتسليم إجاباتك الحالية. متأكد؟" : "Exiting now will submit your current answers. Continue?")) {
        submitNow(false, "");
      }
    };
    overlay.querySelectorAll(".q-opt-card").forEach((b) => {
      b.onclick = () => { answers[q.id] = Number(b.dataset.oidx); renderQ(); };
    });
    const fl = document.getElementById("qr-flag");
    if (fl) fl.onclick = () => { if (flagged.has(q.id)) flagged.delete(q.id); else flagged.add(q.id); renderQ(); };
    const pv = document.getElementById("qr-prev");
    if (pv) pv.onclick = () => { currentIdx--; renderQ(); };
    const nx = document.getElementById("qr-next");
    if (nx) nx.onclick = () => { currentIdx++; if (st.secondsPerQuestion > 0) qSec = Number(st.secondsPerQuestion); renderQ(); };
    const sb = document.getElementById("qr-submit");
    if (sb) sb.onclick = () => {
      if (confirm(lang === "ar" ? `تأكيد تسليم الكويز؟ (أجبت على ${Object.keys(answers).length} من ${qs.length})` : `Submit quiz? (${Object.keys(answers).length}/${qs.length} answered)`)) {
        submitNow(false, "");
      }
    };
  };

  renderQ();

  timer = setInterval(() => {
    if (submitting) return;
    globalSec--;
    const tp = document.getElementById("qr-timer-pill");
    if (tp) tp.textContent = `⏱️ ${fmtClock(globalSec)}`;
    if (globalSec <= 0) { submitNow(true, lang === "ar" ? "انتهاء وقت الكويز" : "Time expired"); return; }
    if (st.secondsPerQuestion > 0) {
      qSec--;
      const qe = document.getElementById("qr-qsec");
      if (qe) qe.textContent = `${Math.max(0, qSec)}s`;
      if (qSec <= 0) {
        if (currentIdx < qs.length - 1) { currentIdx++; qSec = Number(st.secondsPerQuestion); renderQ(); }
        else submitNow(true, lang === "ar" ? "انتهاء وقت السؤال الأخير" : "Question time expired");
      }
    }
  }, 1000);
}

// =========================================================
// ROUTER & BOOTSTRAP
// =========================================================
function renderApp() {
  applyThemeAndLang();
  if (!hubData) return renderLoginScreen();
  if (route === "courses") return renderCoursesScreen();
  if (route === "course") return renderCourseDetailScreen();
  if (route === "quizzes") return renderQuizzesScreen();
  if (route === "attendance-history") return renderAttendanceHistoryScreen();
  if (route === "notifications") return renderNotificationsScreen();
  if (route === "search") return renderSearchScreen();
  if (route === "schedule") return renderScheduleScreen();
  if (route === "grades") return renderGradesScreen();
  if (route === "profile") return renderProfileScreen();
  return renderHomeScreen();
}

async function bootstrap() {
  applyThemeAndLang();
  const params = new URLSearchParams(window.location.search);
  const qSession = params.get("session");
  const qPin = params.get("pin");
  const qPulse = params.get("pulse");

  const locked = getLockedSid();
  if (!locked) return renderLoginScreen();
  try {
    await fetchHub(locked);
    renderApp();
    if (qSession && qPin) {
      setTimeout(() => openAttendanceWizard(null, { sessionId: qSession, pin: qPin, pulse: qPulse || "" }), 250);
    }
  } catch (e) {
    renderLoginScreen(e.message);
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootstrap);
else bootstrap();
