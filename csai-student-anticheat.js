import { CONFIG } from "./config.js";
const API = CONFIG.apiBaseUrl;
const PULSES = [
  { id: "green_triangle", color: "#16A34A", labelAr: "مثلث أخضر", svg: '<svg viewBox="0 0 64 64" width="38" height="38"><polygon points="32,6 60,56 4,56" fill="#16A34A" stroke="#fff" stroke-width="3"/></svg>' },
  { id: "blue_circle", color: "#2563EB", labelAr: "دائرة زرقاء", svg: '<svg viewBox="0 0 64 64" width="38" height="38"><circle cx="32" cy="32" r="24" fill="#2563EB" stroke="#fff" stroke-width="3"/></svg>' },
  { id: "yellow_star", color: "#EAB308", labelAr: "نجمة صفراء", svg: '<svg viewBox="0 0 64 64" width="38" height="38"><polygon points="32,4 40,22 60,24 45,37 49,57 32,47 15,57 19,37 4,24 24,22" fill="#EAB308" stroke="#fff" stroke-width="3"/></svg>' },
  { id: "red_square", color: "#DC2626", labelAr: "مربع أحمر", svg: '<svg viewBox="0 0 64 64" width="38" height="38"><rect x="10" y="10" width="44" height="44" rx="8" fill="#DC2626" stroke="#fff" stroke-width="3"/></svg>' }
];

function detectStudentId() {
  const keys = ["muc_csai_locked_sid", "muc_student_id", "studentId", "muc_sid", "savedStudentId", "muc_logged_sid", "muc_last_student_id"];
  for (const k of keys) {
    const v = localStorage.getItem(k);
    if (v && /^\d{5,12}$/.test(v.trim())) return v.trim();
  }
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    const raw = localStorage.getItem(k) || "";
    if (raw.startsWith("{")) {
      try {
        const o = JSON.parse(raw);
        const cand = o.studentId || o.id || o.sid;
        if (cand && /^\d{5,12}$/.test(String(cand).trim())) return String(cand).trim();
      } catch {}
    }
  }
  return "";
}

function getDeviceFingerprint() {
  let d = localStorage.getItem("muc_device_id") || localStorage.getItem("deviceId");
  if (!d) {
    d = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("muc_device_id", d);
  }
  return d;
}

function requestGeoStrict() {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve({ ok: false, reason: "المتصفح لا يدعم تحديد الموقع الجغرافي" });
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; resolve({ ok: false, reason: "انتهت مهلة تحديد الموقع الجغرافي" }); } }, 7500);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (done) return; done = true; clearTimeout(timer);
        resolve({ ok: true, lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy || 0) });
      },
      (err) => {
        if (done) return; done = true; clearTimeout(timer);
        resolve({ ok: false, reason: err.code === 1 ? "يجب السماح بالوصول إلى موقعك الجغرافي لتسجيل الحضور" : "تعذر تحديد موقعك الجغرافي بدقة" });
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 0 }
    );
  });
}

