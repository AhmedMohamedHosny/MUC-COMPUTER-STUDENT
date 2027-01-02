
// MUC_CLEAN_CONFIRM_V101: Sleek In-App Confirmation Dialog (Zero ugly browser "يعرض موقع..." popups!)
window.mucConfirm = function ({ title = "", message = "", confirmText = "", cancelText = "", danger = false } = {}) {
  return new Promise((resolve) => {
    const prev = document.getElementById("muc-clean-confirm-ov");
    if (prev) prev.remove();
    const isEn = (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
    const isDark = document.body.classList.contains("dark") || localStorage.getItem("muc_theme") === "dark";
    const cardBg = isDark ? "#1e293b" : "#ffffff";
    const cardCol = isDark ? "#f8fafc" : "#0f172a";
    const subCol = isDark ? "#94a3b8" : "#475569";
    const brdCol = isDark ? "#334155" : "#e2e8f0";
    const cancelBg = isDark ? "#334155" : "#f1f5f9";
    const okBg = danger ? "#dc2626" : "#8b1a2b";

    const ov = document.createElement("div");
    ov.id = "muc-clean-confirm-ov";
    ov.dir = isEn ? "ltr" : "rtl";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,0.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:18px;animation:fadeIn .15s ease;";
    ov.innerHTML = `
      <div style="width:100%;max-width:360px;background:${cardBg};color:${cardCol};border:1px solid ${brdCol};border-radius:18px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,0.4);font-family:inherit;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
          <div style="width:36px;height:36px;border-radius:12px;background:${danger ? "rgba(220,38,38,0.14)" : "rgba(139,26,43,0.14)"};color:${okBg};display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">
            ${danger ? "⚠️" : "✓"}
          </div>
          <div style="font-size:15.5px;font-weight:800;line-height:1.3;">${String(title || (isEn ? "Confirm Action" : "تأكيد الإجراء")).replace(/</g, "&lt;")}</div>
        </div>
        <p style="margin:0 0 18px;font-size:13.5px;color:${subCol};line-height:1.65;">${String(message || "").replace(/</g, "&lt;")}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
          <button id="mcc-cancel" type="button" style="background:${cancelBg};color:${cardCol};border:1px solid ${brdCol};padding:10px 12px;border-radius:11px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;">${String(cancelText || (isEn ? "Cancel" : "إلغاء")).replace(/</g, "&lt;")}</button>
          <button id="mcc-ok" type="button" style="background:${okBg};color:#ffffff;border:none;padding:10px 12px;border-radius:11px;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;">${String(confirmText || (isEn ? "Confirm" : "تأكيد")).replace(/</g, "&lt;")}</button>
        </div>
      </div>`;
    document.body.appendChild(ov);
    const done = (val) => { ov.remove(); resolve(val); };
    ov.querySelector("#mcc-cancel").onclick = () => done(false);
    ov.querySelector("#mcc-ok").onclick = () => done(true);
    ov.onclick = (e) => { if (e.target === ov) done(false); };
  });
};

import { CONFIG } from "./config.js";

const API = CONFIG.apiBaseUrl;
const MUC_LAT = 29.8437400;
const MUC_LNG = 31.3613829;
const MUC_RADIUS_M = 450;

// =========================================================
// STATE
// =========================================================
let lang = localStorage.getItem("muc_lang") || "ar";
let darkMode = localStorage.getItem("muc_theme") === "dark";
let notifsEnabled = localStorage.getItem("muc_notifs_on") === "1";

let hubData = null;
let route = "home"; // home | courses | attend | schedule | profile | course | quizzes | grades | history | notifications
let prevRoute = "home";
let selectedCourseId = "";
let courseTab = "overview";
let courseSearch = "";
let courseFilter = "all"; // all | low | live | quiz
let courseLayout = "grid"; // grid | list
let courseSort = "name"; // name | code | files
let courseDrawerOpen = false;
let collapsedSections = new Set(); // MUC_CSAI_PORTAL_V7
let selectedDay = new Date().getDay(); // 0..6 or -1
let historyCourseId = "";
let quizFilter = "all"; // all | active | upcoming | done
let readNotifs = new Set(JSON.parse(localStorage.getItem("muc_read_notifs") || "[]"));

// Attendance Flow State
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
// I18N (Pure Arabic or Pure English — Never mixed in one element)
// =========================================================
const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const EN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const T = {
  ar: {
    portalTitle: "بوابة الطالب",
    uniLine: "جامعة مايو بالقاهرة · كلية الحاسبات والذكاء الاصطناعي",
    engFooter: "كلية الحاسبات والذكاء الاصطناعي · جامعة مايو بالقاهرة",
    signIn: "تسجيل الدخول",
    signInSub: "أدخل الرقم الجامعي المدون على بطاقة الطالب.",
    studentId: "الرقم الجامعي",
    deviceNote: "يتم ربط الرقم الجامعي بهذا الجهاز تلقائياً لحماية سجل الحضور والاختبارات.",
    verifying: "جاري التحقق...",
    home: "الرئيسية",
    courses: "المقررات",
    attend: "الحضور",
    schedule: "الجدول",
    profile: "حسابي",
    quizzes: "الاختبارات",
    grades: "الدرجات",
    history: "سجل الحضور",
    notifications: "الإشعارات",
    hello: "مرحباً،",
    liveSession: "محاضرة مفتوحة الآن",
    currentCourse: "المقرر الحالي",
    noCourses: "لا توجد مقررات مسجلة على حسابك بعد.",
    recordAttendance: "سجّل الحضور",
    needsAttention: "محتاج منك",
    seeAll: "عرض الكل",
    noUrgent: "لا توجد مهام عاجلة الآن.",
    academicSummary: "ملخصك الأكاديمي",
    overallAtt: "الحضور الكلي",
    enrolled: "المقررات",
    openQuizzes: "اختبارات متاحة",
    onlineQuizzes: "الاختبارات الإلكترونية",
    gradesReport: "كشف الدرجات",
    gradesSub: "درجات الاختبارات وأعمال السنة",
    historySub: "تفاصيل المحاضرات ونسب الغياب",
    searchCourses: "ابحث باسم المقرر أو الكود",
    all: "الكل",
    lowAtt: "نقص حضور",
    liveNow: "مفتوحة الآن",
    hasQuiz: "اختبار متاح",
    noMatchingCourses: "لا توجد مقررات مطابقة للبحث الحالي.",
    noDaySet: "بدون يوم محدد",
    overview: "نظرة عامة",
    latestFiles: "أحدث الملفات",
    noFilesYet: "لم يتم رفع ملفات لهذا المقرر بعد.",
    noSectionFiles: "لم يضف الدكتور ملفات في هذا القسم بعد.",
    noQuizzesYet: "لا توجد اختبارات منشورة في هذا المقرر حالياً.",
    noGradesYet: "لا توجد درجات منشورة لهذا المقرر حتى الآن.",
    startQuiz: "ابدأ الاختبار",
    submitted: "تم التسليم",
    upcoming: "قادم",
    closed: "منتهي",
    active: "متاح الآن",
    done: "مكتمل",
    pendingGrade: "قيد المراجعة",
    settings: "الإعدادات",
    language: "اللغة",
    langValue: "العربية",
    darkMode: "الوضع الداكن",
    notifsSetting: "الإشعارات",
    enabled: "مفعّل",
    disabled: "مقفول",
    deviceLock: "قفل الجهاز",
    signOut: "تسجيل الخروج",
    signOutConfirm: "هل تريد تسجيل الخروج من هذا الجهاز؟",
    scheduleTitle: "الجدول الدراسي",
    allDays: "جميع الأيام",
    noDayLectures: "لا توجد محاضرات في هذا اليوم",
    showAllCourses: "عرض جميع المقررات",
    attTitle: "تسجيل الحضور",
    step1Label: "الخطوة 1 من 2 · التحقق من الموقع والحماية",
    step2Code: "الخطوة 2 من 2 · رمز الحضور",
    step2Qr: "الخطوة 2 من 2 · مسح QR المحاضرة",
    step3Label: "الخطوة 3 من 3 · تأكيد الشكل البصري",
    codeTab: "رمز الحضور",
    qrTab: "مسح بالكاميرا",
    inCampus: "أنت داخل نطاق الحرم الجامعي",
    outCampus: "أنت خارج نطاق الحرم الجامعي",
    checkingGeo: "جاري التحقق من موقعك الجغرافي...",
    geoTip: "في حال ظهر أنك خارج الحرم، أغلق برامج تغيير الموقع ثم اضغط إعادة الفحص.",
    recheckGeo: "إعادة فحص الموقع",
    nextCode: "التالي: إدخال رمز الحضور",
    enterCodeHint: "أدخل الأرقام الستة المعروضة على شاشة المحاضرة.",
    scanQrHint: "وجّه الكاميرا نحو الرمز المعروض على شاشة القاعة.",
    nextShape: "تأكيد وتسجيل الحضور الآن",
    pickShapeHint: "اختر الشكل الظاهر حالياً على شاشة المحاضرة.",
    confirmAtt: "تأكيد الحضور",
    backToCode: "العودة لتعديل الرمز",
    attSuccess: "تم تسجيل حضورك",
    savedTag: "تم الحفظ",
    backHome: "العودة للرئيسية",
    viewHistory: "عرض سجل الحضور",
    present: "حضر",
    absent: "غائب",
    markAllRead: "تعليم الكل",
    printLog: "طباعة السجل",
    prevSessions: "الجلسات السابقة",
    quizRules: "تعليمات الاختبار",
    accessCode: "رمز دخول الاختبار",
    chooseOne: "اختر إجابة واحدة",
    prev: "السابق",
    next: "التالي",
    submitQuiz: "تسليم الاختبار",
    returnBtn: "العودة"
  },
  en: {
    portalTitle: "Student Portal",
    uniLine: "May University in Cairo · Faculty of Computers & AI",
    engFooter: "Faculty of Computers & AI · May University in Cairo",
    signIn: "Sign in",
    signInSub: "Enter the Student ID printed on your university card.",
    studentId: "Student ID",
    deviceNote: "Your Student ID is locked to this device automatically to protect attendance and quizzes.",
    verifying: "Verifying...",
    home: "Home",
    courses: "Courses",
    attend: "Attendance",
    schedule: "Schedule",
    profile: "Profile",
    quizzes: "Quizzes",
    grades: "Grades",
    history: "Attendance Log",
    notifications: "Notifications",
    hello: "Hello,",
    liveSession: "Live session open",
    currentCourse: "Current course",
    noCourses: "No courses enrolled on your account yet.",
    recordAttendance: "Record attendance",
    needsAttention: "Needs attention",
    seeAll: "View all",
    noUrgent: "No urgent tasks right now.",
    academicSummary: "Academic summary",
    overallAtt: "Attendance",
    enrolled: "Courses",
    openQuizzes: "Open quizzes",
    onlineQuizzes: "Online quizzes",
    gradesReport: "Grades report",
    gradesSub: "Quiz scores and coursework grades",
    historySub: "Lecture records and absence rates",
    searchCourses: "Search by course name or code",
    all: "All",
    lowAtt: "Low attendance",
    liveNow: "Live now",
    hasQuiz: "Quiz open",
    noMatchingCourses: "No courses match your search.",
    noDaySet: "Day not set",
    overview: "Overview",
    latestFiles: "Latest files",
    noFilesYet: "No files uploaded for this course yet.",
    noSectionFiles: "No files added to this section yet.",
    noQuizzesYet: "No quizzes published for this course yet.",
    noGradesYet: "No grades published for this course yet.",
    startQuiz: "Start quiz",
    submitted: "Submitted",
    upcoming: "Upcoming",
    closed: "Closed",
    active: "Open now",
    done: "Completed",
    pendingGrade: "Pending release",
    settings: "Settings",
    language: "Language",
    langValue: "English",
    darkMode: "Dark mode",
    notifsSetting: "Notifications",
    enabled: "Enabled",
    disabled: "Off",
    deviceLock: "Device lock",
    signOut: "Sign out",
    signOutConfirm: "Sign out from this device?",
    scheduleTitle: "Class schedule",
    allDays: "All days",
    noDayLectures: "No classes scheduled on this day",
    showAllCourses: "Show all courses",
    attTitle: "Record attendance",
    step1Label: "Step 1 of 2 · Anti-Spoof Location Check",
    step2Code: "Step 2 of 2 · Session code",
    step2Qr: "Step 2 of 2 · Scan lecture QR",
    step3Label: "Step 3 of 3 · Visual shape",
    codeTab: "Session code",
    qrTab: "Camera scan",
    inCampus: "You are inside campus boundary",
    outCampus: "You are outside campus boundary",
    checkingGeo: "Checking your GPS location...",
    geoTip: "If shown outside campus, disable any VPN and tap recheck location.",
    recheckGeo: "Recheck location",
    nextCode: "Next: Enter session code",
    enterCodeHint: "Enter the 6 digits displayed on the lecture screen.",
    scanQrHint: "Point your camera at the code displayed on the hall screen.",
    nextShape: "Confirm & Record Attendance",
    pickShapeHint: "Select the visual shape currently shown on the lecture screen.",
    confirmAtt: "Confirm attendance",
    backToCode: "Back to code",
    attSuccess: "Attendance recorded",
    savedTag: "Saved",
    backHome: "Back to home",
    viewHistory: "View attendance log",
    present: "Present",
    absent: "Absent",
    markAllRead: "Mark all read",
    printLog: "Print record",
    prevSessions: "Previous sessions",
    quizRules: "Quiz instructions",
    accessCode: "Access code",
    chooseOne: "Select one answer",
    prev: "Previous",
    next: "Next",
    submitQuiz: "Submit quiz",
    returnBtn: "Return"
  }
};

function t(k) { return (T[lang] && T[lang][k]) || T.ar[k] || k; }

function applyDocPrefs() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.body.classList.toggle("dark", darkMode);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", darkMode ? "#0E1318" : "#F6F7F9");
}

// =========================================================
// FLAT MATTE LMS COURSE COLORS (Zero gradients, crisp 1px line art)
// =========================================================
const LMS_COVERS = [
  { color: "linear-gradient(135deg, #7A0C16 0%, #A61B2B 100%)", solid: "#7A0C16", pat: "arcs" },
  { color: "linear-gradient(135deg, #0F3D6E 0%, #1D6FA5 100%)", solid: "#0F3D6E", pat: "grid" },
  { color: "linear-gradient(135deg, #0D5C54 0%, #158A7E 100%)", solid: "#0D5C54", pat: "rings" },
  { color: "linear-gradient(135deg, #3E2A78 0%, #6347B8 100%)", solid: "#3E2A78", pat: "dots" },
  { color: "linear-gradient(135deg, #8A4B08 0%, #C5821A 100%)", solid: "#8A4B08", pat: "arcs" },
  { color: "linear-gradient(135deg, #1E293B 0%, #3B4F6B 100%)", solid: "#1E293B", pat: "grid" }
];

function getCourseCover(seed) {
  let h = 0;
  const s = String(seed || "");
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return LMS_COVERS[h % LMS_COVERS.length];
}

function coverPatternSvg(pat) {
  if (pat === "grid") {
    return `<svg class="course-cover-svg" viewBox="0 0 240 90" preserveAspectRatio="xMidYMid slice"><g stroke="#FFFFFF" stroke-width="1"><path d="M0 30h240M0 60h240M40 0v90M80 0v90M120 0v90M160 0v90M200 0v90"/></g></svg>`;
  }
  if (pat === "rings") {
    return `<svg class="course-cover-svg" viewBox="0 0 240 90" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#FFFFFF" stroke-width="1.5"><circle cx="44" cy="24" r="22"/><circle cx="44" cy="24" r="10"/><circle cx="190" cy="68" r="28"/><circle cx="190" cy="68" r="14"/></g></svg>`;
  }
  if (pat === "dots") {
    return `<svg class="course-cover-svg" viewBox="0 0 240 90" preserveAspectRatio="xMidYMid slice"><g fill="#FFFFFF">${[24,64,104,144,184,224].map((x) => [22,48,74].map((y) => `<circle cx="${x}" cy="${y}" r="2.2"/>`).join("")).join("")}</g></svg>`;
  }
  return `<svg class="course-cover-svg" viewBox="0 0 240 90" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#FFFFFF" stroke-width="1.4"><path d="M0 90 A90 90 0 0 1 90 0"/><path d="M60 90 A90 90 0 0 1 150 0"/><path d="M120 90 A90 90 0 0 1 210 0"/><path d="M180 90 A90 90 0 0 1 240 30"/></g></svg>`;
}

