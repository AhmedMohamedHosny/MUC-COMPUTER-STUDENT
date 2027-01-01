// MUC CSAI Real Web Push Client (v10.13 — Android, Desktop & iOS 16.4+ PWA)
(function () {
  const DISMISS_KEY = "muc_push_banner_dismissed_v1";
  let cachedVapidKey = "";
  let busy = false;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);

  function getStudentId() {
    return (
      localStorage.getItem("muc_student_id") ||
      localStorage.getItem("muc_csai_locked_sid") ||
      localStorage.getItem("muc_csai_remember_sid") ||
      ""
    ).trim();
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }
  function supportsPush() {
    return ("serviceWorker" in navigator) && ("PushManager" in window) && ("Notification" in window);
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  function showMiniToast(msg, ok = true) {
    let el = document.getElementById("muc-push-toast");
    if (el) el.remove();
    el = document.createElement("div");
    el.id = "muc-push-toast";
    el.dir = isEn() ? "ltr" : "rtl";
    el.style.cssText = `position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:100050;background:${ok ? "#15803d" : "#991b1b"};color:#fff;padding:10px 16px;border-radius:12px;font-size:12.5px;font-weight:800;box-shadow:0 12px 32px rgba(0,0,0,0.34);max-width:90vw;text-align:center;font-family:inherit;`;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .25s"; setTimeout(() => el.remove(), 260); }, 3600);
  }

  async function getVapidKey() {
    if (cachedVapidKey) return cachedVapidKey;
    const res = await fetch("/api/push/vapid-public-key");
    const d = await res.json();
    if (!res.ok || !d.publicKey) throw new Error(d.error || "Failed to load push key");
    cachedVapidKey = d.publicKey;
    return cachedVapidKey;
  }

  async function getCurrentSub() {
    if (!supportsPush()) return null;
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription();
  }

  async function syncSubWithServer(sub, studentId) {
    if (!sub || !studentId) return;
    const json = sub.toJSON ? sub.toJSON() : sub;
    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId,
        subscription: json,
        deviceLabel: (navigator.userAgent || "").slice(0, 120)
      })
    });
  }

  async function enablePush({ silent = false } = {}) {
    if (busy) return false;
    const sid = getStudentId();
    if (!sid) {
      if (!silent) showMiniToast(L("سجّل دخولك بالرقم الجامعي أولاً لتفعيل الإشعارات.", "Sign in first to enable notifications."), false);
      return false;
    }
    if (isIOS() && !isStandalone()) {
      if (!silent) showMiniToast(L("على الآيفون: اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية» أولاً ثم فعّل الإشعارات.", "On iPhone: tap Share ⬆️ -> Add to Home Screen first, then enable notifications."), false);
      return false;
    }
    if (!supportsPush()) {
      if (!silent) showMiniToast(L("هذا المتصفح لا يدعم الإشعارات الفورية.", "Push notifications are not supported in this browser."), false);
      return false;
    }

    busy = true;
    try {
      const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (perm !== "granted") {
        if (!silent) showMiniToast(L("تم رفض إذن الإشعارات — يمكنك تفعيله من إعدادات المتصفح.", "Notification permission denied."), false);
        return false;
      }

      const reg = await navigator.serviceWorker.ready;
      const vapidKey = await getVapidKey();
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey)
        });
      }
      await syncSubWithServer(sub, sid);
      localStorage.setItem("muc_notifs_on", "1");
      document.getElementById("muc-push-smart-banner")?.remove();
      if (!silent) showMiniToast(L("✅ تم تفعيل إشعارات الموبايل الفورية بنجاح!", "✅ Real mobile push notifications enabled!"));
      refreshPushCards();
      return true;
    } catch (err) {
      if (!silent) showMiniToast(L("تعذر تفعيل الإشعارات: ", "Push error: ") + (err.message || err), false);
      return false;
    } finally {
      busy = false;
    }
  }

  async function disablePush() {
    if (busy) return;
    busy = true;
    try {
      const sub = await getCurrentSub();
      if (sub) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint })
        }).catch(() => {});
        await sub.unsubscribe().catch(() => {});
      }
      localStorage.setItem("muc_notifs_on", "0");
      showMiniToast(L("تم إيقاف الإشعارات الفورية على هذا الجهاز.", "Push notifications disabled on this device."));
      refreshPushCards();
    } finally {
      busy = false;
    }
  }

  async function sendTestPush() {
    const sid = getStudentId();
    const sub = await getCurrentSub();
    if (!sid || !sub) {
      const ok = await enablePush();
      if (!ok) return;
    }
    const activeSub = await getCurrentSub();
    if (!activeSub) return;
    showMiniToast(L("⏳ جاري إرسال إشعار فوري لجهازك...", "⏳ Sending live push notification..."));
    const res = await fetch("/api/push/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: sid, endpoint: activeSub.endpoint })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.sent > 0) {
      showMiniToast(L("🔔 تم الإرسال! راجع شريط الإشعارات أعلى جهازك.", "🔔 Sent! Check your device notification bar."));
    } else {
      showMiniToast(L("تعذر إرسال الإشعار التجريبي: ", "Test failed: ") + (d.error || d.status || "error"), false);
    }
  }

  async function refreshPushCards() {
    const sub = await getCurrentSub().catch(() => null);
    const active = Boolean(sub && Notification.permission === "granted");
    document.querySelectorAll(".muc-push-card").forEach((card) => {
      const stEl = card.querySelector(".mpc-status");
      const btnTog = card.querySelector(".mpc-toggle");
      const btnTest = card.querySelector(".mpc-test");
      if (stEl) {
        stEl.textContent = active ? L("● مفعّلة على هذا الجهاز", "● Active on this device") : L("○ غير مفعّلة بعد", "○ Not enabled yet");
        stEl.style.color = active ? "#16a34a" : "#d97706";
      }
      if (btnTog) {
        btnTog.textContent = active ? L("إيقاف الإشعارات", "Disable Push") : L("🔔 تفعيل الإشعارات الفورية", "🔔 Enable Push");
        btnTog.style.background = active ? "rgba(148,163,184,0.18)" : "#8b1a2b";
        btnTog.style.color = active ? "inherit" : "#fff";
      }
      if (btnTest) btnTest.style.display = active ? "inline-flex" : "none";
    });
  }

  function buildPushCard() {
    const isDark = document.body.classList.contains("dark") || localStorage.getItem("muc_theme") === "dark";
    const card = document.createElement("div");
    card.className = "muc-push-card";
    card.dir = isEn() ? "ltr" : "rtl";
    card.style.cssText = `margin:12px 0;padding:14px 16px;border-radius:14px;border:1px solid ${isDark ? "#2d3240" : "#e2e8f0"};background:${isDark ? "#1c2029" : "#fff"};display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;box-shadow:0 4px 14px rgba(0,0,0,0.06);`;
    const iosNote = (isIOS() && !isStandalone())
      ? `<div style="font-size:11.5px;color:#d97706;margin-top:4px;font-weight:700;">📱 ${L("لمستخدمي الآيفون: أضف البوابة للشاشة الرئيسية أولاً (Share ⬆️ -> Add to Home Screen) لتفعيل الإشعارات.", "iPhone tip: Tap Share ⬆️ -> Add to Home Screen first to enable Push.")}</div>`
      : "";
    card.innerHTML = `
      <div style="flex:1;min-width:210px;">
        <div style="font-size:13.5px;font-weight:800;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span>🔔 ${L("إشعارات الموبايل الفورية (خارج التطبيق)", "Instant Mobile Push Notifications")}</span>
          <span class="mpc-status" style="font-size:11.5px;font-weight:800;"></span>
        </div>
        <div style="font-size:12px;opacity:0.78;margin-top:3px;">${L("تصلك فوراً على شاشة هاتفك عند رفع محاضرة جديدة أو إعلان من الدكتور أو نشر اختبار أو درجات.", "Get notified immediately on your phone when lectures, announcements, quizzes, or grades are posted.")}</div>
        ${iosNote}
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <button type="button" class="mpc-test" style="display:none;align-items:center;gap:5px;padding:8px 13px;border-radius:10px;border:1px solid rgba(22,163,74,0.35);background:rgba(22,163,74,0.14);color:#16a34a;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;">⚡ ${L("تجربة إشعار الآن", "Send Test")}</button>
        <button type="button" class="mpc-toggle" style="padding:8px 15px;border-radius:10px;border:none;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit;"></button>
      </div>`;
    card.querySelector(".mpc-toggle").onclick = async () => {
      const sub = await getCurrentSub().catch(() => null);
      if (sub && Notification.permission === "granted") await disablePush();
      else await enablePush();
    };
    card.querySelector(".mpc-test").onclick = sendTestPush;
    return card;
  }

  async function maybeShowSmartBanner() {
    if (document.getElementById("muc-push-smart-banner")) return;
    if (!getStudentId() || !supportsPush()) return;
    if (Notification.permission === "denied") return;
    if (sessionStorage.getItem(DISMISS_KEY) === "1") return;

    const sub = await getCurrentSub().catch(() => null);
    if (sub && Notification.permission === "granted") {
      syncSubWithServer(sub, getStudentId()).catch(() => {});
      return;
    }
    if (isIOS() && !isStandalone()) return;

    const app = document.getElementById("app");
    if (!app || app.querySelector(".login-card, #login-form")) return;

    const isDark = document.body.classList.contains("dark") || localStorage.getItem("muc_theme") === "dark";
    const bar = document.createElement("div");
    bar.id = "muc-push-smart-banner";
    bar.dir = isEn() ? "ltr" : "rtl";
    bar.style.cssText = `position:fixed;bottom:76px;inset-inline:14px;max-width:460px;margin:0 auto;z-index:9990;background:${isDark ? "#1a1e27" : "#ffffff"};color:${isDark ? "#eef1f6" : "#0f172a"};border:1px solid ${isDark ? "#333b4d" : "#e2e8f0"};border-radius:16px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 16px 42px rgba(0,0,0,0.28);`;
    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
        <div style="width:36px;height:36px;border-radius:11px;background:rgba(139,26,43,0.14);color:#8b1a2b;display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;">🔔</div>
        <div style="min-width:0;">
          <div style="font-size:12.5px;font-weight:800;">${L("فعّل إشعارات المحاضرات والدرجات", "Enable Live Lecture & Grade Alerts")}</div>
          <div style="font-size:11px;opacity:0.75;">${L("تنبيه فوري على موبايلك أول ما ينزل ملف أو إعلان أو كويز", "Instant push notifications directly on your phone")}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
        <button type="button" id="mpsb-go" style="background:#8b1a2b;color:#fff;border:none;padding:7px 12px;border-radius:9px;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;">${L("تفعيل", "Enable")}</button>
        <button type="button" id="mpsb-x" style="background:transparent;border:none;color:inherit;opacity:0.6;font-size:15px;cursor:pointer;padding:4px 6px;">✕</button>
      </div>`;
    document.body.appendChild(bar);
    bar.querySelector("#mpsb-go").onclick = () => enablePush();
    bar.querySelector("#mpsb-x").onclick = () => {
      sessionStorage.setItem(DISMISS_KEY, "1");
      bar.remove();
    };
  }

  function injectPushCardsIntoViews() {
    if (!getStudentId()) return;
    const pfNotifs = document.getElementById("pf-notifs");
    if (pfNotifs) {
      if (!pfNotifs.dataset.mucPushWired) {
        pfNotifs.dataset.mucPushWired = "1";
        pfNotifs.addEventListener("click", () => {
          setTimeout(() => {
            if (pfNotifs.classList.contains("on")) enablePush();
            else disablePush();
          }, 80);
        });
      }
      const host = pfNotifs.closest(".settings-card, .card, section") || pfNotifs.parentElement;
      if (host && !host.querySelector(".muc-push-card")) {
        host.appendChild(buildPushCard());
        refreshPushCards();
      }
    }

    const notifHeader = document.querySelector(".notifs-page, [data-view='notifications'], .notifications-list");
    if (notifHeader && !notifHeader.querySelector(".muc-push-card")) {
      notifHeader.insertBefore(buildPushCard(), notifHeader.firstChild);
      refreshPushCards();
    }
  }

  window.MUC_PUSH = { enable: enablePush, disable: disablePush, test: sendTestPush, status: getCurrentSub };

  const obs = new MutationObserver(() => {
    injectPushCardsIntoViews();
  });
  const boot = () => {
    obs.observe(document.body, { childList: true, subtree: true });
    injectPushCardsIntoViews();
    setTimeout(maybeShowSmartBanner, 2200);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