function openCheckInModal(prefill = {}) {
  let overlay = document.getElementById("csai-checkin-overlay");
  if (overlay) overlay.remove();

  const lockedSid = localStorage.getItem("muc_csai_locked_sid") || "";
  const sid = prefill.studentId || lockedSid || detectStudentId();
  const isLocked = Boolean(lockedSid && /^\d{5,12}$/.test(lockedSid));
  let selectedPulse = prefill.pulse || "";

  overlay = document.createElement("div");
  overlay.id = "csai-checkin-overlay";
  overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.84);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:inherit;";

  const pulseButtonsHtml = PULSES.map((p) =>
    '<button type="button" class="csai-pulse-btn" data-pulse="' + p.id + '" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:12px 8px;border-radius:14px;border:2px solid #334155;background:#1e293b;color:#fff;cursor:pointer;font-weight:800;font-size:13px;transition:all .15s;">' +
    p.svg + '<span>' + p.labelAr + '</span></button>'
  ).join("");

  overlay.innerHTML = [
    '<div style="width:100%;max-width:420px;background:#0f172a;color:#f8fafc;border-radius:20px;padding:20px;border:1px solid #334155;box-shadow:0 20px 50px rgba(0,0,0,0.5);">',
    '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">',
    '    <div style="font-size:17px;font-weight:900;color:#38bdf8;">⚡ تسجيل الحضور الذكي — CSAI</div>',
    '    <button type="button" id="csai-close-modal" style="background:#1e293b;color:#cbd5e1;border:none;width:32px;height:32px;border-radius:50%;font-size:16px;cursor:pointer;">✕</button>',
    '  </div>',
    '  <div id="csai-geo-status" style="font-size:12px;padding:8px 12px;border-radius:10px;background:#1e293b;color:#fbbf24;margin-bottom:12px;font-weight:700;">📍 جاري التحقق من موقعك داخل حرم جامعة مايو (450م)...</div>',
    '  <div style="margin-bottom:12px;">',
    '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">',
    '      <label style="font-size:12px;color:#94a3b8;font-weight:700;">الرقم الجامعي (Student ID)</label>',
    '      <span id="csai-lock-badge" style="font-size:11px;color:#38bdf8;font-weight:700;">' + (isLocked ? "🔒 مقفول على حسابك" : "يُقفل تلقائياً بعد الحفظ") + '</span>',
    '    </div>',
    '    <input id="csai-sid-input" type="text" inputmode="numeric" value="' + sid + '" ' + (isLocked ? "readonly" : "") + ' placeholder="مثال: 25120905" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid ' + (isLocked ? "#0284c7" : "#475569") + ';background:' + (isLocked ? "#0b192c" : "#1e293b") + ';color:#fff;font-size:16px;font-weight:800;text-align:center;font-family:monospace;">',
    '  </div>',
    '  <div style="margin-bottom:14px;">',
    '    <label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:4px;font-weight:700;">كود المحاضرة المتغير (6 أرقام — كل 10 ثواني)</label>',
    '    <input id="csai-pin-input" type="text" inputmode="numeric" maxlength="6" value="' + (prefill.pin || "") + '" placeholder="______" style="width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:2px solid #f59e0b;background:#020617;color:#f59e0b;font-size:28px;font-weight:900;letter-spacing:10px;text-align:center;font-family:monospace;">',
    '  </div>',
    '  <div style="margin-bottom:14px;">',
    '    <label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:8px;font-weight:700;">اختر الشكل واللون المضيء على الشاشة الآن (يتجدد كل 2.5ث):</label>',
    '    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' + pulseButtonsHtml + '</div>',
    '  </div>',
    '  <div id="csai-checkin-msg" style="display:none;padding:10px 12px;border-radius:10px;font-size:13px;font-weight:700;margin-bottom:12px;text-align:center;"></div>',
    '  <button type="button" id="csai-submit-checkin" style="width:100%;padding:13px;border-radius:12px;border:none;background:#16a34a;color:#fff;font-size:16px;font-weight:900;cursor:pointer;">✅ تأكيد تسجيل الحضور الآن</button>',
    '</div>'
  ].join("\n");

  document.body.appendChild(overlay);

  const geoBox = document.getElementById("csai-geo-status");
  const pinInp = document.getElementById("csai-pin-input");
  const sidInp = document.getElementById("csai-sid-input");
  const msgBox = document.getElementById("csai-checkin-msg");
  const submitBtn = document.getElementById("csai-submit-checkin");

  document.getElementById("csai-close-modal").onclick = () => overlay.remove();
  if (pinInp && !prefill.pin) setTimeout(() => pinInp.focus(), 100);

  const pulseBtns = Array.from(overlay.querySelectorAll(".csai-pulse-btn"));
  const highlightPulse = (pid) => {
    selectedPulse = pid;
    pulseBtns.forEach((b) => {
      const active = b.getAttribute("data-pulse") === pid;
      b.style.borderColor = active ? "#38bdf8" : "#334155";
      b.style.background = active ? "#0c4a6e" : "#1e293b";
      b.style.transform = active ? "scale(1.03)" : "scale(1)";
    });
  };
  pulseBtns.forEach((b) => (b.onclick = () => highlightPulse(b.getAttribute("data-pulse"))));
  if (selectedPulse) highlightPulse(selectedPulse);

  const geoPromise = requestGeoStrict().then((g) => {
    if (g.ok) {
      geoBox.style.color = "#4ade80";
      geoBox.textContent = "📍 تم التقاط موقعك (الدقة: " + g.accuracy + "م) — جاري التحقق من نطاق الجامعة...";
    } else {
      geoBox.style.color = "#f87171";
      geoBox.textContent = "⚠️ " + g.reason;
    }
    return g;
  });

  const showMsg = (text, ok) => {
    msgBox.style.display = "block";
    msgBox.style.background = ok ? "#14532d" : "#7f1d1d";
    msgBox.style.color = ok ? "#bbf7d0" : "#fecaca";
    msgBox.textContent = text;
  };

  submitBtn.onclick = async () => {
    const sVal = (sidInp.value || "").trim();
    const pVal = (pinInp.value || "").replace(/\D/g, "").trim();
    if (!sVal) return showMsg("❌ من فضلك أدخل رقمك الجامعي أولاً.", false);
    if (pVal.length !== 6) return showMsg("❌ يجب إدخال كود PIN المكوّن من 6 أرقام.", false);
    if (!selectedPulse) return showMsg("❌ اختر الشكل واللون المضيء الآن على شاشة المحاضرة.", false);

    submitBtn.disabled = true;
    submitBtn.textContent = "⏳ جاري التحقق عبر سيرفر Cloudflare...";
    msgBox.style.display = "none";

    try {
      const g = await geoPromise;
      const payload = {
        sessionId: prefill.sessionId || undefined,
        studentId: sVal,
        pin: pVal,
        pulseId: selectedPulse,
        lat: g.ok ? g.lat : undefined,
        lng: g.ok ? g.lng : undefined,
        accuracy: g.ok ? g.accuracy : undefined,
        geoError: g.ok ? undefined : g.reason,
        deviceId: getDeviceFingerprint(),
        deviceName: (navigator.userAgent || "").slice(0, 80),
        method: prefill.sessionId ? "QR_PULSE" : "PIN_PULSE"
      };
      const res = await fetch(API + "/api/attendance/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showMsg("❌ " + (data.error || "تعذر تسجيل الحضور."), false);
        submitBtn.disabled = false;
        submitBtn.textContent = "✅ تأكيد تسجيل الحضور الآن";
        return;
      }
      localStorage.setItem("muc_csai_locked_sid", sVal);
      localStorage.setItem("muc_student_id", sVal);
      sidInp.readOnly = true;
      const badge = document.getElementById("csai-lock-badge");
      if (badge) badge.textContent = "🔒 مقفول على حسابك";
      const extra = data.alreadyRecorded ? " (تم تسجيلك مسبقاً)" : "";
      window.dispatchEvent(new CustomEvent("csai:checkin-success"));
      showMsg("🎉 تم تسجيل حضورك بنجاح يا " + (data.studentName || sVal) + extra + "!", true);
      submitBtn.textContent = "✔ تم التسجيل بنجاح";
      submitBtn.style.background = "#0284c7";
      setTimeout(() => { overlay.remove(); }, 2200);
    } catch (e) {
      showMsg("❌ تعذر الاتصال بالسيرفر: " + e.message, false);
      submitBtn.disabled = false;
      submitBtn.textContent = "✅ تأكيد تسجيل الحضور الآن";
    }
  };
}

function attachAntiCheatHooks() {
  const btnPin = document.getElementById("btn-enter-pin");
  if (btnPin && !btnPin.dataset.csaiBound) {
    btnPin.dataset.csaiBound = "1";
    btnPin.addEventListener("click", (e) => {
      if (!navigator.onLine) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openCheckInModal({});
    }, true);
  }

  const params = new URLSearchParams(window.location.search);
  const qSession = params.get("session");
  const qPin = params.get("pin");
  const qPulse = params.get("pulse");
  if (qSession && qPin && navigator.onLine) {
    setTimeout(() => openCheckInModal({ sessionId: qSession, pin: qPin, pulse: qPulse || "" }), 400);
  }
}

window.CSAI_STUDENT_CHECKIN = { open: openCheckInModal };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attachAntiCheatHooks);
else attachAntiCheatHooks();
