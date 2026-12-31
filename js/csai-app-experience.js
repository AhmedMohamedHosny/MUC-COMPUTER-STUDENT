// MUC CSAI Native App Experience: 2s Pro Launch Splash + Native App Login Styles (v8.6 - Zero-Freeze)
(function () {
  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    const ls = (localStorage.getItem("muc_lang") || "").toLowerCase();
    return ls.startsWith("en");
  }

  function injectStyles() {
    if (document.getElementById("muc-app-exp-style")) return;
    const st = document.createElement("style");
    st.id = "muc-app-exp-style";
    st.textContent = `
      /* ===== 1) Pro 2-Second App Launch Splash Screen ===== */
      #muc-splash-screen {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background:
          radial-gradient(circle at 50% 35%, rgba(185, 28, 56, 0.42), transparent 62%),
          linear-gradient(160deg, #8b1224 0%, #6d0d1c 52%, #4a0712 100%);
        color: #fff;
        overflow: hidden;
        transition: opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1), transform 0.48s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #muc-splash-screen.muc-splash-exit {
        opacity: 0;
        transform: scale(1.045);
        pointer-events: none;
      }
      .muc-wave-pattern {
        position: absolute;
        inset: 0;
        opacity: 0.14;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cpath d='M0 120 A120 120 0 0 1 120 0 M0 80 A80 80 0 0 1 80 0 M0 40 A40 40 0 0 1 40 0 M40 120 A80 80 0 0 1 120 40 M80 120 A40 40 0 0 1 120 80' fill='none' stroke='%23ffffff' stroke-width='1.4'/%3E%3C/svg%3E");
        background-size: 130px 130px;
        pointer-events: none;
      }
      .muc-splash-center {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 24px;
      }
      .muc-splash-badge-wrap {
        position: relative;
        width: 96px;
        height: 96px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 22px;
        animation: mucSplashPop 0.72s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-ring {
        position: absolute;
        inset: -10px;
        border-radius: 32px;
        border: 1.5px solid rgba(255, 255, 255, 0.28);
        animation: mucRingPulse 1.5s ease-out infinite;
      }
      .muc-splash-badge {
        width: 90px;
        height: 90px;
        border-radius: 26px;
        background: rgba(255, 255, 255, 0.14);
        border: 1.5px solid rgba(255, 255, 255, 0.32);
        backdrop-filter: blur(14px);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255,255,255,0.35);
      }
      .muc-splash-badge img {
        width: 58px;
        height: 58px;
        border-radius: 14px;
        object-fit: cover;
        box-shadow: 0 4px 12px rgba(0,0,0,0.22);
      }
      .muc-splash-title {
        font-size: 23px;
        font-weight: 800;
        letter-spacing: 0.2px;
        margin: 0 0 6px;
        animation: mucFadeUp 0.6s 0.18s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-sub {
        font-size: 14px;
        color: rgba(255, 232, 236, 0.88);
        font-weight: 600;
        margin: 0 0 26px;
        animation: mucFadeUp 0.6s 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-loader {
        width: 156px;
        height: 3.5px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.18);
        overflow: hidden;
        animation: mucFadeUp 0.5s 0.4s both;
      }
      .muc-splash-bar {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #f3d285, #ffffff, #f3d285);
        animation: mucBarFill 1.55s 0.2s cubic-bezier(0.4, 0, 0.2, 1) forwards;
      }
      .muc-splash-foot {
        position: absolute;
        bottom: 26px;
        z-index: 2;
        font-size: 12px;
        letter-spacing: 0.5px;
        color: rgba(255, 255, 255, 0.65);
        font-weight: 600;
        animation: mucFadeUp 0.6s 0.45s both;
      }
      @keyframes mucSplashPop {
        0% { opacity: 0; transform: scale(0.65) translateY(16px); }
        100% { opacity: 1; transform: scale(1) translateY(0); }
      }
      @keyframes mucRingPulse {
        0% { transform: scale(0.96); opacity: 0.65; }
        100% { transform: scale(1.18); opacity: 0; }
      }
      @keyframes mucFadeUp {
        0% { opacity: 0; transform: translateY(12px); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes mucBarFill {
        0% { width: 0%; }
        65% { width: 78%; }
        100% { width: 100%; }
      }

      /* ===== 2) Native App Login Screen ===== */
      .mnl-page {
        position: relative;
        min-height: 100dvh;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background:
          radial-gradient(circle at 20% 20%, rgba(185, 28, 56, 0.36), transparent 55%),
          linear-gradient(155deg, #8b1224 0%, #6d0d1c 55%, #4a0712 100%);
        overflow-x: hidden;
      }
      .mnl-shell {
        position: relative;
        z-index: 2;
        width: 100%;
        min-height: 100dvh;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      @media (min-width: 640px) {
        .mnl-page { padding: 28px 18px; }
        .mnl-shell {
          max-width: 448px;
          min-height: auto;
          border-radius: 30px;
          overflow: hidden;
          background: linear-gradient(175deg, #981829 0%, #7c1020 55%, #650b19 100%);
          box-shadow: 0 32px 90px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.14);
        }
      }
      .mnl-hero {
        position: relative;
        padding: 20px 24px 32px;
        text-align: center;
        color: #fff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        flex: 1 0 auto;
        overflow: hidden;
      }
      .mnl-top-controls {
        position: absolute;
        top: 16px;
        left: 16px;
        right: 16px;
        z-index: 4;
        display: flex;
        align-items: center;
        justify-content: space-between;
        direction: ltr;
      }
      .mnl-pill-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        background: rgba(255, 255, 255, 0.14);
        border: 1px solid rgba(255, 255, 255, 0.34);
        color: #fff;
        padding: 6px 13px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        backdrop-filter: blur(8px);
        font-family: inherit;
        transition: background .18s, transform .15s;
      }
      .mnl-pill-btn:hover { background: rgba(255, 255, 255, 0.25); transform: translateY(-1px); }
      .mnl-pill-icon {
        width: 36px;
        height: 36px;
        padding: 0;
      }
      .mnl-logo-glass {
        width: 78px;
        height: 78px;
        margin: 34px 0 14px;
        border-radius: 22px;
        background: rgba(255, 255, 255, 0.14);
        border: 1.5px solid rgba(255, 255, 255, 0.28);
        backdrop-filter: blur(10px);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.24);
      }
      .mnl-logo-inner {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        background: #961425;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        box-shadow: 0 4px 12px rgba(0,0,0,0.25);
      }
      .mnl-logo-inner img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .mnl-uni-en {
        font-size: 18px;
        font-weight: 800;
        color: #fff;
        margin: 0 0 4px;
        letter-spacing: 0.2px;
      }
      .mnl-uni-sub {
        font-size: 13px;
        color: rgba(255, 226, 232, 0.88);
        font-weight: 600;
        margin: 0 0 20px;
      }
      .mnl-portal-title {
        font-size: 32px;
        font-weight: 900;
        margin: 0 0 8px;
        color: #fff;
        line-height: 1.2;
      }
      .mnl-portal-sub {
        font-size: 14px;
        color: rgba(255, 232, 237, 0.9);
        margin: 0;
        font-weight: 500;
      }
      .mnl-sheet {
        position: relative;
        z-index: 3;
        background: var(--surface, #ffffff);
        color: var(--text, #0f172a);
        border-radius: 30px 30px 0 0;
        padding: 26px 24px 20px;
        box-shadow: 0 -10px 34px rgba(0, 0, 0, 0.16);
      }
      .mnl-sheet-h {
        font-size: 22px;
        font-weight: 900;
        margin: 0 0 4px;
        color: var(--text, #0f172a);
      }
      .mnl-sheet-p {
        font-size: 13.5px;
        color: var(--text-sub, #64748b);
        margin: 0 0 18px;
      }
      .mnl-field { margin-bottom: 14px; }
      .mnl-label {
        display: block;
        font-size: 13px;
        font-weight: 700;
        color: var(--text, #334155);
        margin-bottom: 6px;
      }
      .mnl-input-box {
        display: flex;
        align-items: center;
        gap: 10px;
        background: var(--bg, #f1f5f9);
        border: 1.5px solid var(--border, #e2e8f0);
        border-radius: 15px;
        padding: 0 14px;
        height: 52px;
        transition: border-color .18s, box-shadow .18s, background .18s;
      }
      .mnl-input-box:focus-within {
        border-color: #981829;
        box-shadow: 0 0 0 3.5px rgba(152, 24, 41, 0.14);
        background: var(--surface, #fff);
      }
      .mnl-input-box input {
        flex: 1;
        min-width: 0;
        border: none !important;
        outline: none !important;
        background: transparent !important;
        color: var(--text, #0f172a);
        font-size: 15.5px;
        font-weight: 700;
        font-family: inherit;
        letter-spacing: 0.4px;
      }
      .mnl-icon {
        color: #94a3b8;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .mnl-check {
        color: #10b981;
        font-weight: 900;
        font-size: 17px;
        opacity: 0;
        transform: scale(0.6);
        transition: opacity .2s, transform .2s;
      }
      .mnl-check.show { opacity: 1; transform: scale(1); }
      .mnl-eye-btn {
        background: transparent;
        border: none;
        color: #64748b;
        cursor: pointer;
        padding: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .mnl-row-opts {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin: 8px 0 18px;
        font-size: 13px;
      }
      .mnl-remember {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        font-weight: 600;
        color: var(--text, #334155);
      }
      .mnl-remember input {
        width: 18px;
        height: 18px;
        accent-color: #981829;
        cursor: pointer;
      }
      .mnl-forgot {
        background: transparent;
        border: none;
        color: #0284c7;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        padding: 2px 4px;
        font-family: inherit;
      }
      .mnl-forgot:hover { text-decoration: underline; }
      .mnl-submit {
        width: 100%;
        height: 52px;
        border: none;
        border-radius: 16px;
        background: linear-gradient(135deg, #a3182b 0%, #830f20 100%);
        color: #fff;
        font-size: 16px;
        font-weight: 800;
        font-family: inherit;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        box-shadow: 0 12px 26px rgba(139, 18, 36, 0.34);
        transition: transform .15s, box-shadow .15s, opacity .15s;
      }
      .mnl-submit:hover { transform: translateY(-1px); box-shadow: 0 16px 32px rgba(139, 18, 36, 0.42); }
      .mnl-submit:active { transform: translateY(0); }
      .mnl-submit:disabled { opacity: 0.72; cursor: wait; }
      .mnl-sheet-foot {
        margin-top: 16px;
        text-align: center;
        font-size: 11.5px;
        color: var(--text-sub, #94a3b8);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .mnl-sheet-legal {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .mnl-sheet-legal button {
        background: transparent;
        border: none;
        color: var(--text-sub, #64748b);
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
        padding: 1px 4px;
      }
      .mnl-sheet-legal button:hover { color: #981829; }
    `;
    document.head.appendChild(st);
  }

  function launchSplash() {
    if (document.getElementById("muc-splash-screen")) return;
    const en = isEn();
    const sp = document.createElement("div");
    sp.id = "muc-splash-screen";
    sp.dir = en ? "ltr" : "rtl";
    sp.innerHTML = `
      <div class="muc-wave-pattern"></div>
      <div class="muc-splash-center">
        <div class="muc-splash-badge-wrap">
          <div class="muc-splash-ring"></div>
          <div class="muc-splash-badge">
            <img src="./assets/images/logo.png" alt="MUC" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
            <div style="display:none;width:54px;height:54px;border-radius:14px;background:#961425;align-items:center;justify-content:center;font-weight:900;font-size:24px;color:#fff;">M</div>
          </div>
        </div>
        <h1 class="muc-splash-title">May University in Cairo</h1>
        <p class="muc-splash-sub">${en ? "Faculty of Computers &amp; Artificial Intelligence" : "كلية الحاسبات والذكاء الاصطناعي"}</p>
        <div class="muc-splash-loader"><div class="muc-splash-bar"></div></div>
      </div>
      <div class="muc-splash-foot">${en ? "Smart Student Portal · MUC" : "بوابة الطالب الذكية · جامعة مايو"}</div>
    `;
    document.body.appendChild(sp);
    setTimeout(() => {
      sp.classList.add("muc-splash-exit");
      setTimeout(() => { if (sp.parentNode) sp.remove(); }, 520);
    }, 1750);
  }

  window.mucOpenForgotModal = function () {
    const prev = document.getElementById("muc-forgot-modal");
    if (prev) prev.remove();
    const en = isEn();
    const ov = document.createElement("div");
    ov.id = "muc-forgot-modal";
    ov.style.cssText = "position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,0.72);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);";
    ov.innerHTML = `
      <div style="background:var(--surface, #fff);color:var(--text, #0f172a);border-radius:18px;max-width:420px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.34);direction:${en ? "ltr" : "rtl"};text-align:${en ? "left" : "right"};">
        <h3 style="margin:0 0 10px;font-size:17px;font-weight:800;">${en ? "Reset Password" : "استعادة كلمة السر"}</h3>
        <p style="margin:0 0 16px;font-size:13.5px;line-height:1.8;color:var(--text-sub, #475569);">
          ${en
            ? "To reset your student password or unbind your device, please contact the Faculty of Computers &amp; AI Student Affairs / IT Admin with your University ID card."
            : "لإعادة تعيين كلمة السر أو فك ربط الجهاز، يرجى التواصل مع شؤون الطلاب أو مشرف منظومة كلية الحاسبات والذكاء الاصطناعي مع إحضار الكارنيه الجامعي."}
        </p>
        <div style="display:flex;justify-content:flex-end;">
          <button id="mfm-ok" type="button" style="background:#8b1a2b;color:#fff;border:none;padding:9px 20px;border-radius:10px;font-weight:700;cursor:pointer;font-family:inherit;">${en ? "Got it" : "حسناً"}</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector("#mfm-ok").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  };

  injectStyles();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", launchSplash);
  } else {
    launchSplash();
  }
})();