// =========================================================
// LUCIDE LINEAR ICONS (stroke-width 1.75, size 20 or 24)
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
  chevNext: (s = 20) => icon(lang === "ar" ? `<polyline points="15 18 9 12 15 6"/>` : `<polyline points="9 18 15 12 9 6"/>`, s),
  chevBack: (s = 20) => icon(lang === "ar" ? `<polyline points="9 18 15 12 9 6"/>` : `<polyline points="15 18 9 12 15 6"/>`, s),
  download: (s = 20) => icon(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>`, s),
  close: (s = 20) => icon(`<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>`, s),
  mapPin: (s = 20) => icon(`<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>`, s),
  camera: (s = 20) => icon(`<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>`, s),
  hash: (s = 20) => icon(`<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>`, s),
  clipboard: (s = 20) => icon(`<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>`, s),
  chart: (s = 20) => icon(`<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>`, s),
  globe: (s = 20) => icon(`<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>`, s),
  moon: (s = 20) => icon(`<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`, s),
  sun: (s = 20) => icon(`<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>`, s),
  grid: (s = 20) => icon(`<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>`, s),
  list: (s = 20) => icon(`<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>`, s),
  refresh: (s = 20) => icon(`<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>`, s),
  backspace: (s = 20) => icon(`<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/>`, s)
};

// =========================================================
// HELPERS & API
// =========================================================
function formatFullDate(dateObj = new Date()) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  if (lang === "en") return `${EN_DAYS[d.getDay()]}, ${d.getDate()} ${EN_MONTHS[d.getMonth()]}`;
  return `${AR_DAYS[d.getDay()]} ${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
}

function formatShortDate(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  return lang === "en" ? `${d.getDate()} ${EN_MONTHS[d.getMonth()].slice(0, 3)}` : `${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
}

function formatTimeLatin(dateObj = new Date()) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  const h12 = h % 12 || 12;
  const suffix = lang === "en" ? (h >= 12 ? "PM" : "AM") : (h >= 12 ? "م" : "ص");
  return `${h12}:${m} ${suffix}`;
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

let toastHideTimer = null;
function showToast(msg, type = "ok") { // MUC_CSAI_POLISH_V81
  const prev = document.getElementById("app-toast");
  if (prev) prev.remove();
  if (toastHideTimer) clearTimeout(toastHideTimer);
  const el = document.createElement("div");
  el.id = "app-toast";
  el.className = "toast " + type;
  const dot = type === "danger" ? "!" : "✓";
  el.innerHTML = '<span class="toast-ic">' + dot + '</span><span class="toast-msg">' + esc(msg) + '</span>';
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  toastHideTimer = setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => { if (el.parentNode) el.remove(); }, 220);
  }, 2600);
}

function toggleDarkMode() {
  darkMode = !darkMode;
  localStorage.setItem("muc_theme", darkMode ? "dark" : "light");
  applyDocPrefs();
  render();
}

function toggleLang() {
  lang = lang === "ar" ? "en" : "ar";
  localStorage.setItem("muc_lang", lang);
  applyDocPrefs();
  render();
}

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
  if (!days.length) return t("noDaySet");
  const names = lang === "en" ? EN_DAYS : AR_DAYS;
  return days.map((d) => names[d]).join(lang === "en" ? ", " : "، ");
}

function getLockedSid() {
  for (const k of ["muc_csai_locked_sid", "muc_student_id", "studentId"]) {
    const v = (localStorage.getItem(k) || "").trim();
    if (/^\d{5,12}$/.test(v)) return v;
  }
  return "";
}

// MUC_RESILIENT_DEVICE_V89: Triple-redundant Device ID (localStorage + Cookie + IndexedDB)
function _readCookieDevId() {
  try {
    const m = document.cookie.match(/(?:^|;\s*)muc_dev_id=([^;]+)/);
    return m ? decodeURIComponent(m[1]).trim() : "";
  } catch { return ""; }
}
function _writeCookieDevId(val) {
  try {
    document.cookie = "muc_dev_id=" + encodeURIComponent(val) + "; max-age=315360000; path=/; SameSite=Lax; Secure";
  } catch {}
}
function _openDevDb() {
  return new Promise((resolve) => {
    if (!("indexedDB" in window)) return resolve(null);
    try {
      const req = indexedDB.open("muc_csai_persist_v1", 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains("kv")) req.result.createObjectStore("kv");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}
async function _readIdbDevId() {
  const db = await _openDevDb();
  if (!db) return "";
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("kv", "readonly");
      const r = tx.objectStore("kv").get("muc_device_id");
      r.onsuccess = () => resolve(String(r.result || "").trim());
      r.onerror = () => resolve("");
    } catch { resolve(""); }
  });
}
async function _writeIdbDevId(val) {
  const db = await _openDevDb();
  if (!db) return;
  try {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put(val, "muc_device_id");
  } catch {}
}
function _persistDevIdEverywhere(val) {
  if (!val) return;
  try { localStorage.setItem("muc_device_id", val); } catch {}
  _writeCookieDevId(val);
  _writeIdbDevId(val);
}
async function hydrateDeviceId() {
  let d = "";
  try { d = (localStorage.getItem("muc_device_id") || localStorage.getItem("deviceId") || "").trim(); } catch {}
  if (!d) d = _readCookieDevId();
  if (!d) d = await _readIdbDevId();
  if (!d) d = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  _persistDevIdEverywhere(d);
  return d;
}
function getDeviceId() {
  let d = "";
  try { d = (localStorage.getItem("muc_device_id") || localStorage.getItem("deviceId") || "").trim(); } catch {}
  if (!d) d = _readCookieDevId();
  if (!d) d = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  _persistDevIdEverywhere(d);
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
    if (!("geolocation" in navigator)) {
      return resolve({ ok: false, reason: lang === "en" ? "GPS not supported" : "المتصفح لا يدعم تحديد الموقع" });
    }
    const tStart = performance.now();
    const samples = [];
    let firstFixMs = 0;
    let watchId = null;
    let done = false;
    let settleTimer = null;

    let geoNative = true;
    try {
      const fn1 = Function.prototype.toString.call(navigator.geolocation.getCurrentPosition);
      const fn2 = Function.prototype.toString.call(navigator.geolocation.watchPosition);
      if (!fn1.includes("[native code]") || !fn2.includes("[native code]")) geoNative = false;
    } catch { geoNative = false; }

    let tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}

    const finish = (errObj = null) => {
      if (done) return;
      done = true;
      clearTimeout(hardTimer);
      clearTimeout(settleTimer);
      if (watchId !== null) { try { navigator.geolocation.clearWatch(watchId); } catch {} }
      if (samples.length === 0) {
        return resolve({
          ok: false,
          reason: errObj && errObj.code === 1
            ? (lang === "en" ? "Please allow location permission" : "يجب السماح بالوصول إلى الموقع الجغرافي")
            : (lang === "en" ? "Unable to determine accurate GPS position" : "تعذر تحديد موقعك بدقة")
        });
      }
      const best = samples.reduce((a, b) => (b.acc > 0 && (a.acc <= 0 || b.acc < a.acc) ? b : a), samples[0]);
      const spanMs = samples.length >= 2 ? Math.max(0, samples[samples.length - 1].ts - samples[0].ts) : 0;
      const dist = Math.round(haversineMeters(best.lat, best.lng, MUC_LAT, MUC_LNG));
      const telemetry = {
        samples: samples.slice(0, 4),
        spanMs,
        firstFixMs: Math.round(firstFixMs),
        geoNative,
        webdriver: Boolean(navigator.webdriver),
        timezone: tz
      };

      try {
        const sid = (hubData && hubData.student && hubData.student.id) || getLockedSid();
        if (sid && navigator.onLine) {
          fetch(`${API}/api/attendance/geo-probe`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ studentId: sid, lat: best.lat, lng: best.lng, accuracy: best.acc })
          }).catch(() => {});
        }
      } catch {}

      resolve({
        ok: true,
        lat: best.lat,
        lng: best.lng,
        accuracy: Math.round(best.acc || 0),
        distance: dist,
        inside: dist <= MUC_RADIUS_M,
        telemetry
      });
    };

    const hardTimer = setTimeout(() => finish(null), 8500);
    const onPos = (p) => {
      if (done) return;
      if (!firstFixMs) firstFixMs = Math.max(1, performance.now() - tStart);
      samples.push({
        lat: p.coords.latitude,
        lng: p.coords.longitude,
        acc: Number(p.coords.accuracy || 0),
        alt: p.coords.altitude === null || p.coords.altitude === undefined ? null : Number(p.coords.altitude),
        spd: p.coords.speed === null || p.coords.speed === undefined ? null : Number(p.coords.speed),
        ts: Date.now()
      });
      if (samples.length === 1) {
        settleTimer = setTimeout(() => finish(null), 1600);
      } else if (samples.length >= 3 && (samples[samples.length - 1].ts - samples[0].ts) >= 750) {
        finish(null);
      }
    };
    const onErr = (err) => {
      if (samples.length > 0) finish(null);
      else finish(err);
    };

    try {
      watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, timeout: 7500, maximumAge: 0 });
    } catch {
      navigator.geolocation.getCurrentPosition(onPos, onErr, { enableHighAccuracy: true, timeout: 7500, maximumAge: 0 });
    }
  });
}

let isOfflineMode = false;

function _hubCacheKey(studentId) {
  return "muc_csai_hub_cache_v1_" + String(studentId || "").trim();
}
function _saveHubCache(studentId, data) {
  try {
    localStorage.setItem(_hubCacheKey(studentId), JSON.stringify({ savedAt: Date.now(), data }));
  } catch {}
}
function _loadHubCache(studentId) {
  try {
    const raw = localStorage.getItem(_hubCacheKey(studentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.data ? parsed.data : null;
  } catch {
    return null;
  }
}

async function fetchHub(studentId) {
  const tok = localStorage.getItem("muc_csai_student_token") || "";
  try {
    const res = await fetch(`${API}/api/student/hub/${encodeURIComponent(studentId)}`, {
      headers: tok ? { Authorization: `Bearer ${tok}` } : {}
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401 || data.code === "AUTH_REQUIRED") {
        localStorage.removeItem("muc_csai_student_token");
        localStorage.removeItem("muc_csai_locked_sid");
        localStorage.removeItem("muc_student_id");
      }
      throw new Error(data.error || (lang === "en" ? "Student ID not found" : "الرقم الجامعي غير مسجل في المنظومة"));
    }
    hubData = data;
    isOfflineMode = false;
    _saveHubCache(studentId, data);
    localStorage.setItem("muc_csai_locked_sid", studentId);
    localStorage.setItem("muc_student_id", studentId);
    return data;
  } catch (err) {
    const isNetErr = !navigator.onLine || err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(String(err && err.message || ""));
    if (isNetErr) {
      const cached = _loadHubCache(studentId);
      if (cached) {
        hubData = cached;
        isOfflineMode = true;
        return cached;
      }
      throw new Error(
        lang === "en"
          ? "No internet connection. Connect once to sign in and save your courses for offline study."
          : "لا يوجد اتصال بالإنترنت حالياً. يرجى الاتصال بالإنترنت مرة واحدة لتسجيل الدخول وحفظ مقرراتك للأوفلاين."
      );
    }
    throw err;
  }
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
  return { coursesCount: courses.length, overallPct: ses > 0 ? Math.round((att / ses) * 100) : 100, openQz, doneQz };
}

function getActionItems() {
  const rows = [];
  for (const c of (hubData && hubData.courses) || []) {
    if (c.attendance && c.attendance.activeSession && c.attendance.activeSession.status !== "present") {
      rows.push({
        id: `live_${c.id}`,
        title: lang === "en" ? `Live session in ${c.courseName}` : `محاضرة مفتوحة في ${c.courseName}`,
        sub: lang === "en" ? "Record attendance before the session closes" : "سجّل حضورك قبل إغلاق الجلسة",
        status: "ok",
        tag: lang === "en" ? "Open" : "مفتوحة",
        action: () => startAttendanceFlow(c)
      });
    }
    for (const q of c.quizzes || []) {
      if (q.status === "active") {
        rows.push({
          id: `quiz_${q.id}`,
          title: lang === "en" ? `Quiz open: ${q.title}` : `اختبار متاح: ${q.title}`,
          sub: `${c.courseName} · ${q.durationMinutes} ${lang === "en" ? "min" : "دقيقة"}`,
          status: "primary",
          tag: lang === "en" ? "Open" : "متاح",
          action: () => openQuizPreStart(q, c)
        });
      }
    }
    if (c.attendance && c.attendance.totalSessions > 0 && c.attendance.percentage < 75) {
      rows.push({
        id: `low_${c.id}`,
        title: lang === "en" ? `Attendance in ${c.courseName} is ${c.attendance.percentage}%` : `نسبة حضورك في ${c.courseName} هي ${c.attendance.percentage}%`,
        sub: lang === "en" ? "Below the required 75% minimum" : "أقل من الحد الأدنى المطلوب 75%",
        status: "danger",
        tag: lang === "en" ? "Alert" : "تنبيه",
        action: () => { historyCourseId = c.id; navigate("history"); }
      });
    }
  }
  return rows;
}

let notifFilter = "all"; // all | grades | announcements | files

function _hashShort(s) {
  let h = 0;
  const str = String(s || "");
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}

function getAllUpdates() {
  const items = [...getActionItems().map((x) => ({ ...x, category: "urgent" }))];
  for (const c of (hubData && hubData.courses) || []) {
    // 1) All posted gradebook grades & bonus for this student (with exact value in ID so updates re-notify!)
    const gItems = (c.grades && Array.isArray(c.grades.items)) ? c.grades.items : [];
    const seenQuizIds = new Set();
    for (const g of gItems) {
      const isPending = g.status === "pending" || (!g.value && g.status !== "absent");
      if (isPending) continue;
      if (g.quizId) seenQuizIds.add(g.quizId);
      const isAbsent = g.status === "absent" || /^absent$/i.test(String(g.value || ""));
      const valDisplay = isAbsent ? (lang === "en" ? "Absent" : "غائب") : String(g.value);
      const gid = `gb_${c.id}_${_hashShort(g.label)}_${_hashShort(g.value)}`;
      items.push({
        id: gid,
        category: "grades",
        isGrade: true,
        title: lang === "en" ? `New Grade: ${g.label} (${valDisplay})` : `تم رصد درجة جديدة: ${g.label} (${valDisplay})`,
        sub: `${c.courseName} · ${c.courseCode}`,
        status: isAbsent ? "danger" : "ok",
        tag: lang === "en" ? "Grade" : "درجة",
        action: () => openCourse(c.id, "grades")
      });
    }

    // 2) Released quiz scores not already in gradebook
    for (const q of c.quizzes || []) {
      if (q.submission && q.submission.showScore && !seenQuizIds.has(q.id)) {
        items.push({
          id: `grade_${q.id}_${q.submission.score}`,
          category: "grades",
          isGrade: true,
          title: lang === "en" ? `Score released: ${q.title} (${q.submission.score}/${q.submission.totalMarks})` : `ظهرت نتيجة ${q.title} (${q.submission.score}/${q.submission.totalMarks})`,
          sub: `${c.courseName}`,
          status: "ok",
          tag: lang === "en" ? "Quiz" : "نتيجة",
          action: () => openCourse(c.id, "grades")
        });
      }
    }

    // 3) Doctor course announcements
    for (const a of (c.announcements || []).slice(0, 5)) {
      items.push({
        id: `ann_${a.id}`,
        category: "announcements",
        title: a.title || (lang === "en" ? "Course Announcement" : "تنبيه من الدكتور"),
        sub: `${c.courseName}${a.body ? " · " + String(a.body).slice(0, 75) : ""}`,
        status: a.priority === "urgent" ? "danger" : "warn",
        tag: lang === "en" ? "Notice" : "إعلان",
        action: () => openCourse(c.id, "overview")
      });
    }

    // 4) Latest course materials / lectures
    for (const m of (c.materials || []).slice(0, 3)) {
      items.push({
        id: `mat_${m.id}`,
        category: "files",
        title: m.title,
        sub: `${c.courseName}${m.createdAt ? ` · ${formatShortDate(m.createdAt)}` : ""}`,
        status: "",
        tag: lang === "en" ? "File" : "ملف",
        action: () => openCourse(c.id, "overview")
      });
    }
  }
  return items;
}

function checkAndNotifyNewUpdates(studentId) {
  try {
    const key = "muc_seen_updates_v1_" + String(studentId || "");
    const raw = localStorage.getItem(key);
    const updates = getAllUpdates();
    const curIds = updates.map((u) => u.id);

    if (!raw) {
      // First load on this device: seed silently so we only pop alerts for future new grades/notices
      localStorage.setItem(key, JSON.stringify(curIds));
      return;
    }

    const prevSet = new Set(JSON.parse(raw) || []);
    const brandNew = updates.filter((u) => !prevSet.has(u.id));
    if (brandNew.length === 0) return;

    const merged = Array.from(new Set([...prevSet, ...curIds])).slice(-250);
    localStorage.setItem(key, JSON.stringify(merged));

    const newGrades = brandNew.filter((u) => u.isGrade);
    const newAnns = brandNew.filter((u) => u.category === "announcements");
    const highlight = newGrades[0] || newAnns[0] || brandNew[0];

    const headline = newGrades.length > 1
      ? (lang === "en" ? `🎉 ${newGrades.length} new grades posted! Tap the bell to view.` : `🎉 تم رصد ${newGrades.length} درجات جديدة! اضغط على الجرس لمشاهدتها.`)
      : (newGrades.length === 1
          ? `🎉 ${highlight.title} — ${highlight.sub}`
          : `🔔 ${highlight.title} — ${highlight.sub}`);

    if (typeof window.mucShowAlert === "function") {
      window.mucShowAlert(headline, newGrades.length > 0 ? "ok" : "info", { duration: 6000 });
    } else {
      showToast(headline);
    }

    if (navigator.vibrate) {
      try { navigator.vibrate([15, 45, 18]); } catch {}
    }

    if (notifsEnabled && "Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(lang === "en" ? "MUC CSAI Student Portal" : "بوابة الطالب — حاسبات MUC", {
          body: `${highlight.title}\n${highlight.sub}`,
          icon: "./assets/images/logo.png"
        });
      } catch {}
    }
  } catch {}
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

const navStack = [];

async function navigate(next, opts = {}) {
  if (route === "attend" && next !== "attend") {
    await stopQrCamera();
    clearAttTimer();
  }
  const changed = route !== next || (next === "course" && opts.pushSame);
  if (!opts.isBack && changed) {
    navStack.push({ route, selectedCourseId, courseTab });
    if (navStack.length > 25) navStack.shift();
  }
  prevRoute = route;
  route = next;
  if (!opts.isBack && !opts.skipHistory && changed && typeof window.MUC_HISTORY_PUSH === "function") {
    window.MUC_HISTORY_PUSH({ mucKind: "screen", route, selectedCourseId, courseTab });
  }
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function openCourse(cid, tab = "overview", opts = {}) {
  const changed = route !== "course" || selectedCourseId !== cid || courseTab !== tab;
  if (!opts.isBack && changed) {
    navStack.push({ route, selectedCourseId, courseTab });
    if (navStack.length > 25) navStack.shift();
  }
  selectedCourseId = cid;
  courseTab = tab;
  if (!opts.isBack && !opts.skipHistory && changed && typeof window.MUC_HISTORY_PUSH === "function") {
    window.MUC_HISTORY_PUSH({ mucKind: "screen", route: "course", selectedCourseId: cid, courseTab: tab });
  }
  navigate("course", { isBack: true, skipHistory: true });
}

function highlightDeepLinkEl(el) {
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  const prevBox = el.style.boxShadow;
  const prevOut = el.style.outline;
  el.style.transition = "box-shadow .3s ease, outline .3s ease";
  el.style.outline = "2.5px solid #d97706";
  el.style.boxShadow = "0 0 0 6px rgba(245, 158, 11, 0.28)";
  setTimeout(() => {
    el.style.outline = prevOut;
    el.style.boxShadow = prevBox;
  }, 3800);
}

async function applyDeepLinkFromUrl(rawUrl, refreshFirst = false) {
  if (!rawUrl || !hubData) return false;
  let u;
  try { u = new URL(rawUrl, location.origin); } catch { return false; }
  const go = (u.searchParams.get("go") || "").trim().toLowerCase();
  if (!go) return false;

  const cid = (u.searchParams.get("courseId") || "").trim();
  const matId = (u.searchParams.get("matId") || "").trim();
  const quizId = (u.searchParams.get("quizId") || "").trim();

  if (refreshFirst) {
    const sid = getLockedSid();
    if (sid) { try { await fetchHub(sid); } catch {} }
  }

  // Clean query string so reload doesn't re-trigger
  try { history.replaceState(history.state, "", location.pathname); } catch {}

  if (go === "notifications") {
    navigate("notifications");
    return true;
  }
  if (go === "grades") {
    if (cid && (hubData.courses || []).some((c) => c.id === cid)) {
      openCourse(cid, "grades");
    } else {
      navigate("grades");
    }
    return true;
  }
  if (go === "material") {
    const course = (hubData.courses || []).find((c) => c.id === cid);
    if (course) {
      const mat = (course.materials || []).find((m) => m.id === matId);
      if (mat && mat.sectionId) collapsedSections.delete(mat.sectionId);
      else collapsedSections.clear();
      openCourse(cid, "overview");
      setTimeout(() => {
        const row = matId ? document.querySelector(`.mat-row[data-mat-id="${CSS.escape(matId)}"]`) : document.querySelector(".mat-row");
        highlightDeepLinkEl(row);
      }, 140);
      return true;
    }
  }
  if (go === "quiz") {
    const course = (hubData.courses || []).find((c) => c.id === cid);
    if (course) {
      const qSec = getCourseSections(course).find((s) => s.sectionType === "quizzes");
      if (qSec) collapsedSections.delete(qSec.id);
      openCourse(cid, "overview");
      setTimeout(() => {
        const card = quizId ? document.querySelector(`[data-quiz-id="${CSS.escape(quizId)}"]`) : document.querySelector("[data-quiz-id]");
        highlightDeepLinkEl(card);
      }, 140);
      return true;
    } else {
      navigate("quizzes");
      return true;
    }
  }
  if (go === "announcement") {
    if (cid && (hubData.courses || []).some((c) => c.id === cid)) {
      openCourse(cid, "overview");
      setTimeout(() => {
        const annEl = document.querySelector(".course-anns-card, .ann-item, .course-sec-card");
        highlightDeepLinkEl(annEl);
      }, 140);
      return true;
    }
    navigate("notifications");
    return true;
  }
  return false;
}

window.MUC_DEEP_LINK = (url) => applyDeepLinkFromUrl(url, true);
window.MUC_RESTORE_HISTORY = (st) => {
  if (!hubData || !st) return false;
  selectedCourseId = st.selectedCourseId || "";
  courseTab = st.courseTab || "overview";
  const target = st.route || "home";
  if (navStack.length > 0) navStack.pop();
  navigate(target, { isBack: true, skipHistory: true });
  return true;
};
window.MUC_STEP_BACK = () => {
  if (!hubData) return false;
  if (navStack.length > 0) {
    const prev = navStack.pop();
    selectedCourseId = prev.selectedCourseId || "";
    courseTab = prev.courseTab || "overview";
    navigate(prev.route || "home", { isBack: true });
    return true;
  }
  if (route === "course") {
    navigate("courses", { isBack: true });
    return true;
  }
  if (route !== "home") {
    navigate("home", { isBack: true });
    return true;
  }
  return false; // Already at home -> show exit confirmation!
};

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (ev) => {
    if (ev.data && ev.data.type === "MUC_PUSH_NAV" && ev.data.url) {
      applyDeepLinkFromUrl(ev.data.url, true);
    }
  });
}

function startAttendanceFlow(course = null, prefill = {}) {
  attStep = 1;
  attMode = "code";
  attPin = prefill.pin || "";
  attCourseId = course ? course.id : "";
  attSessionId = prefill.sessionId || (course && course.attendance && course.attendance.activeSession ? course.attendance.activeSession.sessionId : "");
  attPulse = "";
  attMethod = prefill.sessionId ? "QR_GEO" : "PIN_GEO";
  attError = "";
  attReceipt = null;
  attGeo = { loading: true, checked: false };
  navigate("attend");
  requestGeo().then((g) => {
    attGeo = { loading: false, checked: true, ...g };
    if (route === "attend" && attStep === 1) {
      if (attPin.length === 6 && g.ok && g.inside) {
        attStep = 2;
        render();
        confirmAttendanceSubmit();
      } else {
        render();
      }
    }
  });
}

// =========================================================
// SHELL WRAPPER (Desktop Sidebar + Main + Mobile Bottom Nav)
// =========================================================
// =========================================================
// مساعدات الملفات (تحميل مباشر من Google Drive + معاينة + يوتيوب)
// =========================================================
function extractGDriveId(url) {
  const s = String(url || "").trim();
  const m1 = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (m1) return m1[1];
  const m2 = s.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (m2) return m2[1];
  return "";
}

function isYouTubeUrl(url) {
  return /(?:youtube\.com\/watch|youtu\.be\/|youtube\.com\/embed)/i.test(String(url || ""));
}

function resolveMaterialLinks(m) {
  const raw = String(m.fileUrl || "").trim();
  const gdId = extractGDriveId(raw);
  if (gdId) {
    return {
      downloadUrl: "https://drive.google.com/uc?export=download&id=" + encodeURIComponent(gdId),
      previewUrl: "https://drive.google.com/file/d/" + encodeURIComponent(gdId) + "/view",
      isDrive: true,
      isVideo: false
    };
  }
  const yt = isYouTubeUrl(raw) || String(m.fileType || "").toLowerCase() === "video";
  return {
    downloadUrl: raw,
    previewUrl: raw,
    isDrive: false,
    isVideo: yt
  };
}

function getFileBadgeInfo(m) {
  const title = String(m.title || "").toLowerCase();
  const url = String(m.fileUrl || "").toLowerCase();
  const ft = String(m.fileType || "").toLowerCase();
  if (isYouTubeUrl(url) || ft === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(url)) {
    return { label: "VIDEO", cls: "badge-video" };
  }
  if (ft === "slides" || /\.(pptx?|key)(\?|$)/i.test(url) || /pptx?|slides|lec/i.test(title)) {
    return { label: "PPTX", cls: "badge-ppt" };
  }
  if (ft === "docx" || /\.docx?(\?|$)/i.test(url)) {
    return { label: "DOCX", cls: "badge-doc" };
  }
  if (ft === "zip" || /\.(zip|rar|7z)(\?|$)/i.test(url)) {
    return { label: "ZIP", cls: "badge-zip" };
  }
  if (ft === "image" || /\.(png|jpe?g|webp)(\?|$)/i.test(url)) {
    return { label: "IMG", cls: "badge-img" };
  }
  if (ft === "pdf" || /\.pdf(\?|$)/i.test(url) || extractGDriveId(url)) {
    return { label: "PDF", cls: "badge-pdf" };
  }
  return { label: "FILE", cls: "badge-link" };
}

function getStudentInitials(name) {
  const parts = String(name || "ST").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name || "ST").slice(0, 2).toUpperCase();
}

function mountShell(activeNavKey, innerScreenHtml) {
  const root = document.getElementById("app");
  root.className = "app-root has-topnav";

  const updates = getAllUpdates();
  const unreadCount = updates.filter((u) => !readNotifs.has(u.id)).length;
  const liveCourse = (hubData.courses || []).find((c) => c.attendance && c.attendance.activeSession);
  const initials = getStudentInitials(hubData.student.name);

  const topNavItems = [
    { key: "home", label: lang === "en" ? "Home" : "الرئيسية", ic: IC.home(18) },
    { key: "courses", label: lang === "en" ? "My Courses" : "مقرراتي", ic: IC.book(18) },
    { key: "attend", label: lang === "en" ? "Attendance" : "تسجيل الحضور", ic: IC.scan(18), live: Boolean(liveCourse) },
    { key: "schedule", label: lang === "en" ? "Schedule" : "الجدول", ic: IC.calendar(18) },
    { key: "quizzes", label: lang === "en" ? "Quizzes" : "الاختبارات", ic: IC.clipboard(18) },
    { key: "grades", label: lang === "en" ? "Grades" : "الدرجات", ic: IC.chart(18) }
  ];

  const bottomTabs = [
    { key: "home", label: t("home"), ic: IC.home(22) },
    { key: "courses", label: lang === "en" ? "Courses" : "مقرراتي", ic: IC.book(22) },
    { key: "attend", label: t("attend"), ic: IC.scan(22), live: Boolean(liveCourse) },
    { key: "schedule", label: t("schedule"), ic: IC.calendar(22) },
    { key: "profile", label: t("profile"), ic: IC.user(22) }
  ];

  root.innerHTML = `
    <header class="portal-topbar">
      <div class="topbar-inner">
        <button type="button" class="topbar-brand" data-nav="home">
          <img src="./assets/images/logo.png" alt="MUC" />
          <div class="topbar-brand-txt">
            <span class="tb-title">${lang === "en" ? "May University" : "جامعة مايو بالقاهرة"}</span>
            <span class="tb-sub">${lang === "en" ? "Computers & AI" : "كلية الحاسبات والذكاء الاصطناعي"}</span>
          </div>
        </button>

        <nav class="topbar-nav" aria-label="Main navigation">
          ${topNavItems.map((it) => `
            <button type="button" class="topnav-btn ${activeNavKey === it.key ? "active" : ""}" data-nav="${it.key}">
              ${it.ic}
              <span>${it.label}</span>
              ${it.live ? '<span class="live-pulse-dot" aria-hidden="true"></span>' : ""}
            </button>`).join("")}
        </nav>

        <div class="topbar-actions">
          <button type="button" id="tb-notifs-btn" class="tb-icon-btn ${activeNavKey === "notifications" ? "active" : ""}" aria-label="${t("notifications")}" title="${t("notifications")}">
            ${IC.bell(19)}
            ${unreadCount > 0 ? `<span class="tb-badge">${unreadCount > 9 ? "9+" : unreadCount}</span>` : ""}
          </button>
          <button type="button" id="tb-theme-btn" class="tb-icon-btn" aria-label="${t("darkMode")}" title="${t("darkMode")}">
            ${darkMode ? IC.sun(19) : IC.moon(19)}
          </button>
          <button type="button" id="tb-lang-btn" class="tb-lang-btn" title="${t("language")}">
            ${lang === "ar" ? "EN" : "عربي"}
          </button>
          <button type="button" class="tb-avatar-btn ${activeNavKey === "profile" ? "active" : ""}" data-nav="profile" title="${esc(hubData.student.name)}">
            <span class="tb-avatar-circle">${esc(initials)}</span>
            <span class="tb-avatar-name">${esc(hubData.student.name.split(/\s+/)[0])}</span>
          </button>
        </div>
      </div>
    </header>

    <div class="main-area">
      ${isOfflineMode ? `
        <div id="muc-offline-bar" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#0f172a;color:#f8fafc;padding:9px 14px;border-radius:12px;margin:10px 14px 0;font-size:12.5px;font-weight:700;border:1px solid rgba(56,189,248,0.35);">
          <span>📡 ${lang === "en" ? "Offline Mode — Open your saved lectures & PDFs without internet" : "وضع الأوفلاين — يمكنك تصفح مقرراتك وفتح المحاضرات المحفوظة بدون إنترنت"}</span>
          <button id="muc-retry-online" type="button" style="background:#0284c7;color:#fff;border:none;padding:5px 12px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;">${lang === "en" ? "↻ Reconnect" : "↻ إعادة الاتصال"}</button>
        </div>
      ` : ""}
      ${(() => {
        const pending = typeof _readOfflineTickets === "function" ? _readOfflineTickets() : [];
        if (!pending.length) return "";
        const codesPreview = pending.map((p) => p.pin || "QR").join(" · ");
        return `
          <div id="muc-off-att-banner" style="background:linear-gradient(135deg,#fffbeb,#fef3c7);color:#78350f;border:1.5px solid #f59e0b;border-radius:14px;padding:12px 14px;margin:10px 16px 4px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;box-shadow:0 4px 14px rgba(245,158,11,0.16);">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
              <span style="width:34px;height:34px;border-radius:10px;background:rgba(217,119,6,0.18);color:#b45309;display:inline-flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;">⏳</span>
              <div style="min-width:0;">
                <div style="font-size:13px;font-weight:800;">${lang === "en" ? `You have (${pending.length}) offline attendance waiting to upload` : `لديك (${pending.length}) حضور أوفلاين محفوظ بانتظار الرفع`}</div>
                <div style="font-size:11.5px;color:#92400e;margin-top:2px;">${lang === "en" ? `Code: ${esc(codesPreview)} · Tap upload once connected` : `الرمز: ${esc(codesPreview)} · اضغط للرفع فور توفر الإنترنت`}</div>
              </div>
            </div>
            <button id="muc-off-sync-btn" type="button" onclick="window.MUC_SYNC_OFFLINE_ATT && window.MUC_SYNC_OFFLINE_ATT()" style="background:#15803d;color:#fff;border:none;padding:9px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap;box-shadow:0 4px 12px rgba(21,128,61,0.25);">
              ${lang === "en" ? "📤 Upload Now" : "📤 رفع حضوري الآن"}
            </button>
          </div>`;
      })()}
      ${innerScreenHtml}
      <footer class="portal-footer">
        <span>${t("engFooter")}</span>
      </footer>
    </div>

    <nav class="bottom-nav" aria-label="Mobile navigation">
      ${bottomTabs.map((tb) => `
        <button type="button" class="bnav-tab ${activeNavKey === tb.key ? "active" : ""}" data-nav="${tb.key}">
          <span class="bnav-icon-wrap">
            ${tb.ic}
            ${tb.live ? '<span class="live-pulse-dot" aria-hidden="true"></span>' : ""}
          </span>
          <span>${tb.label}</span>
        </button>`).join("")}
    </nav>
  `;

  root.querySelectorAll("[data-nav]").forEach((b) => {
    b.onclick = () => {
      courseDrawerOpen = false;
      if (b.dataset.nav === "attend") startAttendanceFlow(null);
      else navigate(b.dataset.nav);
    };
  });
  const nBtn = document.getElementById("tb-notifs-btn");
  if (nBtn) nBtn.onclick = () => navigate("notifications");
  const thBtn = document.getElementById("tb-theme-btn");
  if (thBtn) thBtn.onclick = toggleDarkMode;
  const lgBtn = document.getElementById("tb-lang-btn");
  if (lgBtn) lgBtn.onclick = toggleLang;
  return root;
}

// =========================================================
// SCREEN: LOGIN (Native Mobile App UI v8.6)
// =========================================================
function renderLogin(errMsg = "") {
  const root = document.getElementById("app");
  root.className = "app-root";
  const isEnLang = lang === "en";
  const savedSid = localStorage.getItem("muc_csai_remember_sid") || "";

  root.innerHTML = `
    <div class="mnl-page" dir="${isEnLang ? "ltr" : "rtl"}">
      <div class="muc-wave-pattern"></div>
      <div class="mnl-shell">
        <div class="mnl-hero">
          <div class="muc-wave-pattern"></div>
          <div class="mnl-top-controls">
            <button id="lg-lang" type="button" class="mnl-pill-btn">
              <span>${isEnLang ? "عربي" : "EN"}</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            </button>
            <button id="lg-theme" type="button" class="mnl-pill-btn mnl-pill-icon" aria-label="Theme">
              ${darkMode ? IC.sun(18) : IC.moon(18)}
            </button>
          </div>

          <div class="mnl-logo-glass">
            <div class="mnl-logo-inner">
              <img src="./assets/images/logo.png" alt="MUC" />
            </div>
          </div>

          <div class="mnl-uni-en">May University in Cairo</div>
          <div class="mnl-uni-sub">${isEnLang ? "May University in Cairo · Faculty of Computers &amp; AI" : "جامعة مايو بالقاهرة · كلية الحاسبات والذكاء الاصطناعي"}</div>
          <h1 class="mnl-portal-title">${isEnLang ? "Student Portal" : "بوابة الطالب"}</h1>
          <p class="mnl-portal-sub">${isEnLang ? "Your courses, attendance, and grades, all in one place." : "مقرراتك، حضورك، درجاتك، في مكان واحد."}</p>
        </div>

        <div class="mnl-sheet">
          <h2 class="mnl-sheet-h">${t("signIn")}</h2>
          <p class="mnl-sheet-p">${isEnLang ? "Use your Student ID printed on your university card." : "استخدم رقم الطالب اللي على الكارنيه."}</p>

          ${errMsg ? `<div class="notice-box danger" style="margin-bottom:14px;">${esc(errMsg)}</div>` : ""}

          <div class="mnl-field">
            <label for="sid-input" class="mnl-label">${isEnLang ? "Student ID" : "رقم الطالب"}</label>
            <div class="mnl-input-box">
              <span class="mnl-icon">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </span>
              <input id="sid-input" type="text" inputmode="numeric" dir="ltr" placeholder="25120905" value="${esc(savedSid)}" />
              <span id="sid-ok-mark" class="mnl-check ${/^\d{5,12}$/.test(savedSid) ? "show" : ""}">✓</span>
            </div>
          </div>

          <div class="mnl-field">
            <label for="sid-pass" class="mnl-label">${isEnLang ? "Password" : "كلمة السر"}</label>
            <div class="mnl-input-box">
              <span class="mnl-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </span>
              <input id="sid-pass" type="password" dir="ltr" placeholder="••••••••" autocomplete="current-password" />
              <button id="sid-eye" type="button" class="mnl-eye-btn" aria-label="Toggle password">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          <div class="mnl-row-opts">
            <label class="mnl-remember">
              <input id="sid-remember" type="checkbox" checked />
              <span>${isEnLang ? "Remember me on this device" : "تذكرني على الجهاز"}</span>
            </label>
            <button id="sid-forgot" type="button" class="mnl-forgot">${isEnLang ? "Forgot password?" : "نسيت كلمة السر؟"}</button>
          </div>

          <button id="sid-submit" type="button" class="mnl-submit">
            <span>${t("signIn")}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="${isEnLang ? "9 18 15 12 9 6" : "15 18 9 12 15 6"}"/></svg>
          </button>

          <div class="mnl-sheet-foot">
            <div>${isEnLang ? "Faculty of Computers &amp; AI · May University in Cairo" : "كلية الحاسبات والذكاء الاصطناعي · جامعة مايو بالقاهرة"}</div>
            <div class="mnl-sheet-legal">
              <button id="lg-terms-btn" type="button">${isEnLang ? "Terms &amp; Conditions" : "الشروط والأحكام"}</button>
              <span>•</span>
              <button id="lg-priv-btn" type="button">${isEnLang ? "Privacy Policy" : "سياسة الخصوصية"}</button>
            </div>
            <div class="muc-dev-credit" style="margin-top:2px;">
              <span>${isEnLang ? "Designed &amp; developed by" : "تم تصميم وتطوير الموقع بواسطة"}</span>
              <span class="muc-dev-sig" style="font-size:23px;">Eng : Ahmed M Hosny</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("lg-theme").onclick = toggleDarkMode;
  document.getElementById("lg-lang").onclick = () => {
    toggleLang();
    if (typeof window.mucRefreshFooterLang === "function") setTimeout(window.mucRefreshFooterLang, 40);
  };
  document.getElementById("sid-forgot").onclick = () => window.mucOpenForgotModal && window.mucOpenForgotModal();
  document.getElementById("lg-terms-btn").onclick = () => window.mucOpenLegalModal && window.mucOpenLegalModal("terms");
  document.getElementById("lg-priv-btn").onclick = () => window.mucOpenLegalModal && window.mucOpenLegalModal("privacy");

  const inp = document.getElementById("sid-input");
  const okMark = document.getElementById("sid-ok-mark");
  const passInp = document.getElementById("sid-pass");
  const eyeBtn = document.getElementById("sid-eye");
  const remChk = document.getElementById("sid-remember");
  const btn = document.getElementById("sid-submit");

  inp.oninput = () => {
    const clean = (inp.value || "").replace(/\D/g, "");
    if (/^\d{5,12}$/.test(clean)) okMark.classList.add("show");
    else okMark.classList.remove("show");
  };
  eyeBtn.onclick = () => {
    passInp.type = passInp.type === "password" ? "text" : "password";
  };

  const go = async () => {
    const sid = (inp.value || "").replace(/\D/g, "").trim();
    if (!/^\d{5,12}$/.test(sid)) {
      return renderLogin(lang === "en" ? "Enter a valid numeric Student ID." : "أدخل رقماً جامعياً صحيحاً بالأرقام فقط.");
    }
    if (remChk && remChk.checked) localStorage.setItem("muc_csai_remember_sid", sid);
    else localStorage.removeItem("muc_csai_remember_sid");

    btn.disabled = true;
    btn.textContent = t("verifying");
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
  passInp.onkeydown = (e) => { if (e.key === "Enter") go(); };
  setTimeout(() => inp.focus(), 60);
}

// =========================================================
// SCREEN 1: HOME
// =========================================================
// =========================================================
// SHARED COURSES BROWSER (Card/List + Search + Filter + Sort)
// =========================================================
function renderCourseOverviewBlock(allCourses) {
  const q = courseSearch.trim().toLowerCase();
  let filtered = allCourses.filter((c) => {
    if (courseFilter === "live" && !(c.attendance && c.attendance.activeSession)) return false;
    if (courseFilter === "quiz" && !(c.quizzes || []).some((qz) => qz.status === "active")) return false;
    if (courseFilter === "files" && !(c.materials && c.materials.length > 0)) return false;
    if (q && !(String(c.courseName).toLowerCase().includes(q) || String(c.courseCode).toLowerCase().includes(q) || String(c.doctorName).toLowerCase().includes(q))) return false;
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (courseSort === "code") return String(a.courseCode || "").localeCompare(String(b.courseCode || ""));
    if (courseSort === "files") return (b.materials?.length || 0) - (a.materials?.length || 0);
    return String(a.courseName || "").localeCompare(String(b.courseName || ""), lang === "ar" ? "ar" : "en");
  });

  const gridOrListHtml = filtered.length === 0
    ? `<div class="card empty-card"><p class="t-sub">${t("noMatchingCourses")}</p></div>`
    : courseLayout === "grid"
      ? `<div class="courses-grid">
          ${filtered.map((c) => {
            const cov = getCourseCover(c.id + c.courseCode);
            const activeQzCount = (c.quizzes || []).filter((qz) => qz.status === "active").length;
            const filesCount = (c.materials || []).length;
            const isLive = Boolean(c.attendance && c.attendance.activeSession);
            return `
              <article class="course-card open-course-card" data-cid="${esc(c.id)}" tabindex="0" role="button">
                <div class="course-cover" style="background:${cov.color};">
                  ${coverPatternSvg(cov.pat)}
                  <div class="section-head">
                    <span class="cover-code">${esc(c.courseCode)}</span>
                    ${isLive ? `<span class="cover-live-pill"><span class="live-pulse-dot"></span>${t("liveNow")}</span>` : ""}
                  </div>
                  <span class="cover-doc">${esc(c.doctorName)}</span>
                </div>
                <div class="course-body">
                  <div class="course-title-wrap">
                    <h3 class="course-card-title">${esc(c.courseName)}</h3>
                    <p class="course-card-sub">${esc(getCourseDayLabel(c))}</p>
                  </div>
                  <div class="course-card-meta">
                    <span class="meta-pill">${IC.book(14)} ${filesCount} ${lang === "en" ? "files" : "ملف"}</span>
                    <span class="meta-pill ${activeQzCount > 0 ? "accent" : ""}">${IC.clipboard(14)} ${(c.quizzes || []).length} ${t("quizzes")}</span>
                    <span class="meta-open-arrow">${IC.chevNext(16)}</span>
                  </div>
                </div>
              </article>`;
          }).join("")}
        </div>`
      : `<div class="courses-list">
          ${filtered.map((c) => {
            const cov = getCourseCover(c.id + c.courseCode);
            const filesCount = (c.materials || []).length;
            const isLive = Boolean(c.attendance && c.attendance.activeSession);
            return `
              <div class="course-list-item open-course-card" data-cid="${esc(c.id)}" tabindex="0" role="button">
                <div class="course-list-badge" style="background:${cov.color};">
                  ${coverPatternSvg(cov.pat)}
                  <span style="position:relative;z-index:1;">${esc(c.courseCode)}</span>
                </div>
                <div class="row-main">
                  <span class="course-card-title">${esc(c.courseName)}</span>
                  <span class="course-card-sub">${esc(c.doctorName)} · ${esc(getCourseDayLabel(c))}</span>
                </div>
                <div class="course-list-right">
                  ${isLive ? `<span class="status-chip ok">${t("liveNow")}</span>` : ""}
                  <span class="meta-pill">${filesCount} ${lang === "en" ? "files" : "ملف"}</span>
                  ${IC.chevNext(18)}
                </div>
              </div>`;
          }).join("")}
        </div>`;

  return `
    <section class="overview-panel">
      <div class="overview-head">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <h2 class="overview-title">${lang === "en" ? "Course Overview" : "مقرراتي الدراسية"}</h2>
          <span class="count-pill">${allCourses.length}</span>
        </div>
        <button id="c-refresh" type="button" class="btn-soft-action" title="${lang === "en" ? "Refresh" : "تحديث"}">
          ${IC.refresh(16)}
          <span>${lang === "en" ? "Refresh" : "تحديث"}</span>
        </button>
      </div>

      <div class="overview-controls">
        <div class="search-wrap" style="min-width:210px;flex:1.4;">
          ${IC.search(18)}
          <input id="c-search" class="input" type="text" value="${esc(courseSearch)}" placeholder="${t("searchCourses")}" />
        </div>

        <div class="overview-selects">
          <select id="c-filter-sel" class="ctrl-select" aria-label="Filter">
            <option value="all" ${courseFilter === "all" ? "selected" : ""}>${lang === "en" ? "All Courses" : "كل المقررات"}</option>
            <option value="files" ${courseFilter === "files" ? "selected" : ""}>${lang === "en" ? "With Materials" : "بها محاضرات وملفات"}</option>
            <option value="quiz" ${courseFilter === "quiz" ? "selected" : ""}>${lang === "en" ? "Active Quiz" : "بها اختبار متاح"}</option>
            <option value="live" ${courseFilter === "live" ? "selected" : ""}>${lang === "en" ? "Live Lecture" : "محاضرة مفتوحة الآن"}</option>
          </select>

          <select id="c-sort-sel" class="ctrl-select" aria-label="Sort">
            <option value="name" ${courseSort === "name" ? "selected" : ""}>${lang === "en" ? "Sort by Name" : "ترتيب حسب الاسم"}</option>
            <option value="code" ${courseSort === "code" ? "selected" : ""}>${lang === "en" ? "Sort by Code" : "ترتيب حسب الكود"}</option>
            <option value="files" ${courseSort === "files" ? "selected" : ""}>${lang === "en" ? "Most Content" : "الأكثر ملفات"}</option>
          </select>

          <div class="view-toggle-group">
            <button id="c-view-grid" type="button" class="vt-btn ${courseLayout === "grid" ? "active" : ""}" aria-label="Card view" title="${lang === "en" ? "Cards" : "كروت"}">${IC.grid(17)}</button>
            <button id="c-view-list" type="button" class="vt-btn ${courseLayout === "list" ? "active" : ""}" aria-label="List view" title="${lang === "en" ? "List" : "قائمة"}">${IC.list(17)}</button>
          </div>
        </div>
      </div>

      ${gridOrListHtml}
    </section>
  `;
}

function bindCourseOverviewControls(root, rerenderFn) {
  const gBtn = document.getElementById("c-view-grid");
  const lBtn = document.getElementById("c-view-list");
  if (gBtn) gBtn.onclick = () => { courseLayout = "grid"; rerenderFn(); };
  if (lBtn) lBtn.onclick = () => { courseLayout = "list"; rerenderFn(); };

  const fSel = document.getElementById("c-filter-sel");
  if (fSel) fSel.onchange = (e) => { courseFilter = e.target.value; rerenderFn(); };

  const sSel = document.getElementById("c-sort-sel");
  if (sSel) sSel.onchange = (e) => { courseSort = e.target.value; rerenderFn(); };

  const rBtn = document.getElementById("c-refresh");
  if (rBtn) {
    rBtn.onclick = async () => {
      rBtn.disabled = true;
      await fetchHub(hubData.student.id).catch(() => {});
      rerenderFn();
      showToast(lang === "en" ? "Portal updated" : "تم تحديث المقررات والملفات");
    };
  }

  const sInp = document.getElementById("c-search");
  if (sInp) {
    sInp.oninput = (e) => {
      courseSearch = e.target.value;
      rerenderFn();
      const again = document.getElementById("c-search");
      if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
    };
  }

  root.querySelectorAll(".open-course-card").forEach((el) => {
    const go = () => openCourse(el.dataset.cid, "overview");
    el.onclick = go;
    el.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } };
  });
}

