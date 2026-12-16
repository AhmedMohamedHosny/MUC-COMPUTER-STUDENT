import { CONFIG } from "./config.js";

const API = CONFIG.apiBaseUrl;
let hubData = null;
let selectedCourseId = "";
let activeCourseTab = "attendance";
let quizSession = null;

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getLockedSid() {
  const keys = ["muc_csai_locked_sid", "muc_student_id", "studentId"];
  for (const k of keys) {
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
  try { return new Date(ms).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" }); }
  catch { return ""; }
}

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function getGeoOnce() {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve({ ok: false, reason: "المتصفح لا يدعم GPS" });
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; resolve({ ok: false, reason: "انتهت مهلة GPS" }); } }, 7000);
    navigator.geolocation.getCurrentPosition(
      (p) => { if (!done) { done = true; clearTimeout(t); resolve({ ok: true, lat: p.coords.latitude, lng: p.coords.longitude }); } },
      () => { if (!done) { done = true; clearTimeout(t); resolve({ ok: false, reason: "يجب السماح بالوصول للموقع الجغرافي" }); } },
      { enableHighAccuracy: true, timeout: 6500, maximumAge: 0 }
    );
  });
}

async function fetchHub(studentId) {
  const res = await fetch(`${API}/api/student/hub/${encodeURIComponent(studentId)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "تعذر تحميل بيانات الطالب");
  hubData = data;
  localStorage.setItem("muc_csai_locked_sid", studentId);
  localStorage.setItem("muc_student_id", studentId);
  return data;
}

function renderTopbar() {
  const box = document.getElementById("topbar-actions");
  if (!box) return;
  if (!hubData) {
    box.innerHTML = "";
    return;
  }
  box.innerHTML = `
    <span style="background:rgba(255,255,255,0.16);padding:6px 12px;border-radius:999px;font-size:12px;font-weight:800;">
      🔒 ${esc(hubData.student.id)} • ${esc(hubData.student.name)}
    </span>
    <button id="hub-refresh-btn" type="button" class="btn btn-ghost" style="padding:7px 12px;font-size:12px;">🔄 تحديث</button>
  `;
  const rBtn = document.getElementById("hub-refresh-btn");
  if (rBtn) {
    rBtn.onclick = async () => {
      rBtn.disabled = true;
      rBtn.textContent = "⏳...";
      try { await fetchHub(hubData.student.id); renderApp(); }
      catch (e) { alert(e.message); rBtn.disabled = false; rBtn.textContent = "🔄 تحديث"; }
    };
  }
}

function renderLoginScreen(errMsg = "") {
  renderTopbar();
  const root = document.getElementById("app-root");
  root.innerHTML = `
    <div class="card" style="max-width:440px;margin:34px auto;text-align:center;padding:28px 22px;">
      <img src="./logo.png" alt="MUC" style="width:76px;height:76px;object-fit:contain;margin-bottom:10px;" />
      <h2 style="margin:0 0 6px;font-size:21px;color:#0f172a;">تسجيل دخول الطالب</h2>
      <p style="margin:0 0 18px;font-size:13px;color:#64748b;">
        أدخل رقمك الجامعي لمرة واحدة للوصول إلى موادك المسجلة، الحضور، ملفات المحاضرات، الكويزات الأونلاين، والدرجات.
      </p>
      <div style="text-align:right;margin-bottom:12px;">
        <label style="display:block;font-size:12px;font-weight:800;color:#334155;margin-bottom:5px;">الرقم الجامعي (Student ID)</label>
        <input id="login-sid-input" type="text" inputmode="numeric" placeholder="مثال: 25120905"
          style="width:100%;padding:12px;border:2px solid #cbd5e1;border-radius:12px;font-size:18px;font-weight:900;text-align:center;font-family:monospace;outline:none;" />
      </div>
      <div style="background:#fef3c7;color:#92400e;border:1px solid #fde68a;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700;margin-bottom:14px;">
        🔒 تنبيه أمني: يتم ربط وقفل الرقم الجامعي على هذا الجهاز تلقائياً لمنع التلاعب في الحضور والامتحانات.
      </div>
      ${errMsg ? `<div style="background:#fee2e2;color:#b91c1c;padding:9px;border-radius:10px;font-size:13px;font-weight:700;margin-bottom:12px;">❌ ${esc(errMsg)}</div>` : ""}
      <button id="login-submit-btn" type="button" class="btn btn-primary" style="width:100%;padding:12px;font-size:16px;">🚀 الدخول إلى موادي</button>
    </div>
  `;

  const inp = document.getElementById("login-sid-input");
  const btn = document.getElementById("login-submit-btn");
  const go = async () => {
    const sid = (inp.value || "").replace(/\D/g, "").trim();
    if (!/^\d{5,12}$/.test(sid)) return renderLoginScreen("أدخل رقماً جامعياً صحيحاً (أرقام فقط).");
    btn.disabled = true;
    btn.textContent = "⏳ جاري التحقق من قيدك الجامعي...";
    try {
      await fetchHub(sid);
      renderApp();
    } catch (e) {
      renderLoginScreen(e.message);
    }
  };
  btn.onclick = go;
  inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
  setTimeout(() => inp.focus(), 100);
}

function openAttendanceCheckIn(sessionId = "") {
  if (!window.CSAI_STUDENT_CHECKIN) return alert("وحدة تسجيل الحضور قيد التحميل، حاول مرة أخرى.");
  window.CSAI_STUDENT_CHECKIN.open({
    studentId: hubData ? hubData.student.id : getLockedSid(),
    sessionId: sessionId || undefined
  });
}

function renderDashboard() {
  renderTopbar();
  const root = document.getElementById("app-root");
  const { student, courses } = hubData;

  const liveCourses = courses.filter((c) => c.attendance && c.attendance.activeSession);
  const totalSessionsAll = courses.reduce((a, c) => a + (c.attendance.totalSessions || 0), 0);
  const totalAttendedAll = courses.reduce((a, c) => a + (c.attendance.attendedCount || 0), 0);
  const overallPct = totalSessionsAll > 0 ? Math.round((totalAttendedAll / totalSessionsAll) * 100) : 100;
  const activeQuizzesCount = courses.reduce((a, c) => a + c.quizzes.filter((q) => q.status === "active").length, 0);

  root.innerHTML = `
    <div style="display:grid;gap:16px;">
      <div class="card" style="background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;border:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">
          <div>
            <div style="font-size:12px;color:#38bdf8;font-weight:800;">مرحباً بعودتك 👋</div>
            <h2 style="margin:2px 0 4px;font-size:22px;font-weight:900;">${esc(student.name)}</h2>
            <div style="font-size:12px;color:#cbd5e1;">${esc(student.department)} ${student.academicYear ? `• ${esc(student.academicYear)}` : ""} • <span style="font-family:monospace;color:#fbbf24;">ID: ${esc(student.id)}</span></div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <div style="background:rgba(255,255,255,0.09);padding:10px 14px;border-radius:12px;text-align:center;min-width:95px;">
              <div style="font-size:20px;font-weight:900;color:#38bdf8;">${courses.length}</div>
              <div style="font-size:11px;color:#cbd5e1;">مواد مسجلة</div>
            </div>
            <div style="background:rgba(255,255,255,0.09);padding:10px 14px;border-radius:12px;text-align:center;min-width:95px;">
              <div style="font-size:20px;font-weight:900;color:${overallPct >= 75 ? "#4ade80" : "#fbbf24"};">${overallPct}%</div>
              <div style="font-size:11px;color:#cbd5e1;">نسبة الحضور</div>
            </div>
            <div style="background:rgba(255,255,255,0.09);padding:10px 14px;border-radius:12px;text-align:center;min-width:95px;">
              <div style="font-size:20px;font-weight:900;color:#fbbf24;">${activeQuizzesCount}</div>
              <div style="font-size:11px;color:#cbd5e1;">كويز متاح الآن</div>
            </div>
          </div>
        </div>
      </div>

      ${liveCourses.length > 0 ? liveCourses.map((lc) => `
        <div class="card pulse-live" style="background:#dcfce7;border:2px solid #16a34a;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <div style="font-weight:900;color:#14532d;font-size:16px;">🟢 محاضرة / سكشن مفتوح الآن — ${esc(lc.courseName)} (${esc(lc.courseCode)})</div>
            <div style="font-size:12px;color:#166534;font-weight:700;">
              ${lc.attendance.activeSession.status === "present" ? "✅ تم تسجيل حضورك في هذه الجلسة بالفعل!" : "سجّل حضورك الآن باستخدام كود الـ 10 ثواني والنبض البصري."}
            </div>
          </div>
          ${lc.attendance.activeSession.status !== "present"
            ? `<button type="button" class="btn btn-success quick-checkin-btn" data-sid="${esc(lc.attendance.activeSession.sessionId)}">⚡ تسجيل الحضور الآن</button>`
            : `<span class="badge" style="background:#16a34a;color:#fff;padding:7px 14px;font-size:13px;">✔ مسجّل حاضر</span>`}
        </div>`).join("") : `
        <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;background:#fffbeb;border-color:#fde68a;">
          <div style="font-size:13px;font-weight:700;color:#92400e;">⚡ هل الدكتور فتح محاضرة وعرض كود PIN الـ 6 أرقام الآن؟</div>
          <button type="button" id="dash-quick-pin" class="btn btn-gold" style="padding:8px 14px;font-size:13px;">🔑 إدخال كود المحاضرة (PIN)</button>
        </div>`}

      <div>
        <h3 style="margin:4px 0 12px;font-size:18px;font-weight:900;color:#0f172a;">📚 المقررات الدراسية المسجلة لك (${courses.length})</h3>
        ${courses.length === 0 ? `
          <div class="card" style="text-align:center;padding:42px 18px;color:#64748b;">
            <div style="font-size:34px;margin-bottom:6px;">📭</div>
            <div style="font-weight:800;">لا توجد مقررات مسجلة على رقمك الجامعي بعد.</div>
            <div style="font-size:12px;margin-top:4px;">تواصل مع شؤون الطلاب أو إدارة الكلية لإضافتك على مقرراتك.</div>
          </div>` : `
          <div class="grid-courses">
            ${courses.map((c) => {
              const pct = c.attendance.percentage;
              const pctColor = pct >= 75 ? "#16a34a" : pct >= 60 ? "#d97706" : "#dc2626";
              const openQz = c.quizzes.filter((q) => q.status === "active").length;
              return `
                <div class="course-card" data-cid="${esc(c.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <span class="badge" style="background:#fef2f2;color:#7f1d1d;border:1px solid #fecaca;">${esc(c.courseCode)}</span>
                    ${c.attendance.activeSession ? `<span class="badge" style="background:#dcfce7;color:#166534;">🟢 محاضرة مفتوحة</span>` : ""}
                    ${openQz > 0 ? `<span class="badge" style="background:#fef3c7;color:#b45309;">📝 ${openQz} كويز متاح</span>` : ""}
                  </div>
                  <div>
                    <div style="font-size:17px;font-weight:900;color:#0f172a;line-height:1.35;">${esc(c.courseName)}</div>
                    <div style="font-size:12px;color:#64748b;margin-top:2px;">👨‍🏫 ${esc(c.doctorName)}</div>
                  </div>
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:5px;">
                      <span style="color:#475569;">نسبة الحضور (${c.attendance.attendedCount} / ${c.attendance.totalSessions})</span>
                      <span style="color:${pctColor};">${pct}%</span>
                    </div>
                    <div class="prog-track"><div class="prog-fill" style="width:${pct}%;background:${pctColor};"></div></div>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid #f1f5f9;font-size:12px;color:#475569;font-weight:700;">
                    <span>📄 ${c.materials.length} ملف</span>
                    <span>📝 ${c.quizzes.length} كويز</span>
                    <span style="color:#7f1d1d;font-weight:900;">دخول للمادة ←</span>
                  </div>
                </div>`;
            }).join("")}
          </div>`}
      </div>
    </div>
  `;

  root.querySelectorAll(".course-card").forEach((el) => {
    el.onclick = () => {
      selectedCourseId = el.dataset.cid;
      activeCourseTab = "attendance";
      renderCoursePage();
    };
  });
  root.querySelectorAll(".quick-checkin-btn").forEach((b) => {
    b.onclick = (e) => { e.stopPropagation(); openAttendanceCheckIn(b.dataset.sid); };
  });
  const qp = document.getElementById("dash-quick-pin");
  if (qp) qp.onclick = () => openAttendanceCheckIn("");
}

function renderCoursePage() {
  renderTopbar();
  const root = document.getElementById("app-root");
  const course = (hubData.courses || []).find((c) => c.id === selectedCourseId);
  if (!course) { selectedCourseId = ""; return renderDashboard(); }

  const att = course.attendance;
  const pctColor = att.percentage >= 75 ? "#16a34a" : att.percentage >= 60 ? "#d97706" : "#dc2626";

  let tabBodyHtml = "";

  if (activeCourseTab === "attendance") {
    tabBodyHtml = `
      <div style="display:grid;gap:14px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;">
          <div class="card" style="text-align:center;border-top:4px solid ${pctColor};padding:14px;">
            <div style="font-size:12px;color:#64748b;font-weight:700;">نسبة حضورك</div>
            <div style="font-size:28px;font-weight:900;color:${pctColor};">${att.percentage}%</div>
          </div>
          <div class="card" style="text-align:center;border-top:4px solid #16a34a;padding:14px;">
            <div style="font-size:12px;color:#64748b;font-weight:700;">حضور فعلي</div>
            <div style="font-size:28px;font-weight:900;color:#16a34a;">${att.attendedCount}</div>
          </div>
          <div class="card" style="text-align:center;border-top:4px solid #dc2626;padding:14px;">
            <div style="font-size:12px;color:#64748b;font-weight:700;">مرات الغياب</div>
            <div style="font-size:28px;font-weight:900;color:#dc2626;">${att.absentCount}</div>
          </div>
          <div class="card" style="text-align:center;border-top:4px solid #2563eb;padding:14px;">
            <div style="font-size:12px;color:#64748b;font-weight:700;">إجمالي الجلسات</div>
            <div style="font-size:28px;font-weight:900;color:#2563eb;">${att.totalSessions}</div>
          </div>
        </div>

        ${att.totalSessions > 0 && att.percentage < 75 ? `
          <div class="card" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-weight:800;font-size:13px;">
            ⚠️ تنبيه: نسبة حضورك في هذا المقرر (${att.percentage}%) أقل من الحد الأدنى (75%). احرص على حضور المحاضرات القادمة.
          </div>` : ""}

        <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;background:#f8fafc;">
          <div>
            <div style="font-weight:900;font-size:15px;color:#0f172a;">⚡ تسجيل الحضور في هذا المقرر</div>
            <div style="font-size:12px;color:#64748b;">باستخدام كود المحاضرة الـ 6 أرقام (يتجدد كل 10 ثواني) + النبض البصري.</div>
          </div>
          <button id="course-checkin-btn" type="button" class="btn btn-success ${att.activeSession ? "pulse-live" : ""}">
            ⚡ تسجيل حضور الآن
          </button>
        </div>

        <div class="card">
          <h4 style="margin:0 0 12px;color:#0f172a;">📅 سجل حضورك السابق في ${esc(course.courseName)}</h4>
          ${att.history.length === 0 ? `<div style="text-align:center;padding:24px;color:#94a3b8;font-weight:700;">لم تُعقد محاضرات أو سكاشن لهذا المقرر بعد.</div>` : `
            <div style="display:grid;gap:8px;">
              ${att.history.map((h) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:${h.status === "present" ? "#f0fdf4" : "#fff"};">
                  <div>
                    <div style="font-weight:800;color:#0f172a;">${h.type === "section" ? "🧪 سكشن" : "🎓 محاضرة"} #${esc(h.number)} ${h.isOpen ? '<span class="badge" style="background:#dcfce7;color:#166534;">🟢 مفتوحة الآن</span>' : ""}</div>
                    <div style="font-size:12px;color:#64748b;">التاريخ: ${esc(h.date)}</div>
                  </div>
                  <span class="badge" style="padding:5px 12px;font-size:12px;background:${h.status === "present" ? "#16a34a" : "#fee2e2"};color:${h.status === "present" ? "#fff" : "#b91c1c"};">
                    ${h.status === "present" ? "✅ حاضر" : "❌ غائب"}
                  </span>
                </div>`).join("")}
            </div>`}
        </div>
      </div>`;
  } else if (activeCourseTab === "materials") {
    tabBodyHtml = `
      <div class="card">
        <h4 style="margin:0 0 12px;color:#0f172a;">📚 ملفات ومحاضرات ${esc(course.courseName)} (${course.materials.length})</h4>
        ${course.materials.length === 0 ? `
          <div style="text-align:center;padding:34px;color:#94a3b8;font-weight:700;">لم يقم الدكتور برفع ملفات لهذا المقرر بعد.</div>` : `
          <div style="display:grid;gap:10px;">
            ${course.materials.map((m) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:14px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;">
                <div>
                  <div style="font-weight:900;color:#0f172a;font-size:15px;">
                    ${m.fileType === "video" ? "🎥" : m.fileType === "slides" ? "📊" : m.fileType === "link" ? "🔗" : "📄"} ${esc(m.title)}
                    ${m.lectureNumber ? `<span class="badge" style="background:#dbeafe;color:#1e40af;">محاضرة #${m.lectureNumber}</span>` : ""}
                  </div>
                  ${m.description ? `<div style="font-size:13px;color:#475569;margin-top:4px;">${esc(m.description)}</div>` : ""}
                  <div style="font-size:11px;color:#64748b;margin-top:4px;">تاريخ النشر: ${fmtDate(m.createdAt)}</div>
                </div>
                <a href="${esc(m.fileUrl)}" target="_blank" rel="noopener" class="btn btn-blue" style="text-decoration:none;padding:8px 16px;font-size:13px;">📥 فتح / تحميل</a>
              </div>`).join("")}
          </div>`}
      </div>`;
  } else if (activeCourseTab === "quizzes") {
    tabBodyHtml = `
      <div class="card">
        <h4 style="margin:0 0 12px;color:#0f172a;">📝 الكويزات الأونلاين — ${esc(course.courseName)} (${course.quizzes.length})</h4>
        ${course.quizzes.length === 0 ? `
          <div style="text-align:center;padding:34px;color:#94a3b8;font-weight:700;">لا توجد كويزات منشورة لهذا المقرر حالياً.</div>` : `
          <div style="display:grid;gap:12px;">
            ${course.quizzes.map((q) => {
              const r = q.rules || {};
              const ruleBadges = [];
              if (r.oneQuestionMode) ruleBadges.push("1️⃣ سؤال واحد بالشاشة");
              if (r.preventBacktrack) ruleBadges.push("⛔ بدون رجوع");
              if (r.secondsPerQuestion > 0) ruleBadges.push(`⏱️ ${r.secondsPerQuestion}ث لكل سؤال`);
              if (r.requireFullscreen) ruleBadges.push("🖥️ ملء الشاشة");
              if (r.maxTabSwitches > 0) ruleBadges.push(`👁️ حد الخروج: ${r.maxTabSwitches}`);
              if (r.preventCopy) ruleBadges.push("🚫 منع النسخ + علامة مائية");
              if (r.requiresCode) ruleBadges.push("🔑 بكود دخول");
              if (r.requireGeofence) ruleBadges.push("📍 داخل الحرم الجامعي");
              if (r.requireAttendance) ruleBadges.push("✅ يشترط الحضور اليوم");

              let actionHtml = "";
              if (q.status === "submitted" && q.submission) {
                actionHtml = q.submission.showScore
                  ? `<div style="background:#dcfce7;color:#166534;padding:8px 14px;border-radius:10px;font-weight:900;font-size:14px;">🏆 درجتك: ${q.submission.score} / ${q.submission.totalMarks}</div>`
                  : `<div style="background:#e0f2fe;color:#0369a1;padding:8px 14px;border-radius:10px;font-weight:800;font-size:12px;">✅ تم التسليم — بانتظار إعلان الدرجات</div>`;
              } else if (q.status === "active") {
                actionHtml = `<button type="button" class="btn btn-primary start-quiz-btn" data-qid="${esc(q.id)}">🚀 بدء الكويز الآن</button>`;
              } else if (q.status === "upcoming") {
                actionHtml = `<span class="badge" style="background:#fef3c7;color:#92400e;padding:7px 12px;">⏳ يفتح: ${fmtDate(q.startsAt)}</span>`;
              } else {
                actionHtml = `<span class="badge" style="background:#f1f5f9;color:#64748b;padding:7px 12px;">🔒 انتهى وقت الكويز</span>`;
              }

              return `
                <div style="border:1px solid #cbd5e1;border-radius:14px;padding:15px;background:#f8fafc;">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
                    <div>
                      <div style="font-size:16px;font-weight:900;color:#0f172a;">${esc(q.title)}</div>
                      <div style="font-size:12px;color:#475569;margin-top:4px;font-weight:700;">
                        الأسئلة: <b>${q.questionsCount}</b> • الدرجة: <b>${q.totalMarks}</b> • المدة: <b>${q.durationMinutes} دقيقة</b>
                        ${q.endsAt ? ` • يُغلق: <b>${fmtDate(q.endsAt)}</b>` : ""}
                      </div>
                      ${ruleBadges.length > 0 ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">${ruleBadges.map((b) => `<span class="badge" style="background:#fff;border:1px solid #cbd5e1;color:#334155;">${b}</span>`).join("")}</div>` : ""}
                    </div>
                    <div>${actionHtml}</div>
                  </div>
                </div>`;
            }).join("")}
          </div>`}
      </div>`;
  } else {
    const manualItems = (course.grades && course.grades.items) || [];
    const quizGrades = course.quizzes.filter((q) => q.submission);
    tabBodyHtml = `
      <div style="display:grid;gap:14px;">
        <div class="card">
          <h4 style="margin:0 0 12px;color:#0f172a;">📊 درجات أعمال السنة والامتحانات — ${esc(course.courseName)}</h4>
          ${manualItems.length === 0 ? `<div style="text-align:center;padding:24px;color:#94a3b8;font-weight:700;">لم يتم رصد درجات يدوية في هذا المقرر بعد.</div>` : `
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;">
              ${manualItems.map((g) => `
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-top:4px solid #7f1d1d;border-radius:12px;padding:14px;text-align:center;">
                  <div style="font-size:12px;color:#64748b;font-weight:800;">${esc(g.label)}</div>
                  <div style="font-size:26px;font-weight:900;color:#0f172a;margin-top:4px;">${esc(g.value)}</div>
                </div>`).join("")}
            </div>`}
        </div>

        <div class="card">
          <h4 style="margin:0 0 12px;color:#0f172a;">📝 درجات الكويزات الأونلاين (${quizGrades.length})</h4>
          ${quizGrades.length === 0 ? `<div style="text-align:center;padding:22px;color:#94a3b8;font-weight:700;">لم تقم بتسليم أي كويز في هذا المقرر بعد.</div>` : `
            <div style="display:grid;gap:8px;">
              ${quizGrades.map((q) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:11px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
                  <div>
                    <div style="font-weight:800;color:#0f172a;">${esc(q.title)}</div>
                    <div style="font-size:11px;color:#64748b;">تاريخ التسليم: ${fmtDate(q.submission.submittedAt)}</div>
                  </div>
                  <div style="font-weight:900;font-size:15px;color:${q.submission.showScore ? "#2563eb" : "#64748b"};">
                    ${q.submission.showScore ? `${q.submission.score} / ${q.submission.totalMarks}` : "🔒 قيد المراجعة"}
                  </div>
                </div>`).join("")}
            </div>`}
        </div>
      </div>`;
  }

  root.innerHTML = `
    <div>
      <button id="back-to-courses" type="button" class="btn btn-soft" style="margin-bottom:12px;padding:8px 14px;font-size:13px;">→ الرجوع لكل موادي</button>
      <div class="card" style="background:linear-gradient(135deg,#7f1d1d,#450a0a);color:#fff;border:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;">${esc(course.courseCode)}</span>
            <h2 style="margin:6px 0 2px;font-size:21px;font-weight:900;">${esc(course.courseName)}</h2>
            <div style="font-size:13px;opacity:0.9;">👨‍🏫 ${esc(course.doctorName)}</div>
          </div>
          <div style="text-align:center;background:rgba(255,255,255,0.12);padding:10px 18px;border-radius:12px;">
            <div style="font-size:22px;font-weight:900;">${att.percentage}%</div>
            <div style="font-size:11px;opacity:0.88;">الحضور (${att.attendedCount}/${att.totalSessions})</div>
          </div>
        </div>
      </div>

      <div class="tabs-bar">
        <button type="button" class="tab-pill ${activeCourseTab === "attendance" ? "active" : ""}" data-tab="attendance">📍 الحضور وسجله</button>
        <button type="button" class="tab-pill ${activeCourseTab === "materials" ? "active" : ""}" data-tab="materials">📚 ملفات المحاضرات (${course.materials.length})</button>
        <button type="button" class="tab-pill ${activeCourseTab === "quizzes" ? "active" : ""}" data-tab="quizzes">📝 الكويزات الأونلاين (${course.quizzes.length})</button>
        <button type="button" class="tab-pill ${activeCourseTab === "grades" ? "active" : ""}" data-tab="grades">📊 الدرجات</button>
      </div>

      ${tabBodyHtml}
    </div>
  `;

  document.getElementById("back-to-courses").onclick = () => { selectedCourseId = ""; renderDashboard(); };
  root.querySelectorAll(".tab-pill").forEach((b) => {
    b.onclick = () => { activeCourseTab = b.dataset.tab; renderCoursePage(); };
  });

  const cBtn = document.getElementById("course-checkin-btn");
  if (cBtn) cBtn.onclick = () => openAttendanceCheckIn(att.activeSession ? att.activeSession.sessionId : "");

  root.querySelectorAll(".start-quiz-btn").forEach((b) => {
    b.onclick = () => {
      const qMeta = course.quizzes.find((x) => x.id === b.dataset.qid);
      if (qMeta) openQuizPreStart(qMeta);
    };
  });
}

