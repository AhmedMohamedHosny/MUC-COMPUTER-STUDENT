// MUC CSAI Native App Experience: 2s Pro Launch Splash + Native App Login UI (v8.5)
(function () {
  const REMEMBER_KEY = "muc_csai_remember_id_v1";

  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    const btns = document.querySelectorAll("header button, .topbar button, nav button");
    for (const b of btns) {
      const t = (b.textContent || "").trim();
      if (t === "عربي" || t === "AR") return true;
      if (t === "EN") return false;
    }
    const ls = (localStorage.getItem("muc_lang") || localStorage.getItem("lang") || localStorage.getItem("csai_lang") || "").toLowerCase();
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
        border: 1.5px solid rgba(255, 255, 255, 0.25);
        animation: mucRingPulse 1.6s ease-out infinite;
      }
      .muc-splash-badge {
        width: 90px;
        height: 90px;
        border-radius: 26px;
        background: rgba(255, 255, 255, 0.14);
        border: 1.5px solid rgba(255, 255, 255, 0.3);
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
        animation: mucFadeUp 0.6s 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-sub {
        font-size: 14px;
        color: rgba(255, 232, 236, 0.88);
        font-weight: 600;
        margin: 0 0 26px;
        animation: mucFadeUp 0.6s 0.34s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-loader {
        width: 150px;
        height: 3.5px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.18);
        overflow: hidden;
        animation: mucFadeUp 0.5s 0.45s both;
      }
      .muc-splash-bar {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #f3d285, #ffffff, #f3d285);
        animation: mucBarFill 1.55s 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards;
      }
      .muc-splash-foot {
        position: absolute;
        bottom: 26px;
        z-index: 2;
        font-size: 12px;
        letter-spacing: 0.5px;
        color: rgba(255, 255, 255, 0.62);
        font-weight: 600;
        animation: mucFadeUp 0.6s 0.5s both;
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

      /* ===== 2) Native App Login Screen (Mobile Full-Bleed & Desktop Showcase) ===== */
      #muc-native-login {
        position: fixed;
        inset: 0;
        z-index: 9500;
        display: flex;
        align-items: center;
        justify-content: center;
        background:
          radial-gradient(circle at 20% 20%, rgba(185, 28, 56, 0.35), transparent 55%),
          linear-gradient(155deg, #8b1224 0%, #6d0d1c 55%, #4a0712 100%);
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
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
        #muc-native-login {
          padding: 28px 18px;
        }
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
        padding: 22px 24px 34px;
        text-align: center;
        color: #fff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        flex: 1 0 auto;
        overflow: hidden;
      }
      .mnl-lang-btn {
        position: absolute;
        top: 18px;
        left: 18px;
        z-index: 4;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: rgba(255, 255, 255, 0.13);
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
      .mnl-lang-btn:hover { background: rgba(255, 255, 255, 0.24); transform: translateY(-1px); }
      .mnl-logo-glass {
        width: 76px;
        height: 76px;
        margin: 20px 0 16px;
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
        width: 50px;
        height: 50px;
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
        font-size: 13.5px;
        color: rgba(255, 226, 232, 0.85);
        font-weight: 600;
        margin: 0 0 22px;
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
        color: rgba(255, 232, 237, 0.88);
        margin: 0;
        font-weight: 500;
      }
      .mnl-sheet {
        position: relative;
        z-index: 3;
        background: var(--surface, #ffffff);
        color: var(--text, #0f172a);
        border-radius: 30px 30px 0 0;
        padding: 28px 24px 22px;
        box-shadow: 0 -10px 34px rgba(0, 0, 0, 0.16);
        animation: mnlSheetUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      @keyframes mnlSheetUp {
        0% { transform: translateY(28px); opacity: 0.6; }
        100% { transform: translateY(0); opacity: 1; }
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
        margin: 0 0 20px;
      }
      .mnl-field {
        margin-bottom: 15px;
      }
      .mnl-label {
        display: block;
        font-size: 13px;
        font-weight: 700;
        color: var(--text, #334155);
        margin-bottom: 7px;
      }
      .mnl-input-box {
        display: flex;
        align-items: center;
        gap: 10px;
        background: var(--surface-2, #f1f5f9);
        border: 1.5px solid var(--border, #e2e8f0);
        border-radius: 15px;
        padding: 0 14px;
        height: 52px;
        transition: border-color .18s, box-shadow .18s, background .18s;
      }
      .mnl-input-box:focus-within {
        border-color: #981829;
        box-shadow: 0 0 0 3.5px rgba(152, 24, 41, 0.13);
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
      .mnl-check.show {
        opacity: 1;
        transform: scale(1);
      }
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
        margin: 8px 0 20px;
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
      .mnl-err {
        display: none;
        background: #fef2f2;
        color: #b91c1c;
        border: 1px solid #fecaca;
        border-radius: 12px;
        padding: 10px 12px;
        font-size: 12.5px;
        font-weight: 700;
        margin-bottom: 14px;
      }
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
      .mnl-submit:hover {
        transform: translateY(-1px);
        box-shadow: 0 16px 32px rgba(139, 18, 36, 0.42);
      }
      .mnl-submit:active { transform: translateY(0); }
      .mnl-submit:disabled { opacity: 0.72; cursor: wait; }
      .mnl-sheet-foot {
        margin-top: 18px;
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

  // ===== Launch 2-Second Splash Screen =====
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
            <img src="./logo.png" alt="MUC" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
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
      setTimeout(() => sp.remove(), 520);
    }, 1750);
  }

  // ===== Detect Original Login Form & Logged-In State =====
  function isVisible(el) {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;
    const r = el.getBoundingClientRect();
    return r.width > 10 && r.height > 10;
  }

  function isUserLoggedIn() {
    const topbar = document.querySelector(".topbar, #topbar, header.topbar");
    if (topbar && isVisible(topbar)) return true;
    const home = document.querySelector("#screen-home, .screen.active, .course-grid");
    if (home && isVisible(home)) return true;
    return false;
  }

  function findOriginalLoginParts() {
    const inputs = Array.from(document.querySelectorAll("input")).filter((inp) => {
      if (inp.closest("#muc-native-login")) return false;
      const t = (inp.type || "text").toLowerCase();
      if (!["text", "number", "tel", "search", "email"].includes(t)) return false;
      if (!isVisible(inp)) return false;
      const hint = (inp.id + " " + inp.name + " " + inp.placeholder + " " + inp.className).toLowerCase();
      return /student|id|code|رقم|جامع|كارن|login|auth/.test(hint) || !!inp.closest("#login-screen, #auth-screen, .login-screen, .auth-screen, .login-card, form");
    });
    const idInput = inputs[0] || null;
    if (!idInput) return null;

    const scope = idInput.closest("form, #login-screen, #auth-screen, .login-screen, .auth-screen, .login-card, section, div") || document.body;
    const passInput = scope.querySelector('input[type="password"]:not(#mnl-pass)');
    const submitBtn =
      scope.querySelector('button[type="submit"]') ||
      Array.from(scope.querySelectorAll("button")).find((b) => !b.closest("#muc-native-login") && /دخول|تسجيل|login|sign\s*in|enter/i.test(b.textContent || "")) ||
      null;
    const form = idInput.closest("form");
    return { idInput, passInput, submitBtn, form, scope };
  }

  function toggleSiteLanguage() {
    const langBtns = Array.from(document.querySelectorAll("button")).filter((b) => {
      if (b.closest("#muc-native-login")) return false;
      const t = (b.textContent || "").trim();
      return /^(EN|AR|عربي)$/i.test(t) || /lang/i.test(b.id + " " + b.className);
    });
    if (langBtns.length > 0) {
      langBtns[0].click();
    } else {
      const nextEn = !isEn();
      document.documentElement.lang = nextEn ? "en" : "ar";
      document.documentElement.dir = nextEn ? "ltr" : "rtl";
      try {
        localStorage.setItem("muc_lang", nextEn ? "en" : "ar");
        localStorage.setItem("lang", nextEn ? "en" : "ar");
      } catch (_) {}
    }
    setTimeout(() => {
      renderLoginText();
      if (typeof window.mucRefreshFooterLang === "function") window.mucRefreshFooterLang();
    }, 60);
  }

  function openForgotModal() {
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
  }

  let loginEl = null;

  function renderLoginText() {
    if (!loginEl) return;
    const en = isEn();
    loginEl.dir = en ? "ltr" : "rtl";
    const set = (sel, html) => {
      const el = loginEl.querySelector(sel);
      if (el) el.innerHTML = html;
    };
    set("#mnl-lang-txt", en ? "عربي" : "EN");
    set("#mnl-uni-sub", en ? "May University in Cairo · Faculty of Computers &amp; AI" : "جامعة مايو بالقاهرة · كلية الحاسبات والذكاء الاصطناعي");
    set("#mnl-portal-title", en ? "Student Portal" : "بوابة الطالب");
    set("#mnl-portal-sub", en ? "Your courses, attendance, and grades, all in one place." : "مقرراتك، حضورك، درجاتك، في مكان واحد.");
    set("#mnl-sheet-h", en ? "Sign In" : "تسجيل الدخول");
    set("#mnl-sheet-p", en ? "Use your Student ID printed on your university card." : "استخدم رقم الطالب اللي على الكارنيه.");
    set("#mnl-lbl-id", en ? "Student ID" : "رقم الطالب");
    set("#mnl-lbl-pass", en ? "Password" : "كلمة السر");
    set("#mnl-rem-txt", en ? "Remember me on this device" : "تذكرني على الجهاز");
    set("#mnl-forgot", en ? "Forgot password?" : "نسيت كلمة السر؟");
    set("#mnl-submit-txt", en ? "Sign In" : "تسجيل الدخول");
    set("#mnl-foot-uni", en ? "Faculty of Computers &amp; AI · May University in Cairo" : "كلية الحاسبات والذكاء الاصطناعي · جامعة مايو بالقاهرة");
    set("#mnl-terms-btn", en ? "Terms &amp; Conditions" : "الشروط والأحكام");
    set("#mnl-priv-btn", en ? "Privacy Policy" : "سياسة الخصوصية");

    const idInp = loginEl.querySelector("#mnl-id");
    if (idInp) idInp.placeholder = en ? "e.g. 25120911" : "مثال: 25120911";
    const passInp = loginEl.querySelector("#mnl-pass");
    if (passInp) passInp.placeholder = "••••••••";
  }

  function ensureNativeLogin(parts) {
    if (loginEl && document.body.contains(loginEl)) {
      renderLoginText();
      return;
    }
    const savedId = localStorage.getItem(REMEMBER_KEY) || (parts && parts.idInput ? parts.idInput.value : "") || "";
    loginEl = document.createElement("div");
    loginEl.id = "muc-native-login";
    loginEl.innerHTML = `
      <div class="muc-wave-pattern"></div>
      <div class="mnl-shell">
        <div class="mnl-hero">
          <div class="muc-wave-pattern"></div>
          <button id="mnl-lang-btn" type="button" class="mnl-lang-btn">
            <span id="mnl-lang-txt">EN</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
          </button>

          <div class="mnl-logo-glass">
            <div class="mnl-logo-inner">
              <img src="./logo.png" alt="MUC" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
              <div style="display:none;width:100%;height:100%;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:22px;">M</div>
            </div>
          </div>

          <div class="mnl-uni-en">May University in Cairo</div>
          <div id="mnl-uni-sub" class="mnl-uni-sub"></div>
          <h1 id="mnl-portal-title" class="mnl-portal-title"></h1>
          <p id="mnl-portal-sub" class="mnl-portal-sub"></p>
        </div>

        <form id="mnl-form" class="mnl-sheet" novalidate>
          <h2 id="mnl-sheet-h" class="mnl-sheet-h"></h2>
          <p id="mnl-sheet-p" class="mnl-sheet-p"></p>

          <div id="mnl-err" class="mnl-err"></div>

          <div class="mnl-field">
            <label id="mnl-lbl-id" for="mnl-id" class="mnl-label"></label>
            <div class="mnl-input-box">
              <span class="mnl-icon">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </span>
              <input id="mnl-id" type="text" inputmode="numeric" autocomplete="username" value="${savedId.replace(/"/g, "&quot;")}" />
              <span id="mnl-id-ok" class="mnl-check ${savedId.trim().length >= 5 ? "show" : ""}">✓</span>
            </div>
          </div>

          <div class="mnl-field">
            <label id="mnl-lbl-pass" for="mnl-pass" class="mnl-label"></label>
            <div class="mnl-input-box">
              <span class="mnl-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </span>
              <input id="mnl-pass" type="password" autocomplete="current-password" />
              <button id="mnl-eye" type="button" class="mnl-eye-btn" aria-label="Toggle password">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          <div class="mnl-row-opts">
            <label class="mnl-remember">
              <input id="mnl-rem" type="checkbox" checked />
              <span id="mnl-rem-txt"></span>
            </label>
            <button id="mnl-forgot" type="button" class="mnl-forgot"></button>
          </div>

          <button id="mnl-submit" type="submit" class="mnl-submit">
            <span id="mnl-submit-txt"></span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>

          <div class="mnl-sheet-foot">
            <div id="mnl-foot-uni"></div>
            <div class="mnl-sheet-legal">
              <button id="mnl-terms-btn" type="button"></button>
              <span>•</span>
              <button id="mnl-priv-btn" type="button"></button>
            </div>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(loginEl);
    renderLoginText();

    const idInp = loginEl.querySelector("#mnl-id");
    const idOk = loginEl.querySelector("#mnl-id-ok");
    const passInp = loginEl.querySelector("#mnl-pass");
    const eyeBtn = loginEl.querySelector("#mnl-eye");
    const remChk = loginEl.querySelector("#mnl-rem");
    const errBox = loginEl.querySelector("#mnl-err");
    const submitBtn = loginEl.querySelector("#mnl-submit");

    loginEl.querySelector("#mnl-lang-btn").onclick = toggleSiteLanguage;
    loginEl.querySelector("#mnl-forgot").onclick = openForgotModal;
    loginEl.querySelector("#mnl-terms-btn").onclick = () => window.mucOpenLegalModal && window.mucOpenLegalModal("terms");
    loginEl.querySelector("#mnl-priv-btn").onclick = () => window.mucOpenLegalModal && window.mucOpenLegalModal("privacy");

    idInp.addEventListener("input", () => {
      errBox.style.display = "none";
      if (idInp.value.trim().length >= 5) idOk.classList.add("show");
      else idOk.classList.remove("show");
    });

    eyeBtn.onclick = () => {
      passInp.type = passInp.type === "password" ? "text" : "password";
    };

    loginEl.querySelector("#mnl-form").onsubmit = (e) => {
      e.preventDefault();
      errBox.style.display = "none";
      const en = isEn();
      const sid = idInp.value.trim();
      const pwd = passInp.value;

      if (!sid) {
        errBox.textContent = en ? "Please enter your Student ID." : "يرجى إدخال رقم الطالب الجامعي.";
        errBox.style.display = "block";
        idInp.focus();
        return;
      }

      if (remChk.checked) {
        try { localStorage.setItem(REMEMBER_KEY, sid); } catch (_) {}
      } else {
        try { localStorage.removeItem(REMEMBER_KEY); } catch (_) {}
      }

      const liveParts = findOriginalLoginParts();
      if (!liveParts) return;

      liveParts.idInput.value = sid;
      liveParts.idInput.dispatchEvent(new Event("input", { bubbles: true }));
      liveParts.idInput.dispatchEvent(new Event("change", { bubbles: true }));

      if (liveParts.passInput) {
        liveParts.passInput.value = pwd;
        liveParts.passInput.dispatchEvent(new Event("input", { bubbles: true }));
        liveParts.passInput.dispatchEvent(new Event("change", { bubbles: true }));
      }

      submitBtn.disabled = true;
      const submitTxt = loginEl.querySelector("#mnl-submit-txt");
      if (submitTxt) submitTxt.textContent = en ? "Signing in..." : "جاري الدخول...";

      if (liveParts.submitBtn) liveParts.submitBtn.click();
      else if (liveParts.form) liveParts.form.requestSubmit ? liveParts.form.requestSubmit() : liveParts.form.submit();

      let checks = 0;
      const poll = setInterval(() => {
        checks++;
        if (isUserLoggedIn()) {
          clearInterval(poll);
          hideNativeLogin();
          return;
        }
        const errCand = liveParts.scope.querySelector(".error, .err, .alert-danger, #login-error, #auth-error, [data-error]");
        const errTxt = errCand && isVisible(errCand) ? (errCand.textContent || "").trim() : "";
        if (errTxt) {
          clearInterval(poll);
          submitBtn.disabled = false;
          renderLoginText();
          errBox.textContent = errTxt;
          errBox.style.display = "block";
          return;
        }
        if (checks >= 22) {
          clearInterval(poll);
          submitBtn.disabled = false;
          renderLoginText();
        }
      }, 220);
    };
  }

  function hideNativeLogin() {
    if (loginEl) {
      loginEl.remove();
      loginEl = null;
    }
  }

  function syncLoginVisibility() {
    if (isUserLoggedIn()) {
      hideNativeLogin();
      return;
    }
    const parts = findOriginalLoginParts();
    if (parts) {
      ensureNativeLogin(parts);
    }
  }

  injectStyles();
  const boot = () => {
    launchSplash();
    syncLoginVisibility();
    const obs = new MutationObserver(() => syncLoginVisibility());
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] });
    const htmlObs = new MutationObserver(() => renderLoginText());
    htmlObs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
    setInterval(syncLoginVisibility, 700);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
