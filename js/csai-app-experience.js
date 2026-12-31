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
      /* ===== 1) Flagship Cinematic Launch Splash Screen (v10.3) ===== */
      #muc-splash-screen {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background:
          radial-gradient(circle at 50% 34%, rgba(212, 168, 83, 0.18), transparent 46%),
          radial-gradient(circle at 50% 42%, rgba(165, 22, 42, 0.55), transparent 68%),
          linear-gradient(165deg, #680d18 0%, #531210 48%, #2e0709 100%);
        color: #fff;
        overflow: hidden;
        transition: opacity 0.46s cubic-bezier(0.22, 1, 0.36, 1), transform 0.46s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #muc-splash-screen.muc-splash-exit {
        opacity: 0;
        transform: scale(1.06);
        pointer-events: none;
      }
      .muc-wave-pattern {
        position: absolute;
        inset: 0;
        opacity: 0.11;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cpath d='M0 120 A120 120 0 0 1 120 0 M0 80 A80 80 0 0 1 80 0 M0 40 A40 40 0 0 1 40 0 M40 120 A80 80 0 0 1 120 40 M80 120 A40 40 0 0 1 120 80' fill='none' stroke='%23f3d285' stroke-width='1.2'/%3E%3C/svg%3E");
        background-size: 135px 135px;
        pointer-events: none;
      }
      .muc-splash-orb {
        position: absolute;
        border-radius: 50%;
        filter: blur(54px);
        pointer-events: none;
        opacity: 0.45;
      }
      .muc-splash-orb.o1 {
        width: 260px; height: 260px;
        top: -60px; left: -60px;
        background: radial-gradient(circle, rgba(243, 210, 133, 0.38), transparent 70%);
        animation: mucOrbFloat 6s ease-in-out infinite alternate;
      }
      .muc-splash-orb.o2 {
        width: 280px; height: 280px;
        bottom: -80px; right: -60px;
        background: radial-gradient(circle, rgba(185, 28, 56, 0.52), transparent 70%);
        animation: mucOrbFloat 7s ease-in-out infinite alternate-reverse;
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
        width: 118px;
        height: 118px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 24px;
        animation: mucSplashPop 0.72s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-halo {
        position: absolute;
        inset: -8px;
        border-radius: 34px;
        background: conic-gradient(from 0deg, transparent 0deg, rgba(243, 210, 133, 0.75) 65deg, transparent 140deg, rgba(255, 255, 255, 0.38) 230deg, transparent 360deg);
        animation: mucHaloSpin 3.2s linear infinite;
        -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        padding: 2px;
      }
      .muc-splash-ring {
        position: absolute;
        inset: -16px;
        border-radius: 38px;
        border: 1.5px solid rgba(243, 210, 133, 0.34);
        animation: mucRingPulse 1.7s ease-out infinite;
      }
      .muc-splash-badge {
        width: 108px;
        height: 108px;
        border-radius: 30px;
        background: linear-gradient(145deg, rgba(255, 255, 255, 0.14), rgba(83, 18, 16, 0.68));
        border: 1.5px solid rgba(243, 210, 133, 0.42);
        backdrop-filter: blur(18px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;
        box-shadow: 0 22px 54px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.32);
      }
      .muc-splash-badge img {
        width: 100%;
        height: auto;
        max-height: 76px;
        border-radius: 14px;
        object-fit: contain;
        filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.28));
      }
      .muc-splash-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(243, 210, 133, 0.14);
        border: 1px solid rgba(243, 210, 133, 0.34);
        color: #f7dfa0;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.7px;
        margin-bottom: 10px;
        animation: mucFadeUp 0.55s 0.12s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-title {
        font-size: 24px;
        font-weight: 900;
        letter-spacing: 0.3px;
        margin: 0 0 6px;
        background: linear-gradient(90deg, #ffffff 0%, #f9e4ad 50%, #ffffff 100%);
        background-size: 200% auto;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        animation: mucFadeUp 0.6s 0.18s cubic-bezier(0.16, 1, 0.3, 1) both, mucTextShimmer 2.4s linear infinite;
      }
      .muc-splash-sub {
        font-size: 14px;
        color: rgba(255, 236, 240, 0.9);
        font-weight: 700;
        margin: 0 0 26px;
        animation: mucFadeUp 0.6s 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-loader {
        width: 172px;
        height: 4px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.16);
        overflow: hidden;
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
        animation: mucFadeUp 0.5s 0.36s both;
      }
      .muc-splash-bar {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #d4a853, #fff6db, #d4a853);
        box-shadow: 0 0 12px rgba(243, 210, 133, 0.7);
        animation: mucBarFill 1.45s 0.16s cubic-bezier(0.4, 0, 0.2, 1) forwards;
      }
      .muc-splash-foot {
        position: absolute;
        bottom: calc(24px + env(safe-area-inset-bottom, 0px));
        z-index: 2;
        font-size: 11.5px;
        letter-spacing: 0.45px;
        color: rgba(255, 240, 220, 0.68);
        font-weight: 700;
        animation: mucFadeUp 0.6s 0.42s both;
      }
      @keyframes mucSplashPop {
        0% { opacity: 0; transform: scale(0.62) translateY(18px); }
        100% { opacity: 1; transform: scale(1) translateY(0); }
      }
      @keyframes mucHaloSpin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      @keyframes mucRingPulse {
        0% { transform: scale(0.95); opacity: 0.7; }
        100% { transform: scale(1.22); opacity: 0; }
      }
      @keyframes mucOrbFloat {
        0% { transform: translate(0, 0) scale(1); }
        100% { transform: translate(22px, 16px) scale(1.08); }
      }
      @keyframes mucTextShimmer {
        0% { background-position: 0% center; }
        100% { background-position: 200% center; }
      }
      @keyframes mucFadeUp {
        0% { opacity: 0; transform: translateY(12px); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes mucBarFill {
        0% { width: 0%; }
        65% { width: 80%; }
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
      <div class="muc-splash-orb o1"></div>
      <div class="muc-splash-orb o2"></div>
      <div class="muc-splash-center">
        <div class="muc-splash-badge-wrap">
          <div class="muc-splash-ring"></div>
          <div class="muc-splash-halo"></div>
          <div class="muc-splash-badge">
            <img src="./assets/images/logo.png" alt="MUC" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
            <div style="display:none;width:58px;height:58px;border-radius:16px;background:#8b1a2b;align-items:center;justify-content:center;font-weight:900;font-size:26px;color:#fff;">M</div>
          </div>
        </div>
        <div class="muc-splash-pill">CSAI · MUC 2026</div>
        <h1 class="muc-splash-title">May University in Cairo</h1>
        <p class="muc-splash-sub">${en ? "Faculty of Computers &amp; Artificial Intelligence" : "كلية الحاسبات والذكاء الاصطناعي"}</p>
        <div class="muc-splash-loader"><div class="muc-splash-bar"></div></div>
      </div>
      <div class="muc-splash-foot">${en ? "Smart Student Portal · Offline Ready" : "بوابة الطالب الذكية · تعمل أوفلاين"}</div>
    `;
    document.body.appendChild(sp);
    setTimeout(() => {
      sp.classList.add("muc-splash-exit");
      setTimeout(() => { if (sp.parentNode) sp.remove(); }, 480);
    }, 1550);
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
