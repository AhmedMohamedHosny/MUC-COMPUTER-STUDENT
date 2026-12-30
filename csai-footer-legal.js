// MUC CSAI Bilingual Enterprise Footer, Legal Modals & Developer Signature (v8.5)
(function () {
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

  function injectFontsAndStyle() {
    if (!document.getElementById("muc-sig-font")) {
      const link = document.createElement("link");
      link.id = "muc-sig-font";
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap";
      document.head.appendChild(link);
    }
    if (!document.getElementById("muc-legal-style")) {
      const st = document.createElement("style");
      st.id = "muc-legal-style";
      st.textContent = `
        .muc-pro-footer {
          margin-top: 28px;
          padding: 20px 16px 28px;
          border-top: 1px solid var(--border, rgba(148,163,184,0.22));
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          font-size: 12.5px;
          color: var(--text-sub, #64748b);
        }
        .muc-legal-links {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .muc-legal-btn {
          background: transparent;
          border: none;
          color: var(--text-sub, #64748b);
          font-family: inherit;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          padding: 3px 8px;
          border-radius: 6px;
          transition: color .15s, background .15s;
        }
        .muc-legal-btn:hover {
          color: #c89b3c;
          background: rgba(200, 155, 60, 0.12);
        }
        .muc-dev-credit {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
          font-size: 12.5px;
          color: var(--text-sub, #64748b);
        }
        .muc-dev-sig {
          font-family: "Great Vibes", "Brush Script MT", cursive;
          font-size: 28px;
          font-weight: 400;
          letter-spacing: 0.6px;
          background: linear-gradient(135deg, #a31c2e 0%, #d4a644 55%, #a31c2e 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          padding: 0 6px;
          line-height: 1.25;
          direction: ltr;
          display: inline-block;
        }
      `;
      document.head.appendChild(st);
    }
  }

  function openLegalModal(type) {
    const prev = document.getElementById("muc-legal-modal");
    if (prev) prev.remove();

    const en = isEn();
    const isTerms = type === "terms";

    const title = en
      ? (isTerms ? "Terms & Conditions" : "Privacy Policy & Data Protection")
      : (isTerms ? "الشروط والأحكام" : "سياسة الخصوصية وحماية البيانات");

    const okLabel = en ? "I Understand" : "تم الفهم";
    const dir = en ? "ltr" : "rtl";
    const padSide = en ? "padding-left:18px;text-align:left;" : "padding-right:18px;text-align:right;";

    const body = en
      ? (isTerms
          ? `<ul style="${padSide}line-height:1.85;margin:0;display:grid;gap:9px;">
              <li><b>Exclusive Academic Use:</b> This portal is dedicated solely to students and faculty members of the Faculty of Computers &amp; Artificial Intelligence – May University in Cairo (MUC) for managing courses, attendance, and online assessments.</li>
              <li><b>Student Account &amp; Device Binding:</b> Each University ID is bound to a single personal device to ensure attendance integrity. Sharing credentials or using GPS spoofing tools is strictly prohibited.</li>
              <li><b>Intellectual Property:</b> All lectures, sheets, and quizzes published on the portal belong to faculty members and the university. Unauthorized redistribution or commercial use outside academic study is prohibited.</li>
              <li><b>University Regulations:</b> Use of this system is governed by the official academic and disciplinary regulations of May University in Cairo.</li>
            </ul>`
          : `<ul style="${padSide}line-height:1.85;margin:0;display:grid;gap:9px;">
              <li><b>Data We Collect:</b> We only collect essential academic information (University ID, student name, attendance records, and quiz scores) required to deliver educational services.</li>
              <li><b>Geolocation (GPS):</b> Location verification is used momentarily only when you submit attendance to confirm on-campus presence. Background tracking is never performed.</li>
              <li><b>Offline File Storage:</b> Course files you open are cached locally on your device so you can study offline without internet access. The app never accesses any other personal files on your phone.</li>
              <li><b>Data Security:</b> All connections are fully encrypted (HTTPS) and protected by secure cloud infrastructure.</li>
            </ul>`)
      : (isTerms
          ? `<ul style="${padSide}line-height:1.9;margin:0;display:grid;gap:8px;">
              <li><b>الاستخدام الأكاديمي الحصري:</b> هذه البوابة مخصصة لطلاب وأعضاء هيئة التدريس بكلية الحاسبات والذكاء الاصطناعي – جامعة مايو بالقاهرة لمتابعة المقررات والحضور والاختبارات فقط.</li>
              <li><b>حساب الطالب وربط الجهاز:</b> يرتبط كل رقم جامعي بجهاز واحد لضمان نزاهة تسجيل الحضور، ويُحظر مشاركة بيانات الدخول أو استخدام برامج تزييف الموقع الجغرافي.</li>
              <li><b>حقوق الملكية الفكرية:</b> جميع المحاضرات والشيتات والاختبارات المنشورة مملوكة لأعضاء هيئة التدريس والجامعة، ويُحظر إعادة نشرها أو تداولها تجارياً خارج النطاق الدراسي.</li>
              <li><b>تطبيق اللوائح:</b> يخضع استخدام المنظومة للوائح الأكاديمية والانضباطية المعتمدة بجامعة مايو بالقاهرة.</li>
            </ul>`
          : `<ul style="${padSide}line-height:1.9;margin:0;display:grid;gap:8px;">
              <li><b>البيانات التي يتم جمعها:</b> نجمع فقط البيانات الأكاديمية الضرورية (الرقم الجامعي، الاسم، سجل الحضور، ونتائج الاختبارات) لتقديم الخدمة التعليمية.</li>
              <li><b>الموقع الجغرافي (GPS):</b> يُستخدم التحقق من الموقع الجغرافي لحظياً فقط عند الضغط على تسجيل الحضور للتحقق من التواجد داخل الحرم الجامعي، ولا يتم تتبع الطالب في الخلفية.</li>
              <li><b>الحفظ الأوفلاين:</b> الملفات التي يفتحها الطالب تُحفظ محلياً في ذاكرة جهازه لتسهيل المذاكرة بدون إنترنت، ولا يتم الوصول لأي ملفات شخصية أخرى على الهاتف.</li>
              <li><b>أمان البيانات:</b> جميع الاتصالات مشفّرة بالكامل (HTTPS) ومحمية عبر بنية سحابية آمنة.</li>
            </ul>`);

    const ov = document.createElement("div");
    ov.id = "muc-legal-modal";
    ov.dataset.legalType = type;
    ov.style.cssText = "position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,0.7);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);";
    ov.innerHTML = `
      <div style="background:var(--surface, #fff);color:var(--text, #0f172a);border:1px solid var(--border, #e2e8f0);border-radius:18px;max-width:540px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.34);direction:${dir};">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;border-bottom:1px solid var(--border, #e2e8f0);padding-bottom:10px;">
          <h3 style="margin:0;font-size:16.5px;font-weight:800;">${title}</h3>
          <button id="mlm-x" type="button" style="border:none;background:rgba(148,163,184,0.2);color:inherit;width:30px;height:30px;border-radius:8px;cursor:pointer;font-weight:800;">✕</button>
        </div>
        <div style="font-size:13.5px;max-height:60vh;overflow:auto;">${body}</div>
        <div style="margin-top:16px;display:flex;justify-content:flex-end;">
          <button id="mlm-ok" type="button" style="background:#8b1a2b;color:#fff;border:none;padding:9px 20px;border-radius:10px;font-weight:700;cursor:pointer;font-family:inherit;">${okLabel}</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector("#mlm-x").onclick = () => ov.remove();
    ov.querySelector("#mlm-ok").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  }

  function renderFooterInto(el) {
    const lang = isEn() ? "en" : "ar";
    if (!el || el.dataset.mucLang === lang) return;
    el.dataset.mucEnhanced = "1";
    el.dataset.mucLang = lang;
    el.classList.add("muc-pro-footer");
    el.dir = lang === "en" ? "ltr" : "rtl";

    const copyText = lang === "en"
      ? "Faculty of Computers &amp; AI · May University in Cairo © 2026"
      : "كلية الحاسبات والذكاء الاصطناعي · جامعة مايو بالقاهرة © 2026";
    const termsLbl = lang === "en" ? "Terms &amp; Conditions" : "الشروط والأحكام";
    const privLbl = lang === "en" ? "Privacy Policy" : "سياسة الخصوصية";
    const applyLbl = lang === "en" ? "Terms &amp; conditions apply" : "تطبق الشروط والأحكام";
    const devLbl = lang === "en" ? "Designed &amp; developed by" : "تم تصميم وتطوير الموقع بواسطة";

    el.innerHTML = `
      <div style="font-weight:700;">${copyText}</div>
      <div class="muc-legal-links">
        <button type="button" class="muc-legal-btn" data-legal="terms">${termsLbl}</button>
        <span style="opacity:.4;">•</span>
        <button type="button" class="muc-legal-btn" data-legal="privacy">${privLbl}</button>
        <span style="opacity:.4;">•</span>
        <span style="font-size:11.5px;opacity:.85;">${applyLbl}</span>
      </div>
      <div class="muc-dev-credit">
        <span>${devLbl}</span>
        <span class="muc-dev-sig">Eng : Ahmed M Hosny</span>
      </div>
    `;
    el.querySelectorAll(".muc-legal-btn").forEach((b) => {
      b.onclick = () => openLegalModal(b.dataset.legal);
    });
  }

  function enhanceFooter() {
    let found = false;
    document.querySelectorAll("footer, .app-footer, .footer-note, .site-footer, .muc-pro-footer").forEach((f) => {
      renderFooterInto(f);
      found = true;
    });
    if (!found) {
      const nodes = document.querySelectorAll("div, p, span");
      for (const el of nodes) {
        if (el.children.length === 0) {
          const txt = (el.textContent || "").trim();
          if (
            ((txt.includes("كلية الحاسبات والذكاء الاصطناعي") && txt.includes("جامعة مايو بالقاهرة")) ||
              (txt.includes("Computers") && txt.includes("May University")) ||
              txt.includes("May University in Cairo")) &&
            txt.length < 110 &&
            !el.closest("#muc-native-login") &&
            !el.closest("#muc-splash-screen")
          ) {
            renderFooterInto(el);
            found = true;
            break;
          }
        }
      }
    }
    const openModal = document.getElementById("muc-legal-modal");
    if (openModal && openModal.dataset.legalType) {
      const curDir = isEn() ? "ltr" : "rtl";
      const box = openModal.firstElementChild;
      if (box && box.style.direction !== curDir) {
        openLegalModal(openModal.dataset.legalType);
      }
    }
  }

  window.mucOpenLegalModal = openLegalModal;
  window.mucRefreshFooterLang = enhanceFooter;

  injectFontsAndStyle();
  const bodyObs = new MutationObserver(() => enhanceFooter());
  const htmlObs = new MutationObserver(() => enhanceFooter());

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const t = (b.textContent || "").trim();
    if (/^(EN|AR|عربي)$/i.test(t) || b.id.includes("lang") || b.className.includes("lang")) {
      setTimeout(enhanceFooter, 50);
      setTimeout(enhanceFooter, 220);
    }
  }, true);

  const init = () => {
    enhanceFooter();
    bodyObs.observe(document.body, { childList: true, subtree: true });
    htmlObs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir", "class"] });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
