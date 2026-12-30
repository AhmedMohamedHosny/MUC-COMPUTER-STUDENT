// MUC CSAI Native App Feel (Tactile Press + Ripple + Haptics + Page Transitions + Top Loader + Global Error Monitor) v9.0
(function () {
  if (window.__MUC_NATIVE_POLISH_V90__) return;
  window.__MUC_NATIVE_POLISH_V90__ = true;

  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    return (localStorage.getItem("muc_lang") || "").toLowerCase().startsWith("en");
  }

  // ======================================================
  // 1. Tactile App Physics, Ripple, Transitions & Progress Bar CSS
  // ======================================================
  function injectPolishStyles() {
    if (document.getElementById("muc-native-polish-css")) return;
    const st = document.createElement("style");
    st.id = "muc-native-polish-css";
    st.textContent = `
      /* Clean native tap feel everywhere */
      button, a, .course-card, .quick-card, .list-row, .stat-card, .nav-btn, .bottom-nav button {
        -webkit-tap-highlight-color: transparent;
      }

      /* Tactile springy press physics */
      .btn, .icon-btn, .mnl-submit, .mnl-pill-btn, .nav-btn, .bottom-nav button,
      .course-card, .quick-card, .chip, .tab-btn, .muc-legal-btn, .sec-toggle {
        position: relative;
        overflow: hidden;
        transition:
          transform 0.14s cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 0.18s ease,
          background-color 0.16s ease,
          border-color 0.16s ease,
          opacity 0.14s ease !important;
        cursor: pointer;
      }
      .btn:active, .icon-btn:active, .mnl-submit:active, .mnl-pill-btn:active,
      .nav-btn:active, .bottom-nav button:active, .chip:active, .tab-btn:active {
        transform: scale(0.955) !important;
      }
      .course-card:active, .quick-card:active {
        transform: scale(0.978) !important;
      }

      /* Desktop subtle elevation on hover */
      @media (hover: hover) {
        .course-card:hover, .quick-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 26px rgba(15, 23, 42, 0.09);
        }
      }

      /* Soft Native Ripple Wave */
      .muc-ripple-dot {
        position: absolute;
        border-radius: 50%;
        pointer-events: none;
        transform: scale(0);
        opacity: 0.34;
        background: currentColor;
        animation: mucRippleAnim 0.46s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      @keyframes mucRippleAnim {
        to {
          transform: scale(2.8);
          opacity: 0;
        }
      }

      /* Smooth Native Screen Transition */
      .screen {
        animation: mucScreenEnter 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      @keyframes mucScreenEnter {
        from { opacity: 0.35; transform: translateY(7px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes mucViewerFade {
        from { opacity: 0; transform: scale(0.985); }
        to { opacity: 1; transform: scale(1); }
      }

      /* Top Slim Progress Bar (Network Activity Indicator) */
      #muc-top-progress {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        z-index: 999995;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.22s ease;
      }
      #muc-top-progress.active {
        opacity: 1;
      }
      #muc-top-progress-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #f59e0b, #fbbf24, #ffffff, #f59e0b);
        box-shadow: 0 0 10px rgba(245, 158, 11, 0.75);
        transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }

      /* Global Alert / Error Toast Stack (Never Silent!) */
      #muc-alert-stack {
        position: fixed;
        bottom: calc(74px + env(safe-area-inset-bottom, 0px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 999992;
        width: min(94vw, 440px);
        display: flex;
        flex-direction: column;
        gap: 8px;
        pointer-events: none;
      }
      @media (min-width: 900px) {
        #muc-alert-stack {
          bottom: 24px;
          left: auto;
          right: 24px;
          transform: none;
        }
      }
      .muc-alert-card {
        pointer-events: auto;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 14px;
        font-size: 13px;
        font-weight: 700;
        line-height: 1.55;
        box-shadow: 0 14px 34px rgba(15, 23, 42, 0.28);
        border: 1px solid rgba(255, 255, 255, 0.14);
        backdrop-filter: blur(10px);
        animation: mucAlertIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-alert-card.err {
        background: rgba(153, 27, 27, 0.96);
        color: #fff;
      }
      .muc-alert-card.warn {
        background: rgba(146, 64, 14, 0.96);
        color: #fffbeb;
      }
      .muc-alert-card.ok {
        background: rgba(22, 101, 52, 0.96);
        color: #f0fdf4;
      }
      .muc-alert-card.info {
        background: rgba(15, 23, 42, 0.95);
        color: #f8fafc;
      }
      .muc-alert-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 6px;
        flex-wrap: wrap;
      }
      .muc-alert-btn {
        background: rgba(255, 255, 255, 0.18);
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.28);
        border-radius: 8px;
        padding: 4px 10px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        font-family: inherit;
      }
      .muc-alert-x {
        background: transparent;
        border: none;
        color: inherit;
        opacity: 0.8;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        padding: 2px 4px;
        line-height: 1;
      }
      @keyframes mucAlertIn {
        from { opacity: 0; transform: translateY(14px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
    `;
    document.head.appendChild(st);
  }

  // ======================================================
  // 2. Ripple + Subtle Haptic Feedback on Interactions
  // ======================================================
  function triggerHaptic(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms || 9); } catch {}
    }
  }

  document.addEventListener("pointerdown", (e) => {
    const target = e.target.closest(
      "button, .btn, .course-card, .quick-card, .nav-btn, .bottom-nav button, .mnl-submit, .mnl-pill-btn, .icon-btn"
    );
    if (!target || target.disabled) return;
    if (target.closest("#muc-file-viewer-modal")) return;

    // Gentle haptic on mobile touch
    if (e.pointerType === "touch") {
      const strong = target.matches(".mnl-submit, .btn-primary, .bottom-nav button");
      triggerHaptic(strong ? 12 : 7);
    }

    const rect = target.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) return;
    const size = Math.max(rect.width, rect.height) * 0.65;
    const dot = document.createElement("span");
    dot.className = "muc-ripple-dot";
    dot.style.width = size + "px";
    dot.style.height = size + "px";
    dot.style.left = (e.clientX - rect.left - size / 2) + "px";
    dot.style.top = (e.clientY - rect.top - size / 2) + "px";
    target.appendChild(dot);
    setTimeout(() => { if (dot.parentNode) dot.remove(); }, 480);
  }, { passive: true });

  // ======================================================
  // 3. Top Loading Progress Bar Controller
  // ======================================================
  let inflight = 0;
  let barTimer = null;
  let barPct = 0;

  function ensureBar() {
    let bar = document.getElementById("muc-top-progress");
    if (!bar && document.body) {
      bar = document.createElement("div");
      bar.id = "muc-top-progress";
      bar.innerHTML = '<div id="muc-top-progress-fill"></div>';
      document.body.appendChild(bar);
    }
    return bar;
  }

  function startProgress() {
    inflight++;
    const bar = ensureBar();
    if (!bar) return;
    const fill = bar.firstElementChild;
    if (inflight === 1) {
      barPct = 18;
      fill.style.width = barPct + "%";
      bar.classList.add("active");
      if (barTimer) clearInterval(barTimer);
      barTimer = setInterval(() => {
        barPct = Math.min(88, barPct + (90 - barPct) * 0.14);
        fill.style.width = barPct.toFixed(1) + "%";
      }, 220);
    }
  }

  function endProgress() {
    inflight = Math.max(0, inflight - 1);
    if (inflight > 0) return;
    const bar = ensureBar();
    if (!bar) return;
    const fill = bar.firstElementChild;
    if (barTimer) { clearInterval(barTimer); barTimer = null; }
    fill.style.width = "100%";
    setTimeout(() => {
      if (inflight === 0) {
        bar.classList.remove("active");
        setTimeout(() => { if (inflight === 0) fill.style.width = "0%"; }, 240);
      }
    }, 180);
  }

  // ======================================================
  // 4. Global Visible Error & Server Status Notifier (Never Silent!)
  // ======================================================
  let lastMsgKey = "";
  let lastMsgAt = 0;

  function showAppAlert(message, kind, opts) {
    if (!document.body || !message) return;
    const key = String(kind || "info") + ":" + String(message).slice(0, 80);
    const now = Date.now();
    if (key === lastMsgKey && now - lastMsgAt < 2600) return;
    lastMsgKey = key;
    lastMsgAt = now;

    let stack = document.getElementById("muc-alert-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "muc-alert-stack";
      document.body.appendChild(stack);
    }
    while (stack.children.length >= 3) stack.firstElementChild.remove();

    const en = isEn();
    const icons = { err: "⚠️", warn: "📡", ok: "✅", info: "ℹ️" };
    const card = document.createElement("div");
    card.className = "muc-alert-card " + (kind || "info");
    card.dir = en ? "ltr" : "rtl";

    const o = opts || {};
    const detailHtml = o.detail
      ? `<div style="font-size:11px;opacity:.82;margin-top:3px;direction:ltr;word-break:break-word;">${String(o.detail).replace(/</g, "&lt;")}</div>`
      : "";
    const retryHtml = o.retry
      ? `<button type="button" class="muc-alert-btn" id="ma-retry">${en ? "↻ Reload" : "↻ إعادة المحاولة"}</button>`
      : "";

    card.innerHTML = `
      <span style="font-size:17px;line-height:1.2;flex-shrink:0;">${icons[kind] || "ℹ️"}</span>
      <div style="flex:1;min-width:0;">
        <div>${String(message).replace(/</g, "&lt;")}</div>
        ${detailHtml}
        ${retryHtml ? `<div class="muc-alert-actions">${retryHtml}</div>` : ""}
      </div>
      <button type="button" class="muc-alert-x" aria-label="Close">✕</button>
    `;

    stack.appendChild(card);
    const dismiss = () => { if (card.parentNode) card.remove(); };
    card.querySelector(".muc-alert-x").onclick = dismiss;
    const rBtn = card.querySelector("#ma-retry");
    if (rBtn) rBtn.onclick = () => { dismiss(); location.reload(); };

    if (kind === "err" && navigator.vibrate) {
      try { navigator.vibrate([25, 40, 25]); } catch {}
    }

    const ttl = o.duration || (kind === "err" ? 6500 : 4200);
    setTimeout(dismiss, ttl);
  }

  window.mucShowAlert = showAppAlert;

  // ======================================================
  // 5. Smart Fetch Interceptor (Reports Server 5xx / 4xx / Network Failures)
  // ======================================================
  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    const isPortalApi = urlStr.includes("/api/") || urlStr.includes("workers.dev") || urlStr.includes("/files/");

    if (isPortalApi) startProgress();
    try {
      const res = await origFetch(input, init);
      if (isPortalApi && !res.ok) {
        const en = isEn();
        let serverMsg = "";
        try {
          const cloned = res.clone();
          const ct = (cloned.headers.get("content-type") || "").toLowerCase();
          if (ct.includes("application/json")) {
            const j = await cloned.json();
            serverMsg = j && (j.error || j.message) ? String(j.error || j.message) : "";
          }
        } catch {}

        const isLoginCall = urlStr.includes("/api/student/login");
        if (res.status >= 500) {
          showAppAlert(
            en
              ? `University server error (${res.status}). Please try again in a few seconds.`
              : `حدث خطأ مؤقت في سيرفر الجامعة (كود ${res.status}) — يرجى المحاولة مرة أخرى بعد ثوانٍ.`,
            "err",
            { detail: serverMsg || ("HTTP " + res.status), retry: true }
          );
        } else if (res.status === 429) {
          showAppAlert(
            en
              ? "Too many requests right now. Please wait a moment and retry."
              : "تم إرسال طلبات كثيرة في وقت قصير — انتظر لحظات وحاول مجدداً.",
            "warn"
          );
        } else if (!isLoginCall && res.status >= 400) {
          showAppAlert(
            serverMsg || (en ? `Request failed (${res.status})` : `تعذر تنفيذ الطلب (كود ${res.status})`),
            res.status === 401 || res.status === 403 ? "warn" : "err"
          );
        }
      }
      return res;
    } catch (err) {
      if (isPortalApi) {
        const en = isEn();
        if (!navigator.onLine) {
          showAppAlert(
            en
              ? "No internet connection — Offline Mode is active for saved lectures."
              : "لا يوجد اتصال بالإنترنت — وضع الأوفلاين نشط لتصفح الملفات المحفوظة.",
            "warn"
          );
        } else {
          showAppAlert(
            en
              ? "Cannot reach the university server right now. Check your connection and try again."
              : "السيرفر لا يستجيب حالياً — تأكد من اتصالك بالإنترنت وحاول مرة أخرى.",
            "err",
            { retry: true }
          );
        }
      }
      throw err;
    } finally {
      if (isPortalApi) endProgress();
    }
  };

  // ======================================================
  // 6. Global Runtime Error, Unhandled Promise & Online/Offline Listeners
  // ======================================================
  window.addEventListener("error", (ev) => {
    if (!ev || !ev.message || /ResizeObserver/i.test(ev.message)) return;
    const en = isEn();
    showAppAlert(
      en ? "An unexpected app error occurred." : "حدث خطأ غير متوقع في التطبيق — يرجى إعادة التحميل.",
      "err",
      { detail: ev.message, retry: true }
    );
  });

  window.addEventListener("unhandledrejection", (ev) => {
    const reason = ev && ev.reason;
    const msg = reason && reason.message ? String(reason.message) : String(reason || "");
    if (!msg || /AbortError|Failed to fetch|NetworkError/i.test(msg)) return;
    const en = isEn();
    showAppAlert(
      en ? "Something went wrong while processing your request." : "تعذر إكمال العملية بسبب خطأ غير متوقع.",
      "err",
      { detail: msg.slice(0, 140), retry: true }
    );
  });

  window.addEventListener("offline", () => {
    const en = isEn();
    showAppAlert(
      en
        ? "You are offline — You can still open saved lectures & PDFs."
        : "انقطع الاتصال بالإنترنت — يمكنك الاستمرار في فتح المحاضرات المحفوظة أوفلاين.",
      "warn"
    );
  });

  window.addEventListener("online", () => {
    const en = isEn();
    showAppAlert(
      en ? "Back online! Your portal is connected." : "عاد الاتصال بالإنترنت بنجاح!",
      "ok",
      { duration: 3000 }
    );
  });

  injectPolishStyles();
})();