// =========================================================
// محرك الكويز الأونلاين المانع للغش (Proctored Quiz Engine)
// =========================================================
function openQuizPreStart(qMeta) {
  const r = qMeta.rules || {};
  let modal = document.getElementById("csai-quiz-prestart");
  if (modal) modal.remove();

  const rulesList = [
    `⏱️ مدة الامتحان: ${qMeta.durationMinutes} دقيقة (يبدأ العداد من السيرفر ولا يتوقف عند إعادة التحميل).`,
    r.oneQuestionMode ? "1️⃣ يظهر سؤال واحد فقط في الشاشة." : "📋 تظهر الأسئلة بشكل متتابع.",
    r.preventBacktrack ? "⛔ لا يمكنك الرجوع للسؤال السابق بعد الانتقال للتالي." : "",
    r.secondsPerQuestion > 0 ? `⚡ مؤقت خاص (${r.secondsPerQuestion} ثانية) لكل سؤال.` : "",
    r.requireFullscreen ? "🖥️ يعمل الامتحان بملء الشاشة، والخروج منها يُحسب مخالفة." : "",
    r.maxTabSwitches > 0 ? `👁️ يُمنع الخروج من التبويب أو فتح تطبيق آخر (الحد الأقصى: ${r.maxTabSwitches} مخالفة ثم تسليم إجباري فوري).` : "",
    r.preventCopy ? "🚫 ممنوع النسخ أو التحديد، مع طباعة رقمك الجامعي كعلامة مائية." : "",
    r.deviceLock ? "📱 المحاولة مقفولة على هذا الجهاز فقط." : "",
    r.requireGeofence ? "📍 يشترط الدكتور وجودك داخل حرم جامعة مايو (GPS)." : "",
    r.requireAttendance ? "✅ يشترط الدكتور تسجيل حضورك اليوم أولاً." : "",
  ].filter(Boolean);

  modal = document.createElement("div");
  modal.id = "csai-quiz-prestart";
  modal.style.cssText = "position:fixed;inset:0;z-index:99997;background:rgba(2,6,23,0.84);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;";
  modal.innerHTML = `
    <div style="width:100%;max-width:480px;background:#fff;border-radius:18px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.45);">
      <h3 style="margin:0 0 6px;color:#0f172a;">🛡️ تعليمات وشروط الكويز: ${esc(qMeta.title)}</h3>
      <ul style="margin:10px 0 14px;padding-right:18px;font-size:13px;color:#334155;line-height:1.8;">
        ${rulesList.map((x) => `<li>${esc(x)}</li>`).join("")}
      </ul>
      ${r.requiresCode ? `
        <div style="margin-bottom:12px;">
          <label style="display:block;font-size:12px;font-weight:800;color:#334155;margin-bottom:4px;">🔑 أدخل كود دخول الكويز من الدكتور:</label>
          <input id="qz-access-code-inp" type="text" placeholder="كود الكويز" style="width:100%;padding:10px;border:2px solid #cbd5e1;border-radius:10px;font-size:16px;font-weight:800;text-align:center;" />
        </div>` : ""}
      <div id="qz-pre-err" style="display:none;background:#fee2e2;color:#b91c1c;padding:9px;border-radius:10px;font-size:12px;font-weight:800;margin-bottom:10px;"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button id="qz-pre-cancel" type="button" class="btn btn-soft">إلغاء</button>
        <button id="qz-pre-go" type="button" class="btn btn-primary">🚀 أوافق — ابدأ الكويز الآن</button>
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
      errBox.style.display = "block";
      errBox.textContent = "❌ يجب إدخال كود دخول الكويز أولاً.";
      return;
    }

    goBtn.disabled = true;
    goBtn.textContent = "⏳ جاري تجهيز ورقة الامتحان...";
    errBox.style.display = "none";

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
        body: JSON.stringify({
          studentId: hubData.student.id,
          deviceId: getDeviceId(),
          accessCode,
          lat,
          lng
        })
      });
      const data = await res.json();
      if (!res.ok) {
        if (document.fullscreenElement) try { await document.exitFullscreen(); } catch {}
        errBox.style.display = "block";
        errBox.textContent = "❌ " + (data.error || "تعذر بدء الكويز");
        goBtn.disabled = false;
        goBtn.textContent = "🚀 أوافق — ابدأ الكويز الآن";
        return;
      }
      modal.remove();
      launchProctoredQuiz(data);
    } catch (e) {
      errBox.style.display = "block";
      errBox.textContent = "❌ خطأ في الاتصال: " + e.message;
      goBtn.disabled = false;
      goBtn.textContent = "🚀 أوافق — ابدأ الكويز الآن";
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
  const addSafeListener = (target, ev, fn) => {
    target.addEventListener(ev, fn);
    cleanupListeners.push(() => target.removeEventListener(ev, fn));
  };

  let timerHandle = null;

  const teardown = () => {
    if (timerHandle) clearInterval(timerHandle);
    cleanupListeners.forEach((fn) => fn());
    if (document.fullscreenElement) {
      try { document.exitFullscreen(); } catch {}
    }
  };

  const showToast = (msg) => {
    const t = document.getElementById("qz-warn-banner");
    if (!t) return;
    t.style.display = "block";
    t.textContent = msg;
    setTimeout(() => { if (t) t.style.display = "none"; }, 4000);
  };

  const submitNow = async (autoSubmitted = false, autoReason = "") => {
    if (submitting) return;
    submitting = true;
    teardown();

    overlay.innerHTML = `
      <div style="margin:auto;text-align:center;padding:30px;">
        <div style="font-size:38px;margin-bottom:10px;">⏳</div>
        <h2 style="margin:0 0 6px;">جاري تسليم وتصحيح إجاباتك على السيرفر...</h2>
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
        <div style="margin:auto;max-width:460px;width:92%;background:#1e293b;border:1px solid #334155;border-radius:20px;padding:28px;text-align:center;">
          <div style="font-size:48px;margin-bottom:8px;">${result.ok ? "🎉" : "⚠️"}</div>
          <h2 style="margin:0 0 8px;color:#fff;">${result.ok ? "تم تسليم الكويز بنجاح!" : "ملاحظة أثناء التسليم"}</h2>
          ${autoReason ? `<div style="background:#7f1d1d;color:#fecaca;padding:8px;border-radius:10px;font-size:12px;font-weight:700;margin-bottom:12px;">سبب التسليم التلقائي: ${esc(autoReason)}</div>` : ""}
          ${result.ok && result.showScore ? `
            <div style="background:#0f172a;border:2px solid #38bdf8;border-radius:14px;padding:16px;margin:14px 0;">
              <div style="font-size:13px;color:#94a3b8;">درجتك النهائية</div>
              <div style="font-size:36px;font-weight:900;color:#4ade80;">${result.score} / ${result.totalMarks}</div>
              <div style="font-size:12px;color:#cbd5e1;">إجابات صحيحة: ${result.correctCount} من ${result.totalQuestions}</div>
            </div>` : `
            <div style="background:#0f172a;border-radius:12px;padding:14px;margin:14px 0;font-size:13px;color:#cbd5e1;">
              ${result.ok ? "تم حفظ إجابتك وتصحيحها بأمان. ستظهر الدرجة فور إعلان الدكتور للنتائج." : esc(result.error || "تعذر التسليم")}
            </div>`}
          <button id="qz-finish-close" type="button" class="btn btn-blue" style="width:100%;padding:12px;">العودة لصفحة المقرر</button>
        </div>`;
      document.getElementById("qz-finish-close").onclick = async () => {
        overlay.remove();
        await fetchHub(hubData.student.id).catch(() => {});
        renderCoursePage();
      };
    } catch (e) {
      alert("تعذر إرسال الإجابة: " + e.message);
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
      showToast(`⚠️ مخالفة (${tabSwitches} / ${maxT}): ${reason}`);
      if (tabSwitches >= maxT) {
        submitNow(true, `تجاوز الحد الأقصى لمخالفات الشاشة (${maxT})`);
      }
    } else {
      showToast(`⚠️ تم تسجيل ملاحظة (${tabSwitches}): ${reason}`);
    }
    const badge = document.getElementById("qz-viol-badge");
    if (badge) badge.textContent = `⚠️ مخالفات: ${tabSwitches}${maxT ? `/${maxT}` : ""}`;
  };

  addSafeListener(document, "visibilitychange", () => {
    if (document.hidden) recordViolation("خروج من تبويب الامتحان");
  });
  addSafeListener(window, "blur", () => {
    recordViolation("فقدان التركيز / تبديل التطبيق");
  });
  if (st.requireFullscreen) {
    addSafeListener(document, "fullscreenchange", () => {
      if (!document.fullscreenElement && !submitting) {
        recordViolation("الخروج من وضع ملء الشاشة");
      }
    });
  }
  if (st.preventCopy) {
    for (const ev of ["copy", "cut", "paste", "contextmenu"]) {
      addSafeListener(overlay, ev, (e) => e.preventDefault());
    }
    addSafeListener(document, "keydown", (e) => {
      if (
        e.key === "F12" ||
        e.key === "PrintScreen" ||
        ((e.ctrlKey || e.metaKey) && ["c", "x", "v", "u", "s", "p"].includes(e.key.toLowerCase())) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c"].includes(e.key.toLowerCase()))
      ) {
        e.preventDefault();
        recordViolation("محاولة نسخ أو فتح أدوات المطور");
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

    const renderQuestionCard = (q, idx) => `
      <div style="background:#1e293b;border:1px solid #334155;border-radius:16px;padding:18px;margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;color:#94a3b8;font-weight:700;">
          <span>سؤال ${idx + 1} من ${qs.length}</span>
          <span>(${q.marks} درجة)</span>
        </div>
        <div style="font-size:17px;font-weight:800;color:#fff;margin-bottom:14px;line-height:1.6;">${esc(q.text)}</div>
        <div style="display:grid;gap:9px;">
          ${q.options.map((o) => {
            const picked = answers[q.id] !== undefined && Number(answers[q.id]) === Number(o.idx);
            return `
              <button type="button" class="qz-opt-btn" data-qid="${esc(q.id)}" data-oidx="${o.idx}"
                style="text-align:right;padding:12px 14px;border-radius:12px;border:2px solid ${picked ? "#38bdf8" : "#334155"};background:${picked ? "#0c4a6e" : "#0f172a"};color:#f8fafc;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:10px;">
                <span style="width:20px;height:20px;border-radius:50%;border:2px solid ${picked ? "#38bdf8" : "#64748b"};background:${picked ? "#38bdf8" : "transparent"};display:inline-block;flex-shrink:0;"></span>
                <span>${esc(o.text)}</span>
              </button>`;
          }).join("")}
        </div>
      </div>`;

    const questionsHtml = oneMode
      ? renderQuestionCard(qs[currentIdx], currentIdx)
      : qs.map((q, i) => renderQuestionCard(q, i)).join("");

    overlay.innerHTML = `
      ${watermarkHtml}
      <div style="position:relative;z-index:2;background:#020617;border-bottom:1px solid #1e293b;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <div style="font-weight:900;font-size:15px;color:#38bdf8;">📝 ${esc(quiz.title)}</div>
          <div style="font-size:11px;color:#94a3b8;">أجبت على ${answeredCount} من ${qs.length} سؤال</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          ${st.secondsPerQuestion > 0 ? `<span id="qz-qtimer" style="background:#7c2d12;color:#fed7aa;padding:6px 12px;border-radius:10px;font-weight:900;font-family:monospace;">سؤال: ${qSecLeft}ث</span>` : ""}
          <span id="qz-gtimer" style="background:${globalSecLeft <= 60 ? "#dc2626" : "#1e293b"};color:#fff;padding:6px 14px;border-radius:10px;font-weight:900;font-size:16px;font-family:monospace;">⏱️ ${fmtClock(globalSecLeft)}</span>
          <span id="qz-viol-badge" style="background:${tabSwitches > 0 ? "#7f1d1d" : "#1e293b"};color:${tabSwitches > 0 ? "#fecaca" : "#94a3b8"};padding:6px 10px;border-radius:10px;font-size:12px;font-weight:800;">⚠️ مخالفات: ${tabSwitches}${maxT ? `/${maxT}` : ""}</span>
        </div>
      </div>
      <div id="qz-warn-banner" style="display:none;position:relative;z-index:3;background:#dc2626;color:#fff;text-align:center;padding:8px;font-weight:800;font-size:13px;"></div>
      <div style="position:relative;z-index:2;flex:1;overflow-y:auto;padding:18px 14px;max-width:780px;width:100%;margin:0 auto;">
        ${questionsHtml}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;padding-bottom:30px;">
          ${oneMode && !st.preventBacktrack && currentIdx > 0
            ? `<button id="qz-prev-btn" type="button" class="btn btn-soft">→ السؤال السابق</button>`
            : `<span></span>`}
          ${oneMode && currentIdx < qs.length - 1
            ? `<button id="qz-next-btn" type="button" class="btn btn-blue">السؤال التالي ←</button>`
            : `<button id="qz-submit-btn" type="button" class="btn btn-success" style="padding:12px 24px;font-size:15px;">✅ تسليم الكويز نهائياً</button>`}
        </div>
      </div>`;

    overlay.querySelectorAll(".qz-opt-btn").forEach((b) => {
      b.onclick = () => {
        answers[b.dataset.qid] = Number(b.dataset.oidx);
        renderQuizUI();
      };
    });
    const prevBtn = document.getElementById("qz-prev-btn");
    if (prevBtn) prevBtn.onclick = () => { currentIdx--; renderQuizUI(); };
    const nextBtn = document.getElementById("qz-next-btn");
    if (nextBtn) nextBtn.onclick = () => {
      currentIdx++;
      if (st.secondsPerQuestion > 0) qSecLeft = Number(st.secondsPerQuestion);
      renderQuizUI();
    };
    const subBtn = document.getElementById("qz-submit-btn");
    if (subBtn) subBtn.onclick = () => {
      if (confirm(`تأكيد تسليم الكويز نهائياً؟ (أجبت على ${Object.keys(answers).length} من ${qs.length} سؤال)`)) {
        submitNow(false, "");
      }
    };
  };

  renderQuizUI();

  timerHandle = setInterval(() => {
    if (submitting) return;
    globalSecLeft--;
    const gEl = document.getElementById("qz-gtimer");
    if (gEl) {
      gEl.textContent = `⏱️ ${fmtClock(globalSecLeft)}`;
      if (globalSecLeft <= 60) gEl.style.background = "#dc2626";
    }
    if (globalSecLeft <= 0) {
      submitNow(true, "انتهاء الوقت المحدد للكويز");
      return;
    }
    if (st.secondsPerQuestion > 0) {
      qSecLeft--;
      const qEl = document.getElementById("qz-qtimer");
      if (qEl) qEl.textContent = `سؤال: ${Math.max(0, qSecLeft)}ث`;
      if (qSecLeft <= 0) {
        if (currentIdx < (quiz.questions || []).length - 1) {
          currentIdx++;
          qSecLeft = Number(st.secondsPerQuestion);
          renderQuizUI();
        } else {
          submitNow(true, "انتهاء وقت السؤال الأخير");
        }
      }
    }
  }, 1000);
}

function renderApp() {
  if (!hubData) return renderLoginScreen();
  if (selectedCourseId) renderCoursePage();
  else renderDashboard();
}

window.addEventListener("csai:checkin-success", async () => {
  if (hubData && hubData.student) {
    await fetchHub(hubData.student.id).catch(() => {});
    renderApp();
  }
});

async function bootstrap() {
  const locked = getLockedSid();
  if (!locked) return renderLoginScreen();
  try {
    await fetchHub(locked);
    renderApp();
  } catch (e) {
    renderLoginScreen(e.message);
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootstrap);
else bootstrap();