// =========================================================
// SCREEN 1: HOME (Comprehensive Academic Portal)
// =========================================================
function renderHome() {
  const { student, courses } = hubData;
  const stats = getStats();
  const liveCourse = (courses || []).find((c) => c.attendance && c.attendance.activeSession);
  const firstName = student.name.split(/\s+/)[0];

  const html = `
    <main class="screen">
      <section class="portal-welcome-strip">
        <div class="welcome-copy">
          <h1 class="welcome-title">${t("hello")} ${esc(firstName)}</h1>
          <p class="welcome-sub">${formatFullDate()}${student.academicYear ? ` · ${esc(student.academicYear)}` : ""} · ${CONFIG.semester ? esc(CONFIG.semester.name) : ""}</p>
        </div>

        <div class="welcome-actions">
          ${liveCourse ? `
            <button id="home-live-attend" type="button" class="btn-live-pill">
              <span class="live-pulse-dot"></span>
              <span>${lang === "en" ? "Check in:" : "تسجيل حضور:"} ${esc(liveCourse.courseCode)}</span>
            </button>` : ""}
          <button id="home-quick-schedule" type="button" class="btn btn-secondary btn-sm">
            ${IC.calendar(16)} <span>${t("schedule")}</span>
          </button>
        </div>
      </section>

      ${renderCourseOverviewBlock(courses || [])}

      <section class="quick-services-grid">
        <button type="button" class="service-tile" id="home-go-quizzes">
          <div class="service-ic ic-indigo">${IC.clipboard(20)}</div>
          <div class="row-main">
            <span class="service-title">${t("onlineQuizzes")}</span>
            <span class="service-sub">${stats.openQz > 0 ? `${stats.openQz} ${t("active")}` : (lang === "en" ? "View all quizzes" : "عرض الاختبارات الإلكترونية")}</span>
          </div>
          ${IC.chevNext(18)}
        </button>

        <button type="button" class="service-tile" id="home-go-grades">
          <div class="service-ic ic-gold">${IC.chart(20)}</div>
          <div class="row-main">
            <span class="service-title">${t("gradesReport")}</span>
            <span class="service-sub">${t("gradesSub")}</span>
          </div>
          ${IC.chevNext(18)}
        </button>

        <button type="button" class="service-tile" id="home-go-schedule">
          <div class="service-ic ic-teal">${IC.calendar(20)}</div>
          <div class="row-main">
            <span class="service-title">${t("scheduleTitle")}</span>
            <span class="service-sub">${lang === "en" ? "Weekly lectures & sections" : "مواعيد المحاضرات والسكاشن"}</span>
          </div>
          ${IC.chevNext(18)}
        </button>

        <button type="button" class="service-tile" id="home-go-history">
          <div class="service-ic ic-maroon">${IC.scan(20)}</div>
          <div class="row-main">
            <span class="service-title">${t("history")}</span>
            <span class="service-sub">${t("historySub")}</span>
          </div>
          ${IC.chevNext(18)}
        </button>
      </section>
    </main>
  `;

  const root = mountShell("home", html);
  bindCourseOverviewControls(root, renderHome);
  const liveBtn = document.getElementById("home-live-attend");
  if (liveBtn && liveCourse) liveBtn.onclick = () => startAttendanceFlow(liveCourse);
  document.getElementById("home-quick-schedule").onclick = () => navigate("schedule");
  document.getElementById("home-go-quizzes").onclick = () => navigate("quizzes");
  document.getElementById("home-go-grades").onclick = () => navigate("grades");
  document.getElementById("home-go-schedule").onclick = () => navigate("schedule");
  document.getElementById("home-go-history").onclick = () => navigate("history");
}

