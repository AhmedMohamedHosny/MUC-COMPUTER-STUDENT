// MUC CSAI Native App UX Pack: First-Visit Shimmer Skeletons + Floating Loader Pill + External Link Confirm (v9.2)
(function () {
  if (window.__MUC_APP_UX_V92__) return;
  window.__MUC_APP_UX_V92__ = true;

  const SKIP_EXT_KEY = "muc_csai_skip_ext_confirm_v1";
  const visitedViews = new Set();
  const origWindowOpen = window.open ? window.open.bind(window) : null;

  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    return (localStorage.getItem("muc_lang") || "").toLowerCase().startsWith("en");
  }

  function isDark() {
    return document.body && document.body.classList.contains("dark");
  }

  // ======================================================
  // 1. Styles: Skeleton Shimmer + Floating "يتم التحميل" Pill + External Link Dialog
  // ======================================================
  function injectStyles() {
    if (document.getElementById("muc-app-ux-css")) return;
    const st = document.createElement("style");
    st.id = "muc-app-ux-css";
    st.textContent = `
      /* ===== Shimmer Skeleton Overlay (matches native mobile LMS feel) ===== */
      .main-area { position: relative; }

      .muc-skel-overlay {
        position: absolute;
        inset: 0;
        z-index: 40;
        background: var(--bg, #f6f7f9);
        padding: 18px 16px 90px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        opacity: 1;
        transition: opacity 0.22s ease;
        pointer-events: auto;
      }
      body.dark .muc-skel-overlay {
        background: #14171c;
      }
      .muc-skel-overlay.fade-out {
        opacity: 0;
        pointer-events: none;
      }
      @media (min-width: 900px) {
        .muc-skel-overlay {
          padding: 24px 28px 48px;
        }
      }

      .muc-sk {
        position: relative;
        overflow: hidden;
        background: #e5e7eb;
        border-radius: 12px;
      }
      body.dark .muc-sk {
        background: #23272f;
      }
      .muc-sk::after {
        content: "";
        position: absolute;
        inset: 0;
        transform: translateX(-100%);
        background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.55) 50%, transparent 100%);
        animation: mucSkShimmer 1.15s ease-in-out infinite;
      }
      body.dark .muc-sk::after {
        background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 50%, transparent 100%);
      }
      @keyframes mucSkShimmer {
        100% { transform: translateX(100%); }
      }

      .muc-sk-list {
        display: flex;
        flex-direction: column;
        gap: 18px;
        max-width: 780px;
        width: 100%;
        margin: 0 auto;
      }
      .muc-sk-row {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 4px 2px;
      }
      .muc-sk-circle {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .muc-sk-lines {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .muc-sk-bar {
        height: 14px;
        border-radius: 999px;
      }
      .muc-sk-cards {
        display: flex;
        flex-direction: column;
        gap: 14px;
        max-width: 1100px;
        width: 100%;
        margin: 0 auto;
      }
      .muc-sk-card-lg {
        height: 118px;
        border-radius: 16px;
        width: 100%;
      }
      .muc-sk-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 16px;
        width: 100%;
      }
      .muc-sk-course {
        height: 195px;
        border-radius: 16px;
      }

      /* ===== Centered Floating "يتم التحميل" Pill ===== */
      #muc-loading-pill {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) scale(0.94);
        z-index: 99985;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 15px 22px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.96);
        color: #1e293b;
        border: 1px solid rgba(15, 23, 42, 0.08);
        box-shadow: 0 16px 42px rgba(15, 23, 42, 0.22);
        font-size: 14px;
        font-weight: 700;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s ease, transform 0.18s ease;
        backdrop-filter: blur(10px);
      }
      body.dark #muc-loading-pill {
        background: rgba(34, 38, 44, 0.96);
        color: #cbd5e1;
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.55);
      }
      #muc-loading-pill.show {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
      .muc-pill-spin {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 2.5px solid rgba(148, 163, 184, 0.26);
        border-top-color: #8b1a2b;
        animation: mucPillSpin 0.72s linear infinite;
        flex-shrink: 0;
      }
      body.dark .muc-pill-spin {
        border-color: rgba(255, 255, 255, 0.14);
        border-top-color: #e2e8f0;
      }
      @keyframes mucPillSpin {
        to { transform: rotate(360deg); }
      }

      /* ===== External Link Confirmation Modal ===== */
      #muc-ext-modal {
        position: fixed;
        inset: 0;
        z-index: 999994;
        background: rgba(0, 0, 0, 0.66);
        backdrop-filter: blur(3px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: mucExtFade 0.18s ease-out;
      }
      @keyframes mucExtFade {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      .muc-ext-box {
        width: 100%;
        max-width: 356px;
        border-radius: 16px;
        background: #ffffff;
        color: #0f172a;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.36);
        border: 1px solid #e2e8f0;
        overflow: hidden;
        animation: mucExtPop 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      }
      body.dark .muc-ext-box {
        background: #23262b;
        color: #f1f5f9;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 26px 70px rgba(0, 0, 0, 0.62);
      }
      @keyframes mucExtPop {
        from { opacity: 0; transform: scale(0.93) translateY(8px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      .muc-ext-body {
        padding: 22px 20px 18px;
      }
      .muc-ext-msg {
        margin: 0 0 16px;
        font-size: 14.5px;
        line-height: 1.75;
        font-weight: 500;
        color: #334155;
      }
      body.dark .muc-ext-msg {
        color: #d1d5db;
      }
      .muc-ext-url {
        margin: 0;
        font-size: 14px;
        font-weight: 800;
        line-height: 1.65;
        direction: ltr;
        text-align: center;
        word-break: break-all;
        color: #0f172a;
        background: rgba(148, 163, 184, 0.12);
        padding: 10px 12px;
        border-radius: 10px;
      }
      body.dark .muc-ext-url {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.06);
      }
      .muc-ext-check-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 20px;
        border-top: 1px solid #e2e8f0;
        cursor: pointer;
        user-select: none;
        font-size: 14px;
        font-weight: 600;
        color: #334155;
      }
      body.dark .muc-ext-check-row {
        border-top-color: rgba(255, 255, 255, 0.09);
        color: #d1d5db;
      }
      .muc-ext-check-row input {
        width: 19px;
        height: 19px;
        accent-color: #8b1a2b;
        cursor: pointer;
        flex-shrink: 0;
      }
      .muc-ext-actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 10px;
        padding: 10px 16px 14px;
        border-top: 1px solid #e2e8f0;
      }
      body.dark .muc-ext-actions {
        border-top-color: rgba(255, 255, 255, 0.09);
      }
      .muc-ext-btn {
        background: transparent;
        border: none;
        padding: 8px 16px;
        border-radius: 9px;
        font-size: 14px;
        font-weight: 800;
        font-family: inherit;
        cursor: pointer;
        color: #64748b;
        transition: background 0.15s;
      }
      body.dark .muc-ext-btn {
        color: #cbd5e1;
      }
      .muc-ext-btn:hover {
        background: rgba(148, 163, 184, 0.16);
      }
      .muc-ext-btn.primary {
        color: #8b1a2b;
      }
      body.dark .muc-ext-btn.primary {
        color: #f59e0b;
      }
    `;
    document.head.appendChild(st);
  }

  // ======================================================
  // 2. Centered Floating "يتم التحميل" Pill Controller
  // ======================================================
  let pillCount = 0;
  let pillDelayTimer = null;

  function ensurePill() {
    let el = document.getElementById("muc-loading-pill");
    if (!el && document.body) {
      el = document.createElement("div");
      el.id = "muc-loading-pill";
      el.innerHTML = '<span class="muc-pill-spin"></span><span id="muc-pill-txt"></span>';
      document.body.appendChild(el);
    }
    if (el) {
      const en = isEn();
      el.dir = en ? "ltr" : "rtl";
      const txt = el.querySelector("#muc-pill-txt");
      if (txt) txt.textContent = en ? "Loading..." : "يتم التحميل";
    }
    return el;
  }

  function showLoadingPill(immediate) {
    if (document.getElementById("muc-splash-screen")) return;
    pillCount++;
    const run = () => {
      if (pillCount <= 0 || document.getElementById("muc-splash-screen")) return;
      const el = ensurePill();
      if (el) el.classList.add("show");
    };
    if (immediate) {
      run();
    } else if (!pillDelayTimer) {
      pillDelayTimer = setTimeout(() => {
        pillDelayTimer = null;
        run();
      }, 220);
    }
  }

  function hideLoadingPill() {
    pillCount = Math.max(0, pillCount - 1);
    if (pillCount > 0) return;
    if (pillDelayTimer) {
      clearTimeout(pillDelayTimer);
      pillDelayTimer = null;
    }
    const el = document.getElementById("muc-loading-pill");
    if (el) el.classList.remove("show");
  }

  // Hook fetch so any slow server request (>220ms) shows the sleek "يتم التحميل" pill
  const prevFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    const isTracked =
      urlStr.includes("/api/") &&
      !urlStr.includes("/api/time") &&
      !urlStr.includes("/api/session/live-code/");
    if (isTracked) showLoadingPill(false);
    try {
      return await prevFetch(input, init);
    } finally {
      if (isTracked) hideLoadingPill();
    }
  };

  // ======================================================
  // 3. First-Visit-Per-Tab Skeleton Shimmer Engine
  // ======================================================
  function buildSkeletonHtml(kind) {
    if (kind === "course") {
      return `
        <div class="muc-sk-cards">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px;">
            <div class="muc-sk" style="width:68%;height:26px;border-radius:10px;"></div>
            <div class="muc-sk" style="width:64px;height:64px;border-radius:14px;flex-shrink:0;"></div>
          </div>
          <div class="muc-sk muc-sk-card-lg"></div>
          <div class="muc-sk muc-sk-card-lg"></div>
          <div class="muc-sk muc-sk-card-lg"></div>
          <div class="muc-sk muc-sk-card-lg"></div>
        </div>
      `;
    }
    if (kind === "grid") {
      return `
        <div class="muc-sk-cards">
          <div class="muc-sk" style="height:82px;border-radius:16px;"></div>
          <div class="muc-sk" style="height:44px;border-radius:12px;width:100%;"></div>
          <div class="muc-sk-grid">
            <div class="muc-sk muc-sk-course"></div>
            <div class="muc-sk muc-sk-course"></div>
            <div class="muc-sk muc-sk-course"></div>
          </div>
        </div>
      `;
    }
    // Default: "list" (Messages/Notifications/Schedule/Grades/History/Quizzes)
    const rows = Array.from({ length: 7 }, (_, i) => `
      <div class="muc-sk-row">
        <div class="muc-sk muc-sk-circle"></div>
        <div class="muc-sk-lines">
          <div class="muc-sk muc-sk-bar" style="width:${76 - (i % 3) * 10}%;"></div>
          <div class="muc-sk muc-sk-bar" style="width:${52 - (i % 2) * 12}%;opacity:.75;"></div>
        </div>
      </div>
    `).join("");
    return `<div class="muc-sk-list">${rows}</div>`;
  }

  function detectCurrentView() {
    const mainArea = document.querySelector("#app .main-area");
    if (!mainArea) return null;
    if (document.querySelector(".mnl-page")) return null;

    if (document.querySelector(".course-workspace-screen")) {
      const code = (document.querySelector(".cover-code")?.textContent || "course").trim();
      return { key: "course:" + code, kind: "course", showPill: true, duration: 420 };
    }

    const activeNav =
      document.querySelector(".bottom-nav button.active[data-nav]") ||
      document.querySelector(".portal-topbar .nav-btn.active[data-nav]");
    const navKey = activeNav ? activeNav.dataset.nav : "";

    // Never delay live Attendance scanner screen
    if (navKey === "attend") return null;

    if (navKey === "home" || navKey === "courses") {
      return { key: "tab:" + navKey, kind: "grid", showPill: false, duration: 340 };
    }
    if (navKey) {
      return { key: "tab:" + navKey, kind: "list", showPill: false, duration: 360 };
    }

    const h1 = (document.querySelector("#app .t-screen")?.textContent || "").trim();
    if (h1) {
      return { key: "screen:" + h1, kind: "list", showPill: false, duration: 360 };
    }
    return null;
  }

  let forceNextSkeleton = false;

  function maybePlayFirstVisitSkeleton() {
    if (document.getElementById("muc-splash-screen")) return;
    const mainArea = document.querySelector("#app .main-area");
    if (!mainArea) return;

    const view = detectCurrentView();
    if (!view) return;

    if (!forceNextSkeleton && visitedViews.has(view.key)) return;
    forceNextSkeleton = false;
    visitedViews.add(view.key);

    const existing = mainArea.querySelector(".muc-skel-overlay");
    if (existing) existing.remove();

    const sk = document.createElement("div");
    sk.className = "muc-skel-overlay";
    sk.dir = isEn() ? "ltr" : "rtl";
    sk.innerHTML = buildSkeletonHtml(view.kind);
    mainArea.appendChild(sk);

    if (view.showPill) showLoadingPill(true);

    setTimeout(() => {
      if (view.showPill) hideLoadingPill();
      sk.classList.add("fade-out");
      setTimeout(() => { if (sk.parentNode) sk.remove(); }, 240);
    }, view.duration);
  }

  // When user clicks any Refresh button, allow skeleton to replay cleanly on that view
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#c-refresh, #sch-refresh, #pf-refresh, #muc-retry-online");
    if (b) {
      forceNextSkeleton = true;
    }
  }, true);

  // ======================================================
  // 4. External Link Confirmation Modal (with "Don't show again")
  // ======================================================
  function isExternalUrl(rawHref) {
    if (!rawHref) return false;
    try {
      const u = new URL(rawHref, location.href);
      if (u.protocol !== "http:" && u.protocol !== "https:") return false;
      return u.origin !== location.origin;
    } catch {
      return false;
    }
  }

  function openExternalConfirm(urlStr) {
    if (localStorage.getItem(SKIP_EXT_KEY) === "1") {
      if (origWindowOpen) origWindowOpen(urlStr, "_blank", "noopener");
      else location.href = urlStr;
      return;
    }

    const prev = document.getElementById("muc-ext-modal");
    if (prev) prev.remove();

    const en = isEn();
    const ov = document.createElement("div");
    ov.id = "muc-ext-modal";
    ov.dir = en ? "ltr" : "rtl";
    ov.innerHTML = `
      <div class="muc-ext-box" role="dialog" aria-modal="true">
        <div class="muc-ext-body">
          <p class="muc-ext-msg">
            ${en
              ? "You are about to leave the app to open the following link in your device's web browser. Do you want to continue?"
              : "إنك بصدد ترك التطبيق لفتح الرابط الآتي في مستعرض الويب لجهازك. هل ترغب بالمتابعة؟"}
          </p>
          <p class="muc-ext-url">${String(urlStr).replace(/</g, "&lt;")}</p>
        </div>
        <label class="muc-ext-check-row">
          <span>${en ? "Don't show this again." : "لا تُظهر ذلك مجدداً."}</span>
          <input id="muc-ext-skip" type="checkbox" />
        </label>
        <div class="muc-ext-actions">
          <button id="muc-ext-cancel" type="button" class="muc-ext-btn">${en ? "Cancel" : "إلغاء"}</button>
          <button id="muc-ext-ok" type="button" class="muc-ext-btn primary">${en ? "Continue" : "تم"}</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    const close = () => ov.remove();
    ov.querySelector("#muc-ext-cancel").onclick = close;
    ov.onclick = (e) => { if (e.target === ov) close(); };
    ov.querySelector("#muc-ext-ok").onclick = () => {
      const skip = ov.querySelector("#muc-ext-skip").checked;
      if (skip) {
        try { localStorage.setItem(SKIP_EXT_KEY, "1"); } catch {}
      }
      close();
      if (origWindowOpen) origWindowOpen(urlStr, "_blank", "noopener");
      else window.location.assign(urlStr);
    };
  }

  // Intercept external <a> clicks in bubble phase (after csai-file-viewer.js handles in-app PDFs!)
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented) return;
    const a = e.target.closest("a[href]");
    if (!a) return;
    if (a.hasAttribute("download") || a.id === "mfv-download") return;

    const rawHref = a.getAttribute("href") || "";
    const fullHref = a.href || rawHref;
    const isOpenExternalBtn = a.id === "mfv-newtab";

    if (!isOpenExternalBtn && !isExternalUrl(fullHref)) return;
    if (localStorage.getItem(SKIP_EXT_KEY) === "1") return;

    e.preventDefault();
    openExternalConfirm(fullHref);
  }, false);

  // Also intercept window.open() calls to external links (e.g., from Notifications list)
  if (origWindowOpen) {
    window.open = function (url, target, features) {
      const uStr = String(url || "");
      if (uStr && isExternalUrl(uStr) && localStorage.getItem(SKIP_EXT_KEY) !== "1") {
        openExternalConfirm(uStr);
        return null;
      }
      return origWindowOpen(url, target, features);
    };
  }

  // ======================================================
  // 5. Boot & Observe #app Top-Level Screen Swaps Only (Zero Freeze!)
  // ======================================================
  injectStyles();

  function bootUx() {
    const appEl = document.getElementById("app");
    if (!appEl) return;

    // Upgrade initial boot placeholder to sleek skeleton
    const initLoading = appEl.querySelector(".loading-state");
    if (initLoading) {
      initLoading.innerHTML = buildSkeletonHtml("grid");
      initLoading.style.padding = "18px 16px";
    }

    // Observe ONLY direct childList swaps of #app (fires once per route render)
    const appObs = new MutationObserver(() => {
      maybePlayFirstVisitSkeleton();
    });
    appObs.observe(appEl, { childList: true, subtree: false });

    // Mark initially loaded screen after splash exits so it won't double-flash
    setTimeout(() => {
      const v = detectCurrentView();
      if (v) visitedViews.add(v.key);
    }, 2350);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootUx);
  } else {
    bootUx();
  }
})();