// =========================================================
// SCREEN 2: COURSES
// =========================================================
function renderCourses() {
  const all = (hubData && hubData.courses) || [];
  const html = `
    <main class="screen">
      ${renderCourseOverviewBlock(all)}
    </main>
  `;
  const root = mountShell("courses", html);
  bindCourseOverviewControls(root, renderCourses);
}

// =========================================================
// SCREEN 3: COURSE DETAIL (Matte LMS Header + 2-Col Desktop Layout)
// =========================================================
function getCourseSections(course) {
  if (Array.isArray(course.sections) && course.sections.length) return course.sections;
  return [
    { id: "lectures", title: "Lectures", sectionType: "lectures" },
    { id: "sheets", title: "Sheets", sectionType: "sheets" },
    { id: "assignments", title: "Assignments", sectionType: "assignments" },
    { id: "quizzes", title: "Online Quizzes", sectionType: "quizzes" }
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
  if (lang === "en") return sec.title;
  const map = { general: "عام", lectures: "المحاضرات", sheets: "الشيتات", assignments: "الواجبات", quizzes: "الاختبارات" };
  if (sec.sectionType && map[sec.sectionType] && /^(General|Lectures|Sheets|Assignments|Online Quizzes)$/i.test(String(sec.title || "").trim())) {
    return map[sec.sectionType];
  }
  return sec.title;
}


// MUC_LOCAL_FILE_HISTORY_V108: 100% Local "Last Opened File" Tracker (Zero D1 Writes!)
const FILE_OPEN_KEY = "muc_file_last_opened_v1";
function _getFileOpenMap() {
  try { return JSON.parse(localStorage.getItem(FILE_OPEN_KEY) || "{}") || {}; } catch { return {}; }
}
window.mucRecordFileOpened = function (fileKeyOrUrl) {
  if (!fileKeyOrUrl) return;
  try {
    const map = _getFileOpenMap();
    const raw = String(fileKeyOrUrl);
    const idM = raw.match(/\/files\/([dw])\/([^/?#]+)/i) || raw.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) || raw.match(/[?&]id=([a-zA-Z0-9_-]+)/i);
    const k = idM ? (idM[2] || idM[1]) : raw;
    map[k] = Date.now();
    localStorage.setItem(FILE_OPEN_KEY, JSON.stringify(map));
  } catch {}
};
function getFileLastOpenedMs(m) {
  const map = _getFileOpenMap();
  const raw = String(m.fileUrl || "");
  const gdId = extractGDriveId(raw);
  const wM = raw.match(/\/api\/lms\/files\/([^/?#]+)/i);
  const key = gdId || (wM ? decodeURIComponent(wM[1]) : raw);
  return Number(map[key] || map[m.id] || 0);
}
function formatAgoShort(tsMs) {
  if (!tsMs) return "";
  const diff = Math.max(0, Date.now() - tsMs);
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (lang === "en") {
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`;
    if (days < 7) return `${days}d ago`;
    return formatShortDate(tsMs);
  }
  if (mins < 1) return "الآن";
  if (mins < 60) return `منذ ${mins} د`;
  if (hrs < 24) return `منذ ${hrs} س`;
  if (days < 7) return `منذ ${days} يوم`;
  return formatShortDate(tsMs);
}

function renderMaterialRow(m) {
  const links = resolveMaterialLinks(m);
  const badge = getFileBadgeInfo(m);
  const dlLabel = links.isVideo ? (lang === "en" ? "Watch" : "مشاهدة") : (lang === "en" ? "Download" : "تحميل");
  const prevLabel = lang === "en" ? "Preview" : "معاينة";
  const isUpdated = Number(m.updatedAt) > Number(m.createdAt || 0) + 60000;
  const lastOpenMs = getFileLastOpenedMs(m);
  const lastOpenTxt = lastOpenMs ? (lang === "en" ? `Last opened: ${formatAgoShort(lastOpenMs)}` : `آخر فتح: ${formatAgoShort(lastOpenMs)}`) : "";
  const subBase = m.description ? esc(m.description) : (m.createdAt ? formatShortDate(m.createdAt) : "");
  const updatedPill = isUpdated
    ? `<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(2,132,199,0.12);color:#0369a1;border:1px solid rgba(2,132,199,0.28);padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:800;margin-inline-start:6px;">${lang === "en" ? "Updated" : "محدّث من الدكتور"}</span>`
    : "";
  return `
    <div class="mat-row" data-mat-id="${esc(m.id)}">
      <a class="mat-main-link" href="${esc(links.downloadUrl)}" target="_blank" rel="noopener" onclick="window.mucRecordFileOpened && window.mucRecordFileOpened('${esc(links.downloadUrl)}')">
        <span class="file-badge ${badge.cls}">${badge.label}</span>
        <div class="row-main">
          <span class="mat-title">${esc(m.title)}${updatedPill}</span>
          <span class="mat-sub">${subBase}${lastOpenTxt ? `${subBase ? " · " : ""}<span style="color:var(--primary,#8b1a2b);font-weight:700;">${esc(lastOpenTxt)}</span>` : ""}</span>
        </div>
      </a>
      <div class="mat-actions">
        ${links.isDrive ? `<a class="mat-btn-preview" href="${esc(links.previewUrl)}" target="_blank" rel="noopener">${prevLabel}</a>` : ""}
        <a class="mat-btn-dl" href="${esc(links.downloadUrl)}" target="_blank" rel="noopener">
          ${IC.download(15)}
          <span>${dlLabel}</span>
        </a>
      </div>
    </div>`;
}

function renderCourseDetail() {
  const course = (hubData.courses || []).find((c) => c.id === selectedCourseId);
  if (!course) return navigate("courses");

  const cov = getCourseCover(course.id + course.courseCode);
  const att = course.attendance || { percentage: 0, attendedCount: 0, totalSessions: 0 };
  const low = att.totalSessions > 0 && att.percentage < 75;
  const sections = getCourseSections(course);

  // بناء القائمة الجانبية الخاصة بالمقرر فقط
  const sidebarNavHtml = `
    <div class="cs-sidebar-inner">
      <button type="button" class="cs-back-btn" id="cd-back-side">
        ${IC.chevBack(17)}
        <span>${lang === "en" ? "All Courses" : "العودة للمقررات"}</span>
      </button>

      <div class="cs-course-mini">
        <span class="cs-code-tag" style="background:${cov.solid || "#7A0C16"};">${esc(course.courseCode)}</span>
        <div class="cs-mini-name">${esc(course.courseName)}</div>
      </div>

      <div class="cs-nav-list">
        <button type="button" class="cs-nav-item ${courseTab === "overview" ? "active" : ""}" data-ct="overview">
          <span>${lang === "en" ? "All Course Sections" : "جميع أقسام المقرر"}</span>
          <span class="cs-count">${(course.materials || []).length + (course.quizzes || []).length}</span>
        </button>

        ${sections.map((sec) => {
          const items = getSectionItems(course, sec);
          const secKey = "sec:" + sec.id;
          const isAct = courseTab === secKey;
          return `
            <div class="cs-nav-group">
              <button type="button" class="cs-nav-item ${isAct ? "active" : ""}" data-ct="${esc(secKey)}">
                <span class="cs-nav-label">${esc(localizeSectionTitle(sec))}</span>
                <span class="cs-count">${items.length}</span>
              </button>
              ${items.length > 0 && sec.sectionType !== "quizzes" ? `
                <div class="cs-sub-items">
                  ${items.slice(0, 6).map((m) => {
                    const lk = resolveMaterialLinks(m);
                    return `<a class="cs-sub-link" href="${esc(lk.downloadUrl)}" target="_blank" rel="noopener">${esc(m.title)}</a>`;
                  }).join("")}
                </div>` : ""}
            </div>`;
        }).join("")}

        <div class="cs-nav-divider"></div>

        <button type="button" class="cs-nav-item ${courseTab === "grades" ? "active" : ""}" data-ct="grades">
          <span>${t("grades")}</span>
        </button>

        <button type="button" class="cs-nav-item" id="cd-side-history">
          <span>${t("history")}</span>
          <span class="cs-count">${att.percentage}%</span>
        </button>
      </div>
    </div>
  `;

  // بناء محتوى المقرر
  let mainContent = "";
  if (courseTab === "overview") {
    mainContent = sections.map((sec) => {
      const items = getSectionItems(course, sec);
      const isCollapsed = collapsedSections.has(course.id + ":" + sec.id);
      const secTitle = localizeSectionTitle(sec);
      return `
        <section class="course-sec-card">
          <button type="button" class="acc-head" data-acc="${esc(sec.id)}" aria-expanded="${!isCollapsed}">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <h2 class="acc-title">${esc(secTitle)}</h2>
            </div>
            <span class="acc-arrow-pill ${isCollapsed ? "collapsed" : ""}" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
            </span>
          </button>
          ${isCollapsed ? "" : `
            <div class="acc-body">
              ${sec.sectionType === "quizzes"
                ? (items.length === 0 ? `<p class="t-sub acc-empty">${t("noQuizzesYet")}</p>` : `<div style="display:flex;flex-direction:column;gap:10px;">${items.map((q) => renderQuizCard(q, course)).join("")}</div>`)
                : (items.length === 0 ? `<p class="t-sub acc-empty">${t("noSectionFiles")}</p>` : `<div class="mat-list">${items.map(renderMaterialRow).join("")}</div>`)}
            </div>`}
        </section>`;
    }).join("");
  } else if (courseTab === "grades") {
    const manual = (course.grades && course.grades.items) || [];
    const syncedIds = new Set(manual.map((g) => g.quizId).filter(Boolean));
    const quizExtra = (course.quizzes || []).filter((q) => q.submission && !syncedIds.has(q.id));
    mainContent = `
      <section class="course-sec-card">
        <div class="acc-head static-head">
          <h2 class="acc-title">${t("grades")}</h2>
        </div>
        <div class="acc-body">
          ${manual.length === 0 && quizExtra.length === 0 ? `<p class="t-sub acc-empty">${t("noGradesYet")}</p>` : `
            <div class="list-card" style="border:none;box-shadow:none;">
              ${manual.map((g) => {
                const isPending = g.status === "pending" || (!g.value && g.status !== "absent");
                const isAbsent = g.status === "absent" || /^absent$/i.test(String(g.value || ""));
                const isBonus = g.status === "bonus";
                const subLbl = isPending
                  ? (lang === "en" ? (g.max ? `Max mark: ${g.max} · Will be posted soon` : "Will be posted soon") : (g.max ? `الدرجة العظمى: ${g.max} · ستُعلن قريباً` : "سيتم رصد الدرجة قريباً"))
                  : t("gradesReport");
                const valHtml = isPending
                  ? `<span style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;white-space:nowrap;">⏳ ${lang === "en" ? "Pending · Soon" : "قيد الرصد · قريباً"}</span>`
                  : isAbsent
                    ? `<span style="background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:800;white-space:nowrap;">${lang === "en" ? "Absent" : "غائب"}</span>`
                    : isBonus
                      ? `<span style="background:#dcfce7;color:#166534;border:1px solid #86efac;padding:4px 10px;border-radius:999px;font-size:12.5px;font-weight:800;direction:ltr;">${esc(g.value)}</span>`
                      : `<span class="t-title" style="direction:ltr;">${esc(g.value)}</span>`;
                return `
                <div class="list-row static">
                  <div class="row-main">
                    <span class="row-line-1">${esc(g.label)}</span>
                    <span class="row-line-2">${subLbl}</span>
                  </div>
                  ${valHtml}
                </div>`;
              }).join("")}
              ${quizExtra.map((q) => `
                <div class="list-row static">
                  <div class="row-main">
                    <span class="row-line-1">${esc(q.title)}</span>
                    <span class="row-line-2">${t("onlineQuizzes")}</span>
                  </div>
                  <span class="t-title">${q.submission.showScore ? `${q.submission.score} / ${q.submission.totalMarks}` : t("pendingGrade")}</span>
                </div>`).join("")}
            </div>`}
        </div>
      </section>`;
  } else if (courseTab.startsWith("sec:")) {
    const sec = sections.find((s) => s.id === courseTab.slice(4));
    const items = sec ? getSectionItems(course, sec) : [];
    mainContent = `
      <section class="course-sec-card">
        <div class="acc-head static-head">
          <h2 class="acc-title">${esc(sec ? localizeSectionTitle(sec) : "")}</h2>
        </div>
        <div class="acc-body">
          ${sec && sec.sectionType === "quizzes"
            ? (items.length === 0 ? `<p class="t-sub acc-empty">${t("noQuizzesYet")}</p>` : `<div style="display:flex;flex-direction:column;gap:10px;">${items.map((q) => renderQuizCard(q, course)).join("")}</div>`)
            : (items.length === 0 ? `<p class="t-sub acc-empty">${t("noSectionFiles")}</p>` : `<div class="mat-list">${items.map(renderMaterialRow).join("")}</div>`)}
        </div>
      </section>`;
  }

  const mobilePills = [
    { key: "overview", label: lang === "en" ? "All Sections" : "الكل" },
    ...sections.map((s) => ({ key: "sec:" + s.id, label: localizeSectionTitle(s) })),
    { key: "grades", label: t("grades") }
  ];

  const html = `
    <main class="screen course-workspace-screen">
      <!-- شريط الموبايل العلوي داخل المقرر (أقسام المقرر + رجوع) -->
      <div class="mobile-course-bar">
        <button type="button" id="cd-mobile-drawer-btn" class="btn-soft-action">
          ${IC.list(17)}
          <span>${lang === "en" ? "Course Index" : "أقسام المقرر"}</span>
        </button>
        <button type="button" id="cd-back-mobile" class="btn-soft-action">
          ${IC.chevBack(16)}
          <span>${lang === "en" ? "Courses" : "المقررات"}</span>
        </button>
      </div>

      <div class="mobile-sec-pills">
        ${mobilePills.map((p) => `<button type="button" class="chip ${courseTab === p.key ? "active" : ""}" data-ct="${esc(p.key)}">${esc(p.label)}</button>`).join("")}
      </div>

      <!-- الدرج الجانبي على الموبايل -->
      ${courseDrawerOpen ? `
        <div class="cs-drawer-backdrop" id="cd-drawer-backdrop">
          <aside class="cs-drawer-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--border);margin-bottom:10px;">
              <strong>${lang === "en" ? "Course Sections" : "فهرس المقرر"}</strong>
              <button type="button" id="cd-close-drawer" class="icon-btn" style="width:34px;height:34px;">${IC.close(16)}</button>
            </div>
            ${sidebarNavHtml}
          </aside>
        </div>` : ""}

      <div class="course-workspace-grid">
        <!-- القائمة الجانبية داخل صفحة المقرر فقط (Desktop) -->
        <aside class="course-only-sidebar">
          ${sidebarNavHtml}
        </aside>

        <!-- محتوى المقرر الرئيسي -->
        <div class="course-workspace-main">
          <div class="course-cover-lg" style="background:${cov.color};">
            ${coverPatternSvg(cov.pat)}
            <div class="section-head" style="flex-wrap:wrap;gap:8px;">
              <span class="cover-code">${esc(course.courseCode)}</span>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button id="cd-attend" type="button" class="btn-cover-action">${IC.scan(15)} <span>${t("recordAttendance")}</span></button>
              </div>
            </div>
            <h1 class="course-hero-title">${esc(course.courseName)}</h1>
            <p class="course-hero-sub">${esc(course.doctorName)} · ${esc(getCourseDayLabel(course))} · ${t("attend")}: ${att.percentage}%</p>
          </div>

          <div id="cd-offline-pack-slot"></div>
          <div class="course-sections-stack">
            ${mainContent}
          </div>
        </div>
      </div>
    </main>
  `;

  const root = mountShell("courses", html);
  if (window.MUC_OFFLINE_BATCH) window.MUC_OFFLINE_BATCH.mountCourseOfflineBar(document.getElementById("cd-offline-pack-slot"), course.materials || []);

  const goCourses = () => { courseDrawerOpen = false; navigate("courses"); };
  const b1 = document.getElementById("cd-back-side");
  const b2 = document.getElementById("cd-back-mobile");
  if (b1) b1.onclick = goCourses;
  if (b2) b2.onclick = goCourses;

  root.querySelectorAll("[data-ct]").forEach((b) => {
    b.onclick = () => {
      courseTab = b.dataset.ct;
      courseDrawerOpen = false;
      renderCourseDetail();
    };
  });

  root.querySelectorAll("[data-acc]").forEach((b) => {
    b.onclick = () => {
      const k = course.id + ":" + b.dataset.acc;
      if (collapsedSections.has(k)) collapsedSections.delete(k);
      else collapsedSections.add(k);
      renderCourseDetail();
    };
  });

  const drawerBtn = document.getElementById("cd-mobile-drawer-btn");
  if (drawerBtn) drawerBtn.onclick = () => { courseDrawerOpen = true; renderCourseDetail(); };
  const closeDrawer = document.getElementById("cd-close-drawer");
  if (closeDrawer) closeDrawer.onclick = () => { courseDrawerOpen = false; renderCourseDetail(); };
  const backdrop = document.getElementById("cd-drawer-backdrop");
  if (backdrop) backdrop.onclick = (e) => { if (e.target === backdrop) { courseDrawerOpen = false; renderCourseDetail(); } };

  const attBtn = document.getElementById("cd-attend");
  if (attBtn) attBtn.onclick = () => startAttendanceFlow(course);
  root.querySelectorAll("#cd-side-history").forEach((el) => {
    el.onclick = () => { courseDrawerOpen = false; historyCourseId = course.id; navigate("history"); };
  });

  bindQuizButtons(root, course);
}

// =========================================================
// SCREEN 4: ATTENDANCE (3 Steps: Location -> Code/QR -> Visual Shape -> Receipt)
// =========================================================

// =========================================================
// MUC_OFFLINE_ATT_V102: Full Offline QR Attendance Ticket Queue & Auto-Sync
// =========================================================
const OFF_TICKET_KEY = "muc_offline_att_tickets_v1";

function _readOfflineTickets() {
  try {
    const arr = JSON.parse(localStorage.getItem(OFF_TICKET_KEY) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function _writeOfflineTickets(arr) {
  try { localStorage.setItem(OFF_TICKET_KEY, JSON.stringify(arr.slice(-30))); } catch {}
}

async function handleOfflineQrTicket(parsed) {
  const sid = (hubData && hubData.student && hubData.student.id) || getLockedSid();
  if (!sid) return renderLogin();
  const ticket = {
    sessionId: parsed.sessionId,
    courseId: parsed.courseId || "",
    token: parsed.token || "",
    pin: parsed.pin || "",
    lec: Number(parsed.lec) || 1,
    scannedAt: Number(parsed.ts) || Date.now(),
    studentId: sid,
    deviceId: getDeviceId(),
    deviceName: (navigator.userAgent || "").slice(0, 110),
    lat: attGeo && attGeo.ok ? attGeo.lat : null,
    lng: attGeo && attGeo.ok ? attGeo.lng : null
  };

  // Persist locally first so even if internet is off or drops mid-request, student attendance is 100% safe
  const list = _readOfflineTickets().filter((t) => !(t.sessionId === ticket.sessionId && t.studentId === ticket.studentId));
  list.push(ticket);
  _writeOfflineTickets(list);

  if (navigator.onLine) {
    try {
      const res = await fetch(`${API}/api/attendance/offline-redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ticket)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        _writeOfflineTickets(_readOfflineTickets().filter((t) => !(t.sessionId === ticket.sessionId && t.studentId === ticket.studentId)));
        attReceipt = {
          ...data,
          courseName: data.courseName || (hubData?.courses || []).find((c) => String(c.id) === String(ticket.courseId))?.courseName || ""
        };
        attStep = 4;
        renderAttendance();
        showToast(data.message || (lang === "en" ? "Offline attendance recorded!" : "تم تسجيل حضورك الأوفلاين بنجاح!"), "success");
        return;
      }
      if (res.status === 400 || res.status === 403) {
        _writeOfflineTickets(_readOfflineTickets().filter((t) => !(t.sessionId === ticket.sessionId && t.studentId === ticket.studentId)));
        attError = data.error || (lang === "en" ? "Invalid offline QR code." : "رمز الباركود الأوفلاين غير صالح.");
        renderAttendance();
        showToast(attError, "danger");
        return;
      }
    } catch (_) {}
  }

  // Saved offline -> show instant confirmation & auto-sync when online!
  const cObj = (hubData?.courses || []).find((c) => String(c.id) === String(ticket.courseId));
  attReceipt = {
    ok: true,
    offlineQueued: true,
    sessionId: ticket.sessionId,
    courseId: ticket.courseId,
    courseName: cObj ? cObj.courseName : "",
    recordedAtMs: ticket.scannedAt
  };
  attStep = 4;
  renderAttendance();
  showToast(
    lang === "en"
      ? "⏳ Saved offline! Your attendance will sync automatically once internet returns."
      : "⏳ تم حفظ حضورك أوفلاين بنجاح! سيُرفع ويُعتمد تلقائياً فور عودة الإنترنت.",
    "success"
  );
}

let _syncingOfflineTkts = false;

async function syncPendingOfflineTickets(isManual = false) {
  const tickets = _readOfflineTickets();
  if (!tickets.length) {
    if (isManual) showToast(lang === "en" ? "No pending offline attendance to upload." : "لا يوجد حضور أوفلاين بانتظار الرفع.", "info");
    return;
  }
  if (!navigator.onLine) {
    if (isManual) {
      showToast(
        lang === "en"
          ? "Connect to Wi-Fi or mobile data first, then tap Upload."
          : "اتصل بالواي فاي أو بيانات الموبايل أولاً ثم اضغط على زر الرفع.",
        "danger"
      );
    }
    return;
  }
  if (_syncingOfflineTkts) return;
  _syncingOfflineTkts = true;

  const btn = document.getElementById("muc-off-sync-btn");
  const rBtn = document.getElementById("att-off-upload-now");
  if (btn) { btn.disabled = true; btn.textContent = lang === "en" ? "⏳ Uploading..." : "⏳ جاري الرفع..."; }
  if (rBtn) { rBtn.disabled = true; rBtn.textContent = lang === "en" ? "⏳ Uploading..." : "⏳ جاري رفع الحضور..."; }

  const remaining = [];
  let recordedCnt = 0;
  let queuedForDocCnt = 0;
  let lastErr = "";

  try {
    for (const tkt of tickets) {
      try {
        const res = await fetch(`${API}/api/attendance/offline-redeem`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(tkt)
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          if (data.status === "queued_for_doctor") queuedForDocCnt++;
          else recordedCnt++;
        } else if (res.status === 403) {
          lastErr = data.error || "";
        } else if (res.status === 400) {
          lastErr = data.error || "";
          // Only drop if token/PIN is explicitly expired; keep on temporary mismatch so user sees clear retry
          if (/\u063a\u064a\u0631 \u0635\u0627\u0644\u062d|\u0645\u0646\u062a\u0647\u064a/.test(lastErr)) { /* drop invalid */ } else { remaining.push(tkt); }
        } else {
          remaining.push(tkt);
        }
      } catch {
        remaining.push(tkt);
      }
    }
    _writeOfflineTickets(remaining);

    if (recordedCnt > 0) {
      const sid = (hubData && hubData.student && hubData.student.id) || getLockedSid();
      if (sid) await fetchHub(sid).catch(() => {});
      if (attReceipt && attReceipt.offlineQueued) {
        attReceipt.offlineQueued = false;
        attReceipt.status = "recorded";
      }
      render();
      showToast(
        lang === "en"
          ? `✅ Uploaded & confirmed ${recordedCnt} attendance record(s) successfully!`
          : `✅ تم رفع واعتماد حضورك (${recordedCnt}) بنجاح وظهر في سجل الحضور!`,
        "success"
      );
    } else if (queuedForDocCnt > 0) {
      if (attReceipt && attReceipt.offlineQueued) {
        attReceipt.offlineQueued = false;
        attReceipt.status = "queued_for_doctor";
      }
      render();
      showToast(
        lang === "en"
          ? "☁️ Uploaded to server! It will turn Present automatically once the doctor connects."
          : "☁️ تم رفع تذكرتك للسيرفر بنجاح! ستتحول إلى «حضر ✓» تلقائياً بمجرد اتصال الدكتور بالنت.",
        "success"
      );
    } else if (lastErr && isManual) {
      render();
      showToast(lastErr, "danger");
    } else if (isManual) {
      render();
      showToast(lang === "en" ? "Still waiting for network — try again in a moment." : "تعذر الوصول للسيرفر حالياً، حاول مرة أخرى بعد لحظة.", "danger");
    }
  } finally {
    _syncingOfflineTkts = false;
    const b1 = document.getElementById("muc-off-sync-btn");
    if (b1) { b1.disabled = false; b1.textContent = lang === "en" ? "Upload Now" : "\u0631\u0641\u0639 \u062d\u0636\u0648\u0631\u064a \u0627\u0644\u0622\u0646"; }
    const b2 = document.getElementById("att-off-upload-now");
    if (b2) { b2.disabled = false; b2.textContent = lang === "en" ? "Upload & Confirm Attendance Now" : "\u0631\u0641\u0639 \u0648\u0627\u0639\u062a\u0645\u0627\u062f \u062d\u0636\u0648\u0631\u064a \u0627\u0644\u0622\u0646"; }
  }
}

async function redeemOfflinePinOnline(pin, sessionId = "", courseId = "", courseName = "") {
  const sid = (hubData && hubData.student && hubData.student.id) || getLockedSid();
  if (!sid) return renderLogin();
  const payload = {
    sessionId: String(sessionId || ""),
    courseId: String(courseId || ""),
    token: "",
    pin: String(pin || "").replace(/\D/g, ""),
    lec: 1,
    scannedAt: Date.now(),
    studentId: sid,
    deviceId: getDeviceId(),
    deviceName: (navigator.userAgent || "").slice(0, 110),
    lat: attGeo && attGeo.ok ? attGeo.lat : null,
    lng: attGeo && attGeo.ok ? attGeo.lng : null
  };
  try {
    const res = await fetch(`${API}/api/attendance/offline-redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      if (data.status === "recorded") await fetchHub(sid).catch(() => {});
      attError = "";
      attReceipt = {
        ...data,
        courseName: data.courseName || courseName || (hubData?.courses || []).find((c) => String(c.id) === String(data.courseId || courseId))?.courseName || ""
      };
      clearAttTimer();
      attStep = 4;
      renderAttendance();
      showToast(data.message || (lang === "en" ? "✅ Attendance confirmed!" : "✅ تم تسجيل واعتماد حضورك بنجاح!"), "success");
      return true;
    }
    attError = data.error || (lang === "en" ? "Invalid offline code." : "كود الحضور غير صالح.");
    renderAttendance();
    showToast(attError, "danger");
    return false;
  } catch {
    await saveOfflinePinTicket(pin, sessionId, courseId);
    return true;
  }
}

window.addEventListener("online", () => { setTimeout(() => syncPendingOfflineTickets(false), 600); });
window.MUC_SYNC_OFFLINE_ATT = () => syncPendingOfflineTickets(true);

// Global Anti-Copy & Anti-Selection Lock (blocks text selection, copying & Android Touch-to-Search popup)
(function installNoCopyLock() {
  if (window.__mucNoCopyInstalled) return;
  window.__mucNoCopyInstalled = true;
  const allowEl = (t) => Boolean(t && t.closest && t.closest("input, textarea"));
  document.addEventListener("copy", (e) => { if (!allowEl(e.target)) e.preventDefault(); }, true);
  document.addEventListener("cut", (e) => { if (!allowEl(e.target)) e.preventDefault(); }, true);
  document.addEventListener("contextmenu", (e) => { if (!allowEl(e.target)) e.preventDefault(); }, true);
  document.addEventListener("selectstart", (e) => { if (!allowEl(e.target)) e.preventDefault(); }, true);
})();

function parseScannedQr(rawText) {
  const txt = String(rawText || "").trim();
  if (/^https?:\/\//i.test(txt) || txt.includes("pin=") || txt.includes("offline=1")) {
    try {
      const u = new URL(txt.startsWith("http") ? txt : "https://x.local/" + txt);
      const isOff = u.searchParams.get("offline") === "1";
      const token = (u.searchParams.get("token") || "").trim();
      const sessionId = u.searchParams.get("session") || u.searchParams.get("sessionId") || "";
      if (isOff && sessionId && token) {
        return {
          offline: true,
          sessionId,
          token,
          pin: (u.searchParams.get("pin") || "").replace(/\D/g, ""),
          courseId: u.searchParams.get("course") || "",
          lec: Number(u.searchParams.get("lec")) || 1,
          ts: Number(u.searchParams.get("ts")) || Date.now()
        };
      }
      const pin = (u.searchParams.get("pin") || "").replace(/\D/g, "");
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
  { id: "green_triangle", ar: "مثلث أخضر", en: "Green Triangle", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><polygon points="32,8 58,54 6,54" fill="#16A34A"/></svg>` },
  { id: "blue_circle", ar: "دائرة زرقاء", en: "Blue Circle", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#2563EB"/></svg>` },
  { id: "yellow_star", ar: "نجمة صفراء", en: "Yellow Star", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><polygon points="32,6 40,24 59,26 44,39 48,58 32,48 16,58 20,39 5,26 24,24" fill="#EAB308"/></svg>` },
  { id: "red_square", ar: "مربع أحمر", en: "Red Square", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><rect x="10" y="10" width="44" height="44" rx="10" fill="#DC2626"/></svg>` },
  { id: "purple_diamond", ar: "معين بنفسجي", en: "Purple Diamond", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><polygon points="32,5 59,32 32,59 5,32" fill="#9333EA"/></svg>` },
  { id: "pink_heart", ar: "قلب وردي", en: "Pink Heart", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><path d="M32 56S8 41 8 22a13 13 0 0 1 24-7 13 13 0 0 1 24 7c0 19-24 34-24 34z" fill="#EC4899"/></svg>` },
  { id: "cyan_hexagon", ar: "سداسي سماوي", en: "Cyan Hexagon", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><polygon points="32,5 56,18 56,46 32,59 8,46 8,18" fill="#06B6D4"/></svg>` },
  { id: "orange_moon", ar: "هلال برتقالي", en: "Orange Crescent", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><path d="M44 48A22 22 0 1 1 32 8a17 17 0 0 0 18 32 22 22 0 0 1-6 8z" fill="#F97316"/></svg>` },
  { id: "teal_pentagon", ar: "خماسي فيروزي", en: "Teal Pentagon", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><polygon points="32,6 58,24 48,56 16,56 6,24" fill="#0D9488"/></svg>` },
  { id: "slate_shield", ar: "درع رمادي", en: "Gray Shield", svg: `<svg width="36" height="36" viewBox="0 0 64 64"><path d="M32 6L54 15v16c0 15-10 24-22 27C20 55 10 46 10 31V15z" fill="#64748B"/></svg>` }
];

async function startQrCamera() {
  await stopQrCamera();
  const el = document.getElementById("att-qr-reader");
  if (!el || typeof window.Html5Qrcode === "undefined") {
    if (el) el.innerHTML = `<p class="t-sub" style="padding:16px;text-align:center;">${lang === "en" ? "Camera unavailable. Use the session code tab." : "تعذر تشغيل الكاميرا، استخدم خيار رمز الحضور."}</p>`;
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
        if (parsed.offline) {
          await stopQrCamera();
          await handleOfflineQrTicket(parsed);
          return;
        }
        attPin = parsed.pin;
        if (parsed.sessionId) attSessionId = parsed.sessionId;
        attPulse = "";
        attMethod = "QR_GEO";
        await stopQrCamera();
        attMode = "code";
        attStep = 2;
        renderAttendance();
        showToast(lang === "en" ? "QR scanned. Verifying location..." : "تم قراءة الرمز — جاري تسجيل الحضور...");
        confirmAttendanceSubmit();
      },
      () => {}
    );
  } catch {
    el.innerHTML = `<p class="t-sub" style="padding:16px;text-align:center;">${lang === "en" ? "Camera permission denied. Switch to session code." : "يرجى السماح بصلاحية الكاميرا أو التبديل إلى رمز الحضور."}</p>`;
  }
}

async function saveOfflinePinTicket(pin, sessionId = "", courseId = "") {
  const cleanPin = String(pin || "").replace(/\D/g, "");
  if (cleanPin.length !== 6) return false;
  const sid = (hubData && hubData.student && hubData.student.id) || getLockedSid();
  if (!sid) return false;

  const ticket = {
    sessionId: String(sessionId || ""),
    courseId: String(courseId || ""),
    token: "",
    pin: cleanPin,
    lec: 1,
    scannedAt: Date.now(),
    studentId: sid,
    deviceId: getDeviceId(),
    deviceName: (navigator.userAgent || "").slice(0, 110),
    lat: attGeo && attGeo.ok ? attGeo.lat : null,
    lng: attGeo && attGeo.ok ? attGeo.lng : null
  };

  if (typeof _readOfflineTickets === "function" && typeof _writeOfflineTickets === "function") {
    const list = _readOfflineTickets().filter((t) => !(t.pin === ticket.pin && t.studentId === ticket.studentId));
    list.push(ticket);
    _writeOfflineTickets(list);
  } else {
    try {
      const k = "muc_offline_att_tickets_v1";
      const arr = JSON.parse(localStorage.getItem(k) || "[]");
      arr.push(ticket);
      localStorage.setItem(k, JSON.stringify(arr.slice(-30)));
    } catch {}
  }

  const cObj = (hubData?.courses || []).find((c) => String(c.id) === String(courseId));
  attError = "";
  attReceipt = {
    ok: true,
    offlineQueued: true,
    recordId: "OFF-" + cleanPin,
    sessionId: ticket.sessionId || ("pin_" + cleanPin),
    courseId: ticket.courseId,
    courseName: cObj ? cObj.courseName : (lang === "en" ? "Offline Lecture Session" : "جلسة محاضرة أوفلاين"),
    recordedAtMs: ticket.scannedAt
  };
  clearAttTimer();
  attStep = 4;
  renderAttendance();
  showToast(
    lang === "en"
      ? "⏳ Saved offline! Your attendance will sync automatically once internet returns."
      : "⏳ تم حفظ حضورك أوفلاين بنجاح! سيُرفع ويُعتمد تلقائياً فور عودة الإنترنت.",
    "success"
  );
  return true;
}

async function confirmAttendanceSubmit() {
  attError = "";
  if (!navigator.onLine) {
    await saveOfflinePinTicket(attPin, attSessionId, attCourseId);
    return;
  }
  const btn = document.getElementById("att-next-3") || document.getElementById("att-confirm-btn");
  if (btn) { btn.disabled = true; btn.textContent = t("verifying"); }
  try {
    const sid = hubData ? hubData.student.id : getLockedSid();
    const res = await fetch(`${API}/api/attendance/checkin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: attSessionId || undefined,
        studentId: sid,
        pin: attPin,
        pulseId: "",
        lat: attGeo.ok ? attGeo.lat : undefined,
        lng: attGeo.ok ? attGeo.lng : undefined,
        accuracy: attGeo.ok ? attGeo.accuracy : undefined,
        geoTelemetry: attGeo.ok ? attGeo.telemetry : undefined,
        geoError: attGeo.ok ? undefined : attGeo.reason,
        deviceId: getDeviceId(),
        deviceName: (navigator.userAgent || "").slice(0, 80),
        method: attMethod || "PIN_GEO"
      })
    });
    const data = await res.json();
    if (!res.ok) {
      attError = data.error || (lang === "en" ? "Check-in failed." : "تعذر تسجيل الحضور، تحقق من الرمز والموقع الجغرافي.");
      renderAttendance();
      return;
    }
    attReceipt = data;
    clearAttTimer();
    // MUC_ENDURANCE_V10: Update local hubData immediately without hitting /api/student/hub/ during peak lecture rush!
    if (hubData && Array.isArray(hubData.courses) && !data.alreadyRecorded) {
      const targetCid = String(data.courseId || attCourseId || "");
      const targetSid = String(data.sessionId || attSessionId || "");
      const cObj = hubData.courses.find((c) => String(c.id) === targetCid || (c.attendance && c.attendance.activeSession && c.attendance.activeSession.sessionId === targetSid));
      if (cObj && cObj.attendance) {
        cObj.attendance.attendedCount = Number(cObj.attendance.attendedCount || 0) + 1;
        cObj.attendance.totalSessions = Math.max(Number(cObj.attendance.totalSessions || 0), cObj.attendance.attendedCount);
        cObj.attendance.percentage = cObj.attendance.totalSessions > 0
          ? Math.min(100, Math.round((cObj.attendance.attendedCount / cObj.attendance.totalSessions) * 100))
          : 100;
        if (cObj.attendance.activeSession && (!targetSid || cObj.attendance.activeSession.sessionId === targetSid)) {
          cObj.attendance.activeSession.alreadyCheckedIn = true;
        }
        if (Array.isArray(cObj.attendance.history)) {
          const hItem = cObj.attendance.history.find((h) => h.sessionId === targetSid);
          if (hItem) { hItem.attended = true; hItem.status = "Present"; }
          else if (targetSid) {
            cObj.attendance.history.unshift({ sessionId: targetSid, title: cObj.courseName, dateMs: data.recordedAtMs || Date.now(), attended: true, status: "Present" });
          }
        }
        try { _saveHubCache(hubData.student.id, hubData); } catch {}
      }
    }
    attStep = 4;
    renderAttendance();
  } catch (e) {
    const isNetErr = !navigator.onLine || e instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(String(e && e.message || ""));
    if (isNetErr && String(attPin || "").replace(/\D/g, "").length === 6) {
      await saveOfflinePinTicket(attPin, attSessionId, attCourseId);
      return;
    }
    attError = e.message;
    renderAttendance();
  }
}

function renderAttendance() {
  const courses = (hubData && hubData.courses) || [];
  const course = courses.find((c) => c.id === attCourseId) || courses.find((c) => c.attendance && c.attendance.activeSession) || courses[0] || null;

  clearAttTimer();
  let body = "";

  if (attStep === 1) {
    const statusText = attGeo.loading ? t("checkingGeo") : attGeo.ok && attGeo.inside ? t("inCampus") : attGeo.ok ? t("outCampus") : (attGeo.reason || t("outCampus"));
    const statusCls = attGeo.loading ? "warn" : (attGeo.ok && attGeo.inside) ? "ok" : "danger";
    const subText = attGeo.ok
      ? (lang === "en" ? `Distance ${attGeo.distance} m · accuracy ${attGeo.accuracy} m` : `المسافة للحرم ${attGeo.distance} متر · دقة ${attGeo.accuracy} متر`)
      : (lang === "en" ? "Checked automatically within 450 m of campus." : "يتم التحقق تلقائياً ضمن نطاق 450 متر حول الجامعة.");

    body = `
      <div class="card">
        <div class="section-head">
          <span class="t-label">${t("step1Label")}</span>
          <span class="status-chip ${statusCls}">${attGeo.loading ? "..." : (attGeo.ok && attGeo.inside ? (lang === "en" ? "Inside" : "داخل النطاق") : (lang === "en" ? "Outside" : "خارج النطاق"))}</span>
        </div>
        ${course ? `<p class="t-title">${esc(course.courseName)}</p>` : ""}
        <div style="display:flex;align-items:center;gap:12px;">
          ${IC.mapPin(20)}
          <div style="display:flex;flex-direction:column;gap:4px;">
            <p class="t-body">${esc(statusText)}</p>
            <p class="t-sub">${esc(subText)}</p>
          </div>
        </div>
        ${(attGeo.ok && attGeo.inside) ? `<button id="att-next-2" type="button" class="btn btn-primary btn-full">${t("nextCode")}</button>` : `<button id="att-next-2" type="button" class="btn btn-secondary btn-full">${lang === "en" ? "Continue (only if doctor disabled GPS)" : "المتابعة (فقط إذا أوقف الدكتور فحص الموقع)"}</button><p class="t-label" style="text-align:center;">${lang === "en" ? "If campus GPS check is active, the server will automatically reject outside requests." : "إذا كان فحص الموقع مفعّلاً من الدكتور، سيرفض السيرفر التسجيل تلقائياً."}</p>`}
      </div>
      <div class="notice-box">${t("geoTip")}</div>
      <button id="att-recheck-geo" type="button" class="btn btn-secondary btn-full">${t("recheckGeo")}</button>
    `;
  } else if (attStep === 2) {
    body = `
      <div class="seg-row">
        <button id="mode-code" type="button" class="seg-btn ${attMode === "code" ? "active" : ""}">${IC.hash(20)}<span>${t("codeTab")}</span></button>
        <button id="mode-qr" type="button" class="seg-btn ${attMode === "qr" ? "active" : ""}">${IC.camera(20)}<span>${t("qrTab")}</span></button>
      </div>
      ${attMode === "code" ? `
        <div class="card">
          <div class="section-head">
            <span class="t-label">${t("step2Code")}</span>
            <span class="status-chip ok">${lang === "en" ? "Live code" : "رمز متجدد"}</span>
          </div>
          <p class="t-sub">${t("enterCodeHint")}</p>
          <div class="code-grid">
            ${Array.from({ length: 6 }, (_, i) => `<div class="code-cell ${i === attPin.length ? "focus" : ""}">${attPin[i] || ""}</div>`).join("")}
          </div>
          <div class="keypad">
            ${["1","2","3","4","5","6","7","8","9","","0","del"].map((k) => {
              if (!k) return `<div></div>`;
              if (k === "del") return `<button type="button" class="key-btn att-k" data-k="del">${IC.backspace(20)}</button>`;
              return `<button type="button" class="key-btn att-k" data-k="${k}">${k}</button>`;
            }).join("")}
          </div>
          ${attError ? `<div class="notice-box danger" style="margin:6px 0;">${esc(attError)}</div>` : ""}
          <button id="att-next-3" type="button" class="btn btn-success btn-full" ${attPin.length !== 6 ? "disabled" : ""}>${!navigator.onLine ? (lang === "en" ? "Save Offline Attendance" : "حفظ الحضور أوفلاين") : t("nextShape")}</button>
          <button id="att-offline-direct" type="button" class="btn btn-secondary btn-full" ${attPin.length !== 6 ? "disabled" : ""} style="margin-top:6px;font-size:12.5px;">${lang === "en" ? "Offline Hall (No Doctor Internet)? Save Ticket" : "القاعة بدون إنترنت (أوفلاين)؟ حفظ الكود للأوفلاين"}</button>
        </div>` : `
        <div class="card">
          <span class="t-label">${t("step2Qr")}</span>
          <div id="att-qr-reader" style="width:100%;min-height:240px;border:1px solid var(--border);border-radius:10px;overflow:hidden;"></div>
          <p class="t-sub">${t("scanQrHint")}</p>
        </div>`}
    `;
  } else if (attStep === 3) {
    body = `
      <div class="card">
        <span class="t-label">${t("step3Label")}</span>
        <p class="t-sub">${t("pickShapeHint")}</p>
        <div class="shape-grid">
          ${VERIFICATION_SHAPES.map((sh) => `
            <button type="button" class="shape-btn ${attPulse === sh.id ? "selected" : ""}" data-sh="${sh.id}">
              ${sh.svg}
              <span>${lang === "en" ? sh.en : sh.ar}</span>
            </button>`).join("")}
        </div>
        ${attError ? `<div class="notice-box danger">${esc(attError)}</div>` : ""}
        <button id="att-confirm-btn" type="button" class="btn btn-success btn-full" ${!attPulse ? "disabled" : ""}>${t("confirmAtt")}</button>
        <button id="att-back-2" type="button" class="btn btn-secondary btn-full">${t("backToCode")}</button>
      </div>`;
  } else {
    const updated = course ? (hubData.courses || []).find((c) => c.id === course.id) : null;
    const pct = updated ? updated.attendance.percentage : 100;
    const isOffQueued = Boolean(attReceipt && attReceipt.offlineQueued);
    const isWaitDoc = Boolean(attReceipt && attReceipt.status === "queued_for_doctor");
    const headTitle = isOffQueued
      ? (lang === "en" ? "Saved Offline (Pending Upload)" : "محفوظ أوفلاين — بانتظار الرفع")
      : isWaitDoc
        ? (lang === "en" ? "Uploaded — Waiting for Doctor" : "تم الرفع — بانتظار اتصال الدكتور")
        : t("attSuccess");
    const chipCls = isOffQueued || isWaitDoc ? "warn" : "ok";
    const chipTxt = isOffQueued
      ? (lang === "en" ? "⏳ Pending Upload" : "⏳ بانتظار الرفع")
      : isWaitDoc
        ? (lang === "en" ? "☁️ On Server" : "☁️ على السيرفر")
        : t("savedTag");

    body = `
      <div class="card">
        <div class="section-head">
          <h2 class="t-section">${headTitle}</h2>
          <span class="status-chip ${chipCls}">${chipTxt}</span>
        </div>
        <p class="t-sub">${formatFullDate()} · ${formatTimeLatin()}</p>
        ${isOffQueued ? `
          <div class="notice-box" style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);color:#92400e;margin:8px 0;">
            ${lang === "en"
              ? "Your attendance is saved safely on your phone. Once you leave the hall and connect to the internet, tap the green button below (or it will upload automatically)."
              : "حضورك محفوظ بأمان على جهازك الآن. بمجرد الخروج من القاعة وفتح الإنترنت اضغط على الزر الأخضر بالأسفل لرفعه واعتماده (أو سيُرفع تلقائياً)."}
          </div>
          <button id="att-off-upload-now" type="button" onclick="window.MUC_SYNC_OFFLINE_ATT && window.MUC_SYNC_OFFLINE_ATT()" class="btn btn-success btn-full" style="margin-bottom:8px;">
            ${lang === "en" ? "📤 Upload & Confirm Attendance Now" : "📤 رفع واعتماد حضوري الآن"}
          </button>` : ""}
        ${isWaitDoc ? `
          <div class="notice-box" style="background:rgba(2,132,199,0.1);border:1px solid rgba(2,132,199,0.3);color:#0369a1;margin:8px 0;">
            ${lang === "en"
              ? "Your ticket is safely on the server and will appear as Present automatically once the doctor's laptop connects."
              : "تذكرتك وصلت للسيرفر بأمان وستتحول تلقائياً إلى «حضر ✓» بمجرد اتصال جهاز الدكتور بالإنترنت."}
          </div>` : ""}
        <div class="kv-row">
          <span class="t-sub">${lang === "en" ? "Reference #" : "رقم الإيصال المرجعي"}</span>
          <span style="font-family:monospace;font-weight:900;background:rgba(22,163,74,0.12);color:#15803d;padding:3px 9px;border-radius:8px;direction:ltr;">MUC-${esc(String(hubData?.student?.id || "").slice(-4))}-${esc(String((attReceipt?.recordId || attReceipt?.sessionId || Date.now()).toString()).slice(-4).toUpperCase())}</span>
        </div>
        <div class="kv-row"><span class="t-sub">${lang === "en" ? "Course" : "المقرر"}</span><span>${esc(updated ? updated.courseName : (attReceipt?.courseName || ""))}</span></div>
        <div class="kv-row"><span class="t-sub">${t("overallAtt")}</span><span>${pct}%</span></div>
        <div class="bar-track"><div class="bar-fill ok" style="width:${pct}%;"></div></div>
        <button id="att-done" type="button" class="btn btn-primary btn-full">${t("backHome")}</button>
        <button id="att-go-log" type="button" class="btn btn-secondary btn-full">${t("viewHistory")}</button>
      </div>`;
  }

  const html = `
    <main class="screen">
      <div class="attendance-wrap">
        <header class="screen-head">
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">${t("attTitle")}</h1>
            <p class="t-sub">${attStep <= 3 ? (lang === "en" ? `Step ${attStep} of 3` : `الخطوة ${attStep} من 3`) : t("attSuccess")}</p>
          </div>
        </header>
        ${attStep <= 3 ? `<div class="step-track"><div class="step-part ${attStep >= 1 ? "active" : ""}"></div><div class="step-part ${attStep >= 2 ? "active" : ""}"></div><div class="step-part ${attStep >= 3 ? "active" : ""}"></div></div>` : ""}
        ${body}
      </div>
    </main>
  `;

  const root = mountShell("attend", html);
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
      const pushPinDigit = (k) => {
        if (k === "del") {
          attPin = attPin.slice(0, -1);
          renderAttendance();
          return;
        }
        if (/^\d$/.test(k) && attPin.length < 6) {
          attPin += k;
          if (attPin.length === 6) {
            if (navigator.vibrate) try { navigator.vibrate(14); } catch {}
            // 1) Student is OFFLINE -> Skip shape step completely & save offline ticket immediately!
            if (!navigator.onLine) {
              saveOfflinePinTicket(attPin, attSessionId, attCourseId);
              return;
            }
            // 2) Student is ONLINE -> Check if PIN belongs to Doctor's Offline Projector (no shapes on screen!)
            (async () => {
              try {
                const r = await fetch(`${API}/api/attendance/check-offline-pin/${encodeURIComponent(attPin)}`);
                const chk = r.ok ? await r.json().catch(() => ({})) : {};
                if (chk && chk.isOfflinePin) {
                  await redeemOfflinePinOnline(attPin, chk.sessionId || "", chk.courseId || "", chk.courseName || "");
                  return;
                }
              } catch {}
              attStep = 3;
              renderAttendance();
            })();
            return;
          }
          renderAttendance();
        }
      };

      root.querySelectorAll(".att-k").forEach((b) => {
        b.onclick = () => pushPinDigit(b.dataset.k);
      });

      // دعم كيبورد اللاب توب والكمبيوتر (0-9 و Backspace و Enter)
      if (window.__mucAttKeyHandler) {
        document.removeEventListener("keydown", window.__mucAttKeyHandler);
      }
      window.__mucAttKeyHandler = (ev) => {
        if (route !== "attend" || attStep !== 2 || attMode !== "code") {
          document.removeEventListener("keydown", window.__mucAttKeyHandler);
          window.__mucAttKeyHandler = null;
          return;
        }
        if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) return;
        if (/^[0-9]$/.test(ev.key)) {
          ev.preventDefault();
          pushPinDigit(ev.key);
        } else if (ev.key === "Backspace") {
          ev.preventDefault();
          pushPinDigit("del");
        } else if (ev.key === "Enter" && attPin.length === 6) {
          ev.preventDefault();
          if (!navigator.onLine) { saveOfflinePinTicket(attPin, attSessionId, attCourseId); return; }
          confirmAttendanceSubmit();
        }
      };
      document.addEventListener("keydown", window.__mucAttKeyHandler);

      const n3 = document.getElementById("att-next-3");
      if (n3) n3.onclick = () => {
        if (attPin.length !== 6) return;
        if (!navigator.onLine) { saveOfflinePinTicket(attPin, attSessionId, attCourseId); return; }
        confirmAttendanceSubmit();
      };
      const offDirBtn = document.getElementById("att-offline-direct");
      if (offDirBtn) offDirBtn.onclick = () => {
        if (attPin.length !== 6) return;
        if (!navigator.onLine) saveOfflinePinTicket(attPin, attSessionId, attCourseId);
        else redeemOfflinePinOnline(attPin, attSessionId, attCourseId, "");
      };
    }
  } else if (attStep === 3) {
    let shapeSubmitting = false;
    root.querySelectorAll(".shape-btn").forEach((b) => {
      b.onclick = () => {
        if (shapeSubmitting) return;
        shapeSubmitting = true;
        attPulse = b.dataset.sh;
        attError = "";
        root.querySelectorAll(".shape-btn").forEach((x) => { x.classList.toggle("selected", x === b); x.disabled = true; });
        if (navigator.vibrate) try { navigator.vibrate(14); } catch {}
        confirmAttendanceSubmit();
      };
    });
    document.getElementById("att-confirm-btn").onclick = confirmAttendanceSubmit;
    document.getElementById("att-back-2").onclick = () => { attStep = 2; attError = ""; renderAttendance(); };
  } else {
    document.getElementById("att-done").onclick = () => navigate("home");
    document.getElementById("att-go-log").onclick = () => { if (course) historyCourseId = course.id; navigate("history"); };
  }
}

// =========================================================
// SCREEN 5: SCHEDULE (Real Day Filtering)
// =========================================================
function renderSchedule() {
  const courses = (hubData && hubData.courses) || [];
  const names = lang === "en" ? EN_DAYS : AR_DAYS;
  const dayChips = [
    { d: -1, label: t("all") },
    { d: 6, label: names[6] },
    { d: 0, label: names[0] },
    { d: 1, label: names[1] },
    { d: 2, label: names[2] },
    { d: 3, label: names[3] },
    { d: 4, label: names[4] }
  ];
  if (selectedDay === 5) selectedDay = 6;

  const matching = selectedDay === -1 ? courses : courses.filter((c) => parseDayTokens(c).includes(selectedDay));
  const dayLabel = selectedDay === -1 ? t("allDays") : names[selectedDay];

  const html = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-screen">${t("scheduleTitle")}</h1>
          <p class="t-sub">${dayLabel} · ${matching.length}</p>
        </div>
        <button id="sch-refresh" type="button" class="icon-btn">${IC.refresh(20)}</button>
      </header>

      <div class="chips-row">
        ${dayChips.map((x) => `<button type="button" class="chip ${selectedDay === x.d ? "active" : ""}" data-day="${x.d}">${x.label}</button>`).join("")}
      </div>

      ${matching.length === 0 ? `
        <div class="card" style="max-width:520px;">
          <h2 class="t-title">${t("noDayLectures")}</h2>
          <p class="t-sub">${dayLabel}</p>
          <button id="sch-show-all" type="button" class="btn btn-secondary btn-full">${t("showAllCourses")}</button>
        </div>` : `
        <section class="schedule-grid">
          ${matching.map((c) => {
            const cov = getCourseCover(c.id + c.courseCode);
            const live = Boolean(c.attendance && c.attendance.activeSession);
            const hallTxt = c.lectureHall ? `${lang === "en" ? "Hall" : "قاعة"} ${c.lectureHall}` : getCourseDayLabel(c);
            return `
              <div class="card" style="border-inline-start:3px solid ${cov.color};">
                <div class="section-head">
                  <span class="status-chip">${esc(c.courseCode)}</span>
                  <span class="status-chip ${live ? "ok" : ""}">${live ? t("liveNow") : esc(getCourseDayLabel(c))}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:4px;">
                  <h2 class="t-title">${esc(c.courseName)}</h2>
                  <p class="t-sub">${esc(c.doctorName)} · ${esc(hallTxt)}${c.lectureTime ? ` · ${esc(c.lectureTime)}` : ""}</p>
                </div>
                <button type="button" class="btn ${live ? "btn-primary" : "btn-secondary"} btn-full sch-attend" data-cid="${esc(c.id)}">${t("recordAttendance")}</button>
              </div>`;
          }).join("")}
        </section>`}
    </main>
  `;

  const root = mountShell("schedule", html);
  document.getElementById("sch-refresh").onclick = async () => { await fetchHub(hubData.student.id).catch(() => {}); renderSchedule(); };
  root.querySelectorAll("[data-day]").forEach((b) => { b.onclick = () => { selectedDay = Number(b.dataset.day); renderSchedule(); }; });
  const sa = document.getElementById("sch-show-all");
  if (sa) sa.onclick = () => { selectedDay = -1; renderSchedule(); };
  root.querySelectorAll(".sch-attend").forEach((b) => {
    b.onclick = () => { const c = courses.find((x) => x.id === b.dataset.cid); startAttendanceFlow(c || null); };
  });
}

// =========================================================
// SCREEN 6: PROFILE & SETTINGS (Dark Mode + Language + Notifications Restored!)
// =========================================================
function renderProfile() {
  const { student } = hubData;
  const stats = getStats();

  const html = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-screen">${t("profile")}</h1>
          <p class="t-sub">${t("studentId")} ${esc(student.id)}</p>
        </div>
        <button id="pf-refresh" type="button" class="icon-btn">${IC.refresh(20)}</button>
      </header>

      <div class="profile-layout">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <section class="card">
            <h2 class="t-section">${esc(student.name)}</h2>
            <p class="t-sub">${esc(student.department)}${student.academicYear ? ` · ${esc(student.academicYear)}` : ""}</p>
          </section>

          <div class="metrics-bar">
            <div class="metric-cell">
              <span class="metric-val">${stats.overallPct}%</span>
              <span class="metric-lbl">${t("attend")}</span>
            </div>
            <div class="metric-cell">
              <span class="metric-val">${stats.coursesCount}</span>
              <span class="metric-lbl">${t("courses")}</span>
            </div>
            <div class="metric-cell">
              <span class="metric-val">${stats.doneQz}</span>
              <span class="metric-lbl">${t("quizzes")}</span>
            </div>
          </div>

          <section class="list-card">
            <button type="button" class="list-row" id="pf-grades">
              <div class="row-main">
                <span class="row-line-1">${t("gradesReport")}</span>
                <span class="row-line-2">${t("gradesSub")}</span>
              </div>
              ${IC.chevNext(20)}
            </button>
            <button type="button" class="list-row" id="pf-history">
              <div class="row-main">
                <span class="row-line-1">${t("history")}</span>
                <span class="row-line-2">${t("historySub")}</span>
              </div>
              ${IC.chevNext(20)}
            </button>
            <button type="button" class="list-row" id="pf-quizzes">
              <div class="row-main">
                <span class="row-line-1">${t("onlineQuizzes")}</span>
                <span class="row-line-2">${t("active")} ${stats.openQz} · ${t("done")} ${stats.doneQz}</span>
              </div>
              ${IC.chevNext(20)}
            </button>
          </section>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <section class="section-block">
            <h2 class="t-section">${t("settings")}</h2>
            <div class="list-card">
              <button type="button" class="list-row" id="pf-lang">
                <div style="display:flex;align-items:center;gap:12px;">
                  ${IC.globe(20)}
                  <span class="row-line-1">${t("language")}</span>
                </div>
                <span class="t-sub">${t("langValue")}</span>
              </button>

              <div class="list-row static">
                <div style="display:flex;align-items:center;gap:12px;">
                  ${darkMode ? IC.sun(20) : IC.moon(20)}
                  <span class="row-line-1">${t("darkMode")}</span>
                </div>
                <button id="pf-dark" type="button" class="toggle-switch ${darkMode ? "on" : ""}" aria-label="${t("darkMode")}">
                  <span class="toggle-knob"></span>
                </button>
              </div>

              <div class="list-row static">
                <div style="display:flex;align-items:center;gap:12px;">
                  ${IC.bell(20)}
                  <span class="row-line-1">${t("notifsSetting")}</span>
                </div>
                <button id="pf-notifs" type="button" class="toggle-switch ${notifsEnabled ? "on" : ""}" aria-label="${t("notifsSetting")}">
                  <span class="toggle-knob"></span>
                </button>
              </div>

              <div class="list-row static">
                <div class="row-main">
                  <span class="row-line-1">${t("deviceLock")}</span>
                  <span class="row-line-2">${esc(student.id)}</span>
                </div>
                <span class="status-chip ok">${t("enabled")}</span>
              </div>
            </div>
          </section>

          <div id="pf-storage-slot"></div>

          <button id="pf-logout" type="button" class="btn btn-danger btn-full">${t("signOut")}</button>
          <p class="t-label" style="text-align:center;">${t("engFooter")}</p>
        </div>
      </div>
    </main>
  `;

  mountShell("profile", html);
  if (window.MUC_STORAGE_MGR) window.MUC_STORAGE_MGR.mount(document.getElementById("pf-storage-slot"));
  document.getElementById("pf-refresh").onclick = async () => { await fetchHub(hubData.student.id).catch(() => {}); renderProfile(); };
  document.getElementById("pf-grades").onclick = () => navigate("grades");
  document.getElementById("pf-history").onclick = () => navigate("history");
  document.getElementById("pf-quizzes").onclick = () => navigate("quizzes");
  document.getElementById("pf-lang").onclick = toggleLang;
  document.getElementById("pf-dark").onclick = toggleDarkMode;
  document.getElementById("pf-notifs").onclick = () => {
    notifsEnabled = !notifsEnabled;
    localStorage.setItem("muc_notifs_on", notifsEnabled ? "1" : "0");
    if (notifsEnabled && "Notification" in window) Notification.requestPermission().catch(() => {});
    renderProfile();
  };
  document.getElementById("pf-logout").onclick = async () => {
    const ok = await window.mucConfirm({
      title: t("signOut"),
      message: t("signOutConfirm"),
      confirmText: t("signOut"),
      danger: true
    });
    if (ok) {
      localStorage.removeItem("muc_csai_locked_sid");
      localStorage.removeItem("muc_student_id");
      hubData = null;
      renderLogin();
    }
  };
}

// =========================================================
// SUB-SCREENS: QUIZZES, GRADES, HISTORY, NOTIFICATIONS
// =========================================================
function renderQuizCard(q, course) {
  const tag = q.status === "active" ? { cls: "ok", lbl: t("active") }
    : q.status === "submitted" ? { cls: "", lbl: t("submitted") }
    : q.status === "upcoming" ? { cls: "warn", lbl: t("upcoming") }
    : { cls: "", lbl: t("closed") };

  const action = q.status === "active"
    ? `<button type="button" class="btn btn-primary btn-full start-qz-btn" data-qid="${esc(q.id)}" data-cid="${esc(course.id)}">${t("startQuiz")}</button>`
    : q.status === "submitted" && q.submission
      ? `<p class="t-sub">${q.submission.showScore ? `${q.submission.score} / ${q.submission.totalMarks}` : t("pendingGrade")}</p>`
      : `<p class="t-sub">${tag.lbl}</p>`;

  return `
    <div class="card" data-quiz-id="${esc(q.id)}">
      <div class="section-head">
        <span class="status-chip">${esc(course.courseCode)}</span>
        <span class="status-chip ${tag.cls}">${tag.lbl}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;">
        <h3 class="t-title">${esc(q.title)}</h3>
        <p class="t-sub">${q.questionsCount} · ${q.durationMinutes} ${lang === "en" ? "min" : "دقيقة"} · ${q.totalMarks} ${lang === "en" ? "marks" : "درجة"}</p>
      </div>
      ${action}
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
  const all = [];
  for (const c of hubData.courses || []) for (const q of c.quizzes || []) all.push({ q, c });
  const filtered = all.filter(({ q }) => {
    if (quizFilter === "all") return true;
    if (quizFilter === "active") return q.status === "active";
    if (quizFilter === "upcoming") return q.status === "upcoming";
    return q.status === "submitted" || q.status === "ended";
  });

  const html = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:center;gap:12px;">
          <button id="qz-back" type="button" class="icon-btn">${IC.chevBack(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">${t("quizzes")}</h1>
            <p class="t-sub">${all.length}</p>
          </div>
        </div>
      </header>
      <div class="chips-row">
        <button type="button" class="chip ${quizFilter === "all" ? "active" : ""}" data-qf="all">${t("all")}</button>
        <button type="button" class="chip ${quizFilter === "active" ? "active" : ""}" data-qf="active">${t("active")}</button>
        <button type="button" class="chip ${quizFilter === "upcoming" ? "active" : ""}" data-qf="upcoming">${t("upcoming")}</button>
        <button type="button" class="chip ${quizFilter === "done" ? "active" : ""}" data-qf="done">${t("done")}</button>
      </div>
      <section class="schedule-grid">
        ${filtered.length === 0 ? `<div class="card"><p class="t-sub">${t("noQuizzesYet")}</p></div>` : filtered.map(({ q, c }) => renderQuizCard(q, c)).join("")}
      </section>
    </main>
  `;
  const root = mountShell("quizzes", html);
  document.getElementById("qz-back").onclick = () => navigate("home");
  root.querySelectorAll("[data-qf]").forEach((b) => { b.onclick = () => { quizFilter = b.dataset.qf; renderQuizzes(); }; });
  bindQuizButtons(root);
}

function renderGrades() {
  const courses = (hubData && hubData.courses) || [];
  const html = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:center;gap:12px;">
          <button id="gr-back" type="button" class="icon-btn">${IC.chevBack(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">${t("grades")}</h1>
            <p class="t-sub">${courses.length} ${t("courses")}</p>
          </div>
        </div>
      </header>
      <section class="schedule-grid">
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
              ${manual.length === 0 && extra.length === 0 ? `<p class="t-sub">${t("noGradesYet")}</p>` :
                `${manual.map((g) => {
                  const isPending = g.status === "pending" || (!g.value && g.status !== "absent");
                  const isAbsent = g.status === "absent" || /^absent$/i.test(String(g.value || ""));
                  const isBonus = g.status === "bonus";
                  const badge = isPending
                    ? `<span style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;white-space:nowrap;">⏳ ${lang === "en" ? "Pending · Soon" : "قيد الرصد · قريباً"}</span>`
                    : isAbsent
                      ? `<span style="background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;">${lang === "en" ? "Absent" : "غائب"}</span>`
                      : isBonus
                        ? `<span style="background:#dcfce7;color:#166534;border:1px solid #86efac;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:800;direction:ltr;">${esc(g.value)}</span>`
                        : `<span style="font-weight:800;direction:ltr;">${esc(g.value)}</span>`;
                  return `<div class="kv-row"><span class="t-sub">${esc(g.label)}${isPending && g.max ? ` <small style="opacity:.75;">(${lang === "en" ? "Max" : "من"} ${g.max})</small>` : ""}</span>${badge}</div>`;
                }).join("")}
                 ${extra.map((q) => `<div class="kv-row"><span class="t-sub">${esc(q.title)}</span><span>${q.submission.showScore ? `<strong style="direction:ltr;">${q.submission.score} / ${q.submission.totalMarks}</strong>` : `<span style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;">⏳ ${t("pendingGrade")}</span>`}</span></div>`).join("")}`}
            </div>`;
        }).join("")}
      </section>
    </main>
  `;
  mountShell("grades", html);
  document.getElementById("gr-back").onclick = () => navigate(prevRoute === "profile" ? "profile" : "home");
}

function renderHistory() {
  const courses = (hubData && hubData.courses) || [];
  if (!historyCourseId || !courses.some((c) => c.id === historyCourseId)) historyCourseId = courses[0] ? courses[0].id : "";
  const course = courses.find((c) => c.id === historyCourseId) || courses[0];

  const html = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:center;gap:12px;">
          <button id="hs-back" type="button" class="icon-btn">${IC.chevBack(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">${t("history")}</h1>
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
          <div class="course-detail-layout">
            <section class="section-block">
              <div class="section-head">
                <h2 class="t-section">${t("prevSessions")}</h2>
                <button id="hs-print" type="button" class="btn-link">${t("printLog")}</button>
              </div>
              ${att.history.length === 0 ? `<div class="card"><p class="t-sub">${t("noFilesYet")}</p></div>` : `
                <div class="list-card">
                  ${att.history.map((h) => `
                    <div class="list-row static">
                      <div class="row-main">
                        <span class="row-line-1">${h.type === "section" ? (lang === "en" ? "Section" : "سكشن") : (lang === "en" ? "Lecture" : "محاضرة")} ${esc(h.number)}</span>
                        <span class="row-line-2">${esc(h.date)}</span>
                      </div>
                      <span class="status-chip ${h.status === "present" ? "ok" : "danger"}">${h.status === "present" ? t("present") : t("absent")}</span>
                    </div>`).join("")}
                </div>`}
            </section>
            <aside class="card">
              <div class="section-head">
                <span class="t-title">${att.percentage}%</span>
                <span class="status-chip ${low ? "danger" : "ok"}">${low ? (lang === "en" ? "Below 75%" : "أقل من 75%") : (lang === "en" ? "On track" : "منتظم")}</span>
              </div>
              <div class="bar-track"><div class="bar-fill ${low ? "danger" : "ok"}" style="width:${att.percentage}%;"></div></div>
              <p class="t-sub">${t("present")} ${att.attendedCount} · ${t("absent")} ${att.absentCount} · ${att.totalSessions}</p>
            </aside>
          </div>`;
      })() : ""}
    </main>
  `;
  const root = mountShell("courses", html);
  document.getElementById("hs-back").onclick = () => navigate(prevRoute === "course" ? "course" : "home");
  root.querySelectorAll("[data-hc]").forEach((b) => { b.onclick = () => { historyCourseId = b.dataset.hc; renderHistory(); }; });
  const pr = document.getElementById("hs-print");
  if (pr) pr.onclick = () => window.print();
}

function renderNotifications() {
  const allItems = getAllUpdates();
  const unreadCount = allItems.filter((u) => !readNotifs.has(u.id)).length;
  const gradesCnt = allItems.filter((u) => u.category === "grades").length;
  const annCnt = allItems.filter((u) => u.category === "announcements").length;
  const filesCnt = allItems.filter((u) => u.category === "files").length;

  const items = notifFilter === "all"
    ? allItems
    : allItems.filter((u) => u.category === notifFilter);

  const tabs = [
    { k: "all", lbl: lang === "en" ? `All (${allItems.length})` : `الكل (${allItems.length})` },
    { k: "grades", lbl: lang === "en" ? `Grades (${gradesCnt})` : `الدرجات (${gradesCnt})` },
    { k: "announcements", lbl: lang === "en" ? `Notices (${annCnt})` : `الإعلانات (${annCnt})` },
    { k: "files", lbl: lang === "en" ? `Files (${filesCnt})` : `الملفات (${filesCnt})` }
  ];

  const html = `
    <main class="screen">
      <header class="screen-head">
        <div style="display:flex;align-items:center;gap:12px;">
          <button id="nf-back" type="button" class="icon-btn">${IC.chevBack(20)}</button>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 class="t-screen">${t("notifications")}</h1>
            <p class="t-sub">${unreadCount > 0 ? (lang === "en" ? unreadCount + " unread · " + allItems.length + " total" : unreadCount + " غير مقروء · " + allItems.length + " إجمالي") : (lang === "en" ? "All caught up" : "جميع الإشعارات مقروءة")}</p>
          </div>
        </div>
        ${unreadCount > 0 ? `<button id="nf-read-all" type="button" class="btn-soft-action">${t("markAllRead")}</button>` : ""}
      </header>

      <div class="chips-row">
        ${tabs.map((tb) => `<button type="button" class="chip ${notifFilter === tb.k ? "active" : ""}" data-nff="${tb.k}">${tb.lbl}</button>`).join("")}
      </div>

      ${items.length === 0 ? `<div class="card"><p class="t-sub">${t("noUrgent")}</p></div>` : `
        <div class="list-card">
          ${items.map((it, idx) => {
            const isRead = readNotifs.has(it.id);
            const icon = it.category === "grades" ? "🎯" : it.category === "announcements" ? "📢" : it.category === "files" ? "📄" : "⚡";
            return `
              <button type="button" class="list-row nf-row ${isRead ? "nf-read" : "nf-unread"}" data-idx="${idx}">
                <span class="nf-dot ${isRead ? "read" : ""}" aria-hidden="true"></span>
                <span style="font-size:17px;flex-shrink:0;">${icon}</span>
                <div class="row-main">
                  <span class="row-line-1">${esc(it.title)}</span>
                  <span class="row-line-2">${esc(it.sub)}</span>
                </div>
                <span class="status-chip ${it.status}">${esc(it.tag)}</span>
              </button>`;
          }).join("")}
        </div>`}
    </main>
  `;
  const root = mountShell("notifications", html);
  document.getElementById("nf-back").onclick = () => navigate("home");
  root.querySelectorAll("[data-nff]").forEach((b) => {
    b.onclick = () => {
      notifFilter = b.dataset.nff;
      renderNotifications();
    };
  });
  const readAllBtn = document.getElementById("nf-read-all");
  if (readAllBtn) {
    readAllBtn.onclick = () => {
      allItems.forEach((x) => readNotifs.add(x.id));
      localStorage.setItem("muc_read_notifs", JSON.stringify([...readNotifs]));
      renderNotifications();
      showToast(lang === "en" ? "Marked all as read" : "تم تعليم جميع الإشعارات كمقروءة");
    };
  }
  root.querySelectorAll(".nf-row").forEach((b) => {
    b.onclick = () => {
      const it = items[Number(b.dataset.idx)];
      if (!it) return;
      readNotifs.add(it.id);
      localStorage.setItem("muc_read_notifs", JSON.stringify([...readNotifs]));
      if (it.action) it.action();
      else renderNotifications();
    };
  });
}

// =========================================================
// PROCTORED ONLINE QUIZ ENGINE
// =========================================================
function openQuizPreStart(qMeta, course) {
  const prev = document.getElementById("quiz-modal");
  if (prev) prev.remove();
  const r = qMeta.rules || {};
  const rules = [
    lang === "en" ? `Time limit: ${qMeta.durationMinutes} min (server-enforced).` : `المدة المحددة ${qMeta.durationMinutes} دقيقة ويُحسب الوقت من السيرفر.`,
    r.oneQuestionMode ? (lang === "en" ? "One question displayed per screen." : "يظهر سؤال واحد فقط في كل شاشة.") : "",
    r.preventBacktrack ? (lang === "en" ? "Backtracking to previous questions is disabled." : "لا يمكن الرجوع للسؤال السابق بعد الانتقال.") : "",
    r.secondsPerQuestion > 0 ? (lang === "en" ? `${r.secondsPerQuestion} seconds per question.` : `الوقت المخصص لكل سؤال ${r.secondsPerQuestion} ثانية.`) : "",
    r.requireFullscreen ? (lang === "en" ? "Fullscreen mode is required." : "يعمل الاختبار في وضع ملء الشاشة.") : "",
    r.maxTabSwitches > 0 ? (lang === "en" ? `Max tab violations: ${r.maxTabSwitches} before auto-submit.` : `الحد الأقصى لمخالفات مغادرة الشاشة ${r.maxTabSwitches} ثم تسليم تلقائي.`) : "",
    r.preventCopy ? (lang === "en" ? "Copy/paste disabled with Student ID watermark." : "النسخ والتحديد معطلان مع علامة مائية برقمك الجامعي.") : "",
    r.deviceLock ? (lang === "en" ? "Attempt locked to this device." : "المحاولة مقفولة على هذا الجهاز فقط.") : ""
  ].filter(Boolean);

  const modal = document.createElement("div");
  modal.id = "quiz-modal";
  modal.className = "modal-page";
  modal.innerHTML = `
    <div class="modal-inner">
      <div class="screen-head">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <h1 class="t-section">${esc(qMeta.title)}</h1>
          <p class="t-sub">${esc(course.courseName)}</p>
        </div>
        <button id="qp-close" type="button" class="icon-btn">${IC.close(20)}</button>
      </div>
      <div class="card">
        <h2 class="t-title">${t("quizRules")}</h2>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${rules.map((x) => `<p class="t-sub">${esc(x)}</p>`).join("")}
        </div>
        ${r.requiresCode ? `<div style="display:flex;flex-direction:column;gap:8px;"><label class="t-label">${t("accessCode")}</label><input id="qp-code" class="input" type="text" /></div>` : ""}
        <div id="qp-err" class="notice-box danger" style="display:none;"></div>
        <button id="qp-start" type="button" class="btn btn-primary btn-full">${t("startQuiz")}</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  document.getElementById("qp-close").onclick = () => modal.remove();
  const startBtn = document.getElementById("qp-start");
  const errBox = document.getElementById("qp-err");

  startBtn.onclick = async () => {
    const codeInp = document.getElementById("qp-code");
    const accessCode = codeInp ? codeInp.value.trim() : "";
    if (r.requiresCode && !accessCode) { errBox.style.display = "block"; errBox.textContent = t("accessCode"); return; }
    startBtn.disabled = true; startBtn.textContent = t("verifying"); errBox.style.display = "none";

    let lat, lng;
    if (r.requireGeofence) { const g = await requestGeo(); if (g.ok) { lat = g.lat; lng = g.lng; } }
    if (r.requireFullscreen && document.documentElement.requestFullscreen) { try { await document.documentElement.requestFullscreen(); } catch {} }

    try {
      const res = await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(qMeta.id)}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: hubData.student.id, deviceId: getDeviceId(), accessCode, lat, lng })
      });
      const data = await res.json();
      if (!res.ok) {
        if (document.fullscreenElement) try { await document.exitFullscreen(); } catch {}
        errBox.style.display = "block"; errBox.textContent = data.error || "Error";
        startBtn.disabled = false; startBtn.textContent = t("startQuiz");
        return;
      }
      modal.remove();
      launchQuizRunner(data);
    } catch (e) {
      errBox.style.display = "block"; errBox.textContent = e.message;
      startBtn.disabled = false; startBtn.textContent = t("startQuiz");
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
  const addSafe = (tgt, ev, fn) => { tgt.addEventListener(ev, fn); listeners.push(() => tgt.removeEventListener(ev, fn)); };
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
    modal.innerHTML = `<div class="modal-inner" style="justify-content:center;text-align:center;"><p class="t-section">${t("verifying")}</p></div>`;
    try {
      const res = await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(quiz.id)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: hubData.student.id, studentName: hubData.student.name, deviceId: getDeviceId(), answers, tabSwitches, autoSubmitted, autoReason, violations })
      });
      const result = await res.json();
      modal.innerHTML = `
        <div class="modal-inner" style="justify-content:center;">
          <div class="card">
            <h2 class="t-section">${result.ok ? t("submitted") : "Notice"}</h2>
            ${autoReason ? `<p class="t-sub">${esc(autoReason)}</p>` : ""}
            ${result.ok && result.showScore
              ? `<p class="t-screen" style="color:var(--success);">${result.score} / ${result.totalMarks}</p>`
              : `<p class="t-sub">${result.ok ? t("pendingGrade") : esc(result.error || "")}</p>`}
            <button id="qr-done" type="button" class="btn btn-primary btn-full">${t("returnBtn")}</button>
          </div>
        </div>`;
      document.getElementById("qr-done").onclick = async () => {
        modal.remove();
        await fetchHub(hubData.student.id).catch(() => {});
        render();
      };
    } catch (e) { showToast(e.message, "danger"); modal.remove(); }
  };

  const recordViol = (reason) => {
    const now = Date.now();
    if (now - lastViolMs < 1300 || submitting) return;
    lastViolMs = now;
    tabSwitches++;
    violations.push({ at: now, reason });
    const maxT = Number(st.maxTabSwitches) || 0;
    showToast(`${lang === "en" ? "Violation" : "مخالفة"} (${tabSwitches}${maxT ? ` / ${maxT}` : ""}): ${reason}`, "danger");
    if (maxT > 0 && tabSwitches >= maxT) submitNow(true, reason);
  };

  addSafe(document, "visibilitychange", () => { if (document.hidden) recordViol(lang === "en" ? "Left quiz tab" : "مغادرة تبويب الاختبار"); });
  addSafe(window, "blur", () => recordViol(lang === "en" ? "Switched window" : "تبديل التطبيق"));
  if (st.requireFullscreen) addSafe(document, "fullscreenchange", () => { if (!document.fullscreenElement && !submitting) recordViol(lang === "en" ? "Exited fullscreen" : "الخروج من ملء الشاشة"); });
  if (st.preventCopy) for (const ev of ["copy", "cut", "paste", "contextmenu"]) addSafe(modal, ev, (e) => e.preventDefault());

  const wmHtml = st.showWatermark
    ? `<div class="quiz-wm">${Array.from({ length: 18 }, () => `<span>${esc(hubData.student.id)} · ${esc(hubData.student.name)}</span>`).join("")}</div>` : "";
  const letters = lang === "en" ? ["A", "B", "C", "D", "E", "F"] : ["أ", "ب", "ج", "د", "هـ", "و"];

  const renderQ = () => {
    const q = qs[idx];
    const pct = Math.round(((idx + 1) / Math.max(1, qs.length)) * 100);
    const isLast = idx >= qs.length - 1;
    modal.innerHTML = `
      <div class="modal-inner">
        ${wmHtml}
        <div class="screen-head" style="position:relative;z-index:1;align-items:center;">
          <button id="qr-exit" type="button" class="icon-btn">${IC.close(20)}</button>
          <span class="t-title">${idx + 1} / ${qs.length}</span>
          <span id="qr-clock" class="status-chip warn">${formatClock(globalSec)}</span>
        </div>
        <div class="bar-track" style="position:relative;z-index:1;"><div class="bar-fill" style="width:${pct}%;"></div></div>
        <div class="card" style="position:relative;z-index:1;">
          <p class="t-label">${esc(quiz.title)}${st.secondsPerQuestion > 0 ? ` · ${qSec}s` : ""}</p>
          <h2 class="t-section">${esc(q.text)}</h2>
          <p class="t-label">${t("chooseOne")}</p>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${q.options.map((o, i) => {
              const picked = answers[q.id] !== undefined && Number(answers[q.id]) === Number(o.idx);
              return `<button type="button" class="opt-btn ${picked ? "selected" : ""}" data-oidx="${o.idx}"><span class="opt-badge">${letters[i] || i + 1}</span><span>${esc(o.text)}</span></button>`;
            }).join("")}
          </div>
        </div>
        <div style="margin-top:14px;padding-bottom:96px;position:relative;z-index:1;display:grid;grid-template-columns:${!st.preventBacktrack && idx > 0 ? "1fr 1fr" : "1fr"};gap:8px;">
          ${!st.preventBacktrack && idx > 0 ? `<button id="qr-prev" type="button" class="btn btn-secondary btn-full">${t("prev")}</button>` : ""}
          ${isLast
            ? `<button id="qr-submit" type="button" class="btn btn-success btn-full">${t("submitQuiz")}</button>`
            : `<button id="qr-next" type="button" class="btn btn-primary btn-full">${t("next")}</button>`}
        </div>
      </div>`;

    document.getElementById("qr-exit").onclick = async () => {
      const ok = await window.mucConfirm({
        title: lang === "en" ? "Exit Quiz?" : "إنهاء الاختبار؟",
        message: lang === "en" ? "Exiting now will submit your current answers immediately." : "الخروج الآن سيقوم بتسليم إجاباتك الحالية فوراً. هل أنت متأكد؟",
        confirmText: lang === "en" ? "Exit & Submit" : "خروج وتسليم",
        danger: true
      });
      if (ok) submitNow(false, "");
    };
    modal.querySelectorAll(".opt-btn").forEach((b) => { b.onclick = () => { answers[q.id] = Number(b.dataset.oidx); renderQ(); }; });
    const pv = document.getElementById("qr-prev");
    if (pv) pv.onclick = () => { idx--; renderQ(); };
    const nx = document.getElementById("qr-next");
    if (nx) nx.onclick = () => { idx++; if (st.secondsPerQuestion > 0) qSec = Number(st.secondsPerQuestion); renderQ(); };
    const sb = document.getElementById("qr-submit");
    if (sb) sb.onclick = async () => {
      const ok = await window.mucConfirm({
        title: lang === "en" ? "Submit Quiz" : "تأكيد تسليم الاختبار",
        message: lang === "en" ? `You answered ${Object.keys(answers).length} of ${qs.length} questions. Submit your answers now?` : `أجبت على ${Object.keys(answers).length} من ${qs.length} أسئلة. هل تريد تسليم إجاباتك الآن؟`,
        confirmText: lang === "en" ? "Submit Now" : "تسليم الآن"
      });
      if (ok) submitNow(false, "");
    };
  };

  renderQ();
  timer = setInterval(() => {
    if (submitting) return;
    globalSec--;
    const ck = document.getElementById("qr-clock");
    if (ck) ck.textContent = formatClock(globalSec);
    if (globalSec <= 0) { submitNow(true, lang === "en" ? "Time expired" : "انتهى الوقت"); return; }
    if (st.secondsPerQuestion > 0) {
      qSec--;
      if (qSec <= 0) {
        if (idx < qs.length - 1) { idx++; qSec = Number(st.secondsPerQuestion); renderQ(); }
        else submitNow(true, lang === "en" ? "Question time expired" : "انتهى وقت السؤال الأخير");
      }
    }
  }, 1000);
}

// =========================================================
// ROUTER & BOOTSTRAP
// =========================================================
function render() {
  applyDocPrefs();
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
  await hydrateDeviceId();
  applyDocPrefs();
  const params = new URLSearchParams(window.location.search);
  const qSession = params.get("session");
  const qPin = params.get("pin");
  const qPulse = params.get("pulse");
  const qOff = params.get("offline") === "1";
  const qToken = params.get("token") || "";
  const qCourse = params.get("course") || "";
  const qLec = Number(params.get("lec")) || 1;
  const qTs = Number(params.get("ts")) || Date.now();

  const locked = getLockedSid();
  if (!locked) return renderLogin();
  try {
    await fetchHub(locked);
    syncPendingOfflineTickets();
    if (qOff && qSession && qToken) {
      route = "attend";
      await handleOfflineQrTicket({ offline: true, sessionId: qSession, token: qToken, courseId: qCourse, lec: qLec, ts: qTs });
    } else if (qSession && qPin) {
      startAttendanceFlow(null, { sessionId: qSession, pin: qPin, pulse: qPulse || "" });
    } else if (params.get("go")) {
      render();
      await applyDeepLinkFromUrl(window.location.href, false);
    } else {
      render();
    }
  } catch (e) {
    renderLogin(e.message);
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootstrap);
else bootstrap();
