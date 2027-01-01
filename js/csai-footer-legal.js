// MUC CSAI Bilingual Enterprise Footer, Legal Modals & Developer Signature (v8.6 - Zero-Freeze)
(function () {
  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    const ls = (localStorage.getItem("muc_lang") || "").toLowerCase();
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
        
        @media (max-width: 899px) {
          .muc-pro-footer {
            padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px)) !important;
          }
        }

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
    const isDark = document.body.classList.contains("dark") || localStorage.getItem("muc_theme") === "dark";
    const bg = isDark ? "#181a1f" : "#ffffff";
    const surface2 = isDark ? "#20232a" : "#f8fafc";
    const fg = isDark ? "#eaecef" : "#0f172a";
    const sub = isDark ? "#9ca3af" : "#475569";
    const brd = isDark ? "#2d313b" : "#e2e8f0";
    const accent = isDark ? "#e57a87" : "#8b1a2b";
    const dir = en ? "ltr" : "rtl";
    const align = en ? "left" : "right";

    const section = (num, heading, points) => `
      <div style="background:${surface2};border:1px solid ${brd};border-radius:12px;padding:12px 14px;margin-bottom:10px;text-align:${align};">
        <div style="font-size:13.5px;font-weight:800;color:${accent};margin-bottom:6px;display:flex;align-items:center;gap:7px;">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:7px;background:rgba(139,26,43,0.14);color:${accent};font-size:11.5px;font-weight:900;flex-shrink:0;">${num}</span>
          <span>${heading}</span>
        </div>
        <ul style="margin:0;padding-${en ? "left" : "right"}:18px;display:grid;gap:5px;font-size:12.6px;line-height:1.85;color:${fg};opacity:0.93;">
          ${points.map((p) => `<li>${p}</li>`).join("")}
        </ul>
      </div>`;

    const title = en
      ? (isTerms ? "Terms & Conditions — Student Portal" : "Privacy Policy — Student Portal")
      : (isTerms ? "الشروط والأحكام — بوابة الطالب" : "سياسة الخصوصية وحماية البيانات — بوابة الطالب");

    const metaLine = en
      ? "Faculty of Computers & AI · May University in Cairo (MUC) · Academic Year 2026/2027 · v2.0"
      : "كلية الحاسبات والذكاء الاصطناعي · جامعة مايو بالقاهرة (MUC) · العام الجامعي 2026/2027 · الإصدار 2.0";

    const body = en
      ? (isTerms
          ? [
              section("1", "Scope & Acceptance", [
                "This portal is the official academic platform for students of the Faculty of Computers &amp; Artificial Intelligence, May University in Cairo, for accessing course materials, schedules, attendance, grades, and online quizzes.",
                "Logging in or using the portal represents your agreement to abide by all academic and technical terms listed here."
              ]),
              section("2", "Personal Account & Single-Device Binding", [
                "Each University ID is bound to a single personal smartphone to guarantee attendance fairness and protect your academic record.",
                "Sharing your account, signing in on behalf of another student, or attempting to bypass device binding is strictly forbidden.",
                "If you change or repair your phone, contact Student Affairs or the system administrator with your University ID card to unbind your device."
              ]),
              section("3", "Attendance Integrity & Prohibited Actions", [
                "Using GPS spoofing apps, circulating rotating lecture PINs/QR codes to absent students, or manipulating portal requests is strictly prohibited.",
                "During online quizzes, copying questions, switching unauthorized tabs/apps, or sharing exam content is monitored and recorded automatically.",
                "Any confirmed violation logged by the system is subject to the official disciplinary regulations of May University in Cairo."
              ]),
              section("4", "Offline Attendance & Upload Responsibility", [
                "Offline attendance mode allows you to save a lecture check-in ticket locally when cellular signal is weak inside lecture halls.",
                "You are responsible for reconnecting to the internet and tapping «Upload Now» (or allowing automatic sync) after leaving the hall before the instructor finalizes the session."
              ]),
              section("5", "Intellectual Property of Study Materials", [
                "All lectures, slides, sheets, and quizzes published inside your courses are the intellectual property of the course instructors and the university.",
                "Copying, redistributing, or commercially publishing course materials outside personal academic study is not permitted."
              ]),
              section("6", "Service Availability & Updates", [
                "The portal is not liable for issues outside its control such as personal device battery loss, disabled GPS permissions, or personal internet outages.",
                "The college administration may update these terms or portal features at any time to improve the academic experience."
              ])
            ].join("")
          : [
              section("1", "Data Collected by the Portal", [
                "<b>Academic Identity:</b> Your University ID, full name, academic level, enrolled courses, section/group, attendance history, and assessment scores.",
                "<b>Device Verification Data:</b> A unique browser/app device identifier used exclusively to enforce single-device attendance protection and prevent impersonation.",
                "<b>Quiz Integrity Events:</b> Basic exam timing and focus events recorded strictly during active online quizzes."
              ]),
              section("2", "Geolocation (GPS) Usage", [
                "Location permission is requested momentarily only at the exact time you submit lecture attendance to verify on-campus presence.",
                "The portal never tracks your location in the background, never records your movement outside check-in, and never shares location data with any external party."
              ]),
              section("3", "Camera Permission", [
                "Camera access is used solely when you choose to scan the lecture QR code inside the attendance screen. No photos or videos are captured, stored, or transmitted."
              ]),
              section("4", "Offline Storage on Your Device", [
                "Course PDFs, study highlights, notes, file open history, and pending offline attendance tickets are stored locally inside your browser/app storage so you can study without internet.",
                "The portal cannot access your personal photos, contacts, or other files on your phone, and you can clear saved offline files anytime from Storage Settings."
              ]),
              section("5", "Security, Confidentiality & Retention", [
                "All data exchanged with the portal is fully encrypted and protected against unauthorized access. Your data is used exclusively for academic services and is never sold or shared for advertising.",
                "Attendance and grade records are retained throughout your academic enrollment according to May University in Cairo policies."
              ]),
              section("6", "Your Rights & Student Support", [
                "You have the right to review your attendance log, grades, and enrolled courses inside the portal at any time.",
                "To correct any personal record error or request device unbinding, please reach out to Student Affairs at the Faculty of Computers &amp; AI."
              ])
            ].join(""))
      : (isTerms
          ? [
              section("1", "نطاق الاستخدام والموافقة", [
                "تُعد هذه البوابة المنصة الأكاديمية الرسمية لطلاب كلية الحاسبات والذكاء الاصطناعي – جامعة مايو بالقاهرة لمتابعة المقررات والملفات والجدول وسجل الحضور والدرجات والاختبارات الإلكترونية.",
                "يُعد تسجيل الدخول أو استخدام البوابة موافقةً صريحةً على الالتزام بجميع الشروط والضوابط الأكاديمية الموضحة هنا."
              ]),
              section("2", "الحساب الشخصي وربط الجهاز الواحد", [
                "يرتبط كل رقم جامعي بجهاز هاتف شخصي واحد فقط لضمان عدالة تسجيل الحضور وحماية سجل الطالب.",
                "يُحظر مشاركة بيانات الحساب أو تسجيل الحضور بالنيابة عن طالب آخر أو محاولة التحايل على ربط الجهاز.",
                "في حالة تغيير الهاتف أو تلفه، يرجى التوجه لشؤون الطلاب أو مشرف المنظومة بالكارنيه الجامعي لفك ربط الجهاز."
              ]),
              section("3", "نزاهة الحضور والاختبارات والأفعال المحظورة", [
                "يُحظر استخدام برامج تزييف الموقع الجغرافي (GPS)، أو تداول رموز المحاضرة (PIN/QR) مع طلاب غير متواجدين بالقاعة، أو محاولة التلاعب بطلبات المنصة.",
                "أثناء الاختبارات الإلكترونية، يُحظر نسخ الأسئلة أو تصويرها أو الخروج المتكرر من شاشة الاختبار، ويتم رصد مخالفات النزاهة تلقائياً.",
                "تخضع أي مخالفة موثّقة بسجلات المنظومة للوائح التأديبية والأكاديمية المعتمدة بجامعة مايو بالقاهرة."
              ]),
              section("4", "ضوابط الحضور الأوفلاين ومسؤولية الرفع", [
                "يتيح وضع الأوفلاين حفظ تذكرة الحضور محلياً على هاتفك عند ضعف الشبكة داخل المدرجات والقاعات.",
                "تقع على الطالب مسؤولية إعادة الاتصال بالإنترنت والضغط على زر «رفع حضوري الآن» (أو إتمام المزامنة التلقائية) فور الخروج من القاعة وقبل قيام الدكتور بالاعتماد النهائي للمحاضرة."
              ]),
              section("5", "حقوق الملكية الفكرية للمحتوى الدراسي", [
                "جميع المحاضرات والشيتات والاختبارات المنشورة داخل المقررات مملوكة لأعضاء هيئة التدريس وجامعة مايو بالقاهرة.",
                "يُحظر نسخ أو إعادة نشر أو تداول المحتوى الدراسي لأغراض تجارية أو خارج نطاق المذاكرة الشخصية."
              ]),
              section("6", "توافر الخدمة وتحديث الشروط", [
                "لا تتحمل المنصة مسؤولية الأعطال الخارجة عن إرادتها مثل نفاد بطارية الهاتف أو إغلاق صلاحيات الموقع أو انقطاع الإنترنت الشخصي للطالب.",
                "تحتفظ إدارة الكلية بحق تحديث هذه الشروط أو تطوير مزايا البوابة مستقبلاً لتحسين الخدمة التعليمية."
              ])
            ].join("")
          : [
              section("1", "البيانات التي تجمعها البوابة", [
                "<b>بيانات الهوية الأكاديمية:</b> الرقم الجامعي، الاسم الكامل، الفرقة الدراسية، المقررات المسجلة، المجموعة، سجل الحضور، ونتائج الاختبارات والدرجات.",
                "<b>بيانات التحقق من الجهاز:</b> معرّف تقني خاص بالجهاز يُستخدم حصراً لربط الرقم الجامعي بجهاز واحد ومنع انتحال الهوية.",
                "<b>مؤشرات نزاهة الاختبار:</b> توقيت البدء والتسليم ومؤشرات التركيز أثناء الاختبار الإلكتروني النشط فقط."
              ]),
              section("2", "استخدام الموقع الجغرافي (GPS)", [
                "يُطلب إذن الموقع الجغرافي لحظياً فقط وقت الضغط على تسجيل الحضور للتأكد من التواجد داخل الحرم الجامعي.",
                "لا تقوم البوابة بتتبع موقعك في الخلفية مطلقاً، ولا تحتفظ بسجل تنقلاتك، ولا تشارك بيانات الموقع مع أي طرف خارجي."
              ]),
              section("3", "صلاحية الكاميرا", [
                "تُستخدم الكاميرا حصراً عند اختيار مسح رمز الـ QR الخاص بالمحاضرة داخل شاشة الحضور، ولا يتم التقاط أو حفظ أو إرسال أي صور أو مقاطع فيديو."
              ]),
              section("4", "التخزين المحلي الأوفلاين على جهازك", [
                "تُحفظ ملفات المحاضرات وتظليلات المذاكرة وملاحظاتك وسجل آخر فتح للملفات وتذاكر الحضور الأوفلاين محلياً على جهازك لتتمكن من المذاكرة بدون إنترنت.",
                "لا تصل البوابة نهائياً لأي صور أو جهات اتصال أو ملفات شخصية أخرى على هاتفك، ويمكنك مسح الملفات المحفوظة في أي وقت من إعدادات التخزين."
              ]),
              section("5", "حماية البيانات والسرية ومدة الاحتفاظ", [
                "جميع البيانات المتبادلة عبر البوابة مشفّرة بالكامل ومحمية ضد الوصول غير المصرح به، وتُستخدم حصراً للغرض التعليمي ولا تُباع أو تُشارك لأي أغراض إعلانية نهائياً.",
                "تُحفظ سجلات الحضور والدرجات طوال فترة قيد الطالب وفق السياسات الأكاديمية لجامعة مايو بالقاهرة."
              ]),
              section("6", "حقوق الطالب وقنوات التواصل", [
                "يحق للطالب الاطلاع على سجل حضوره ودرجاته ومقرراته داخل البوابة في أي وقت.",
                "لتصحيح أي خطأ في البيانات الأكاديمية أو طلب فك ربط الجهاز، يرجى التواصل مع شؤون الطلاب بكلية الحاسبات والذكاء الاصطناعي."
              ])
            ].join(""));

    const ov = document.createElement("div");
    ov.id = "muc-legal-modal";
    ov.dataset.legalType = type;
    ov.style.cssText = "position:fixed;inset:0;z-index:99998;background:rgba(10,12,16,0.74);display:flex;align-items:center;justify-content:center;padding:14px;backdrop-filter:blur(6px);";
    ov.innerHTML = `
      <div style="background:${bg};color:${fg};border:1px solid ${brd};border-radius:20px;max-width:640px;width:100%;max-height:88vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 28px 70px rgba(0,0,0,0.42);direction:${dir};">
        <div style="padding:16px 20px 13px;border-bottom:1px solid ${brd};flex-shrink:0;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
            <div>
              <h3 style="margin:0;font-size:16.5px;font-weight:900;color:${fg};">${title}</h3>
              <div style="font-size:11.5px;color:${sub};margin-top:4px;font-weight:600;">${metaLine}</div>
            </div>
            <button id="mlm-x" type="button" style="border:none;background:${surface2};color:${fg};width:32px;height:32px;border-radius:9px;cursor:pointer;font-weight:800;font-size:16px;flex-shrink:0;">✕</button>
          </div>
          <div style="display:flex;gap:8px;margin-top:11px;">
            <button id="mlm-sw-terms" type="button" style="padding:6px 13px;border-radius:8px;border:1px solid ${isTerms ? accent : brd};background:${isTerms ? accent : surface2};color:${isTerms ? "#fff" : fg};font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;">${en ? "Terms & Conditions" : "الشروط والأحكام"}</button>
            <button id="mlm-sw-priv" type="button" style="padding:6px 13px;border-radius:8px;border:1px solid ${!isTerms ? accent : brd};background:${!isTerms ? accent : surface2};color:${!isTerms ? "#fff" : fg};font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;">${en ? "Privacy Policy" : "سياسة الخصوصية"}</button>
          </div>
        </div>
        <div style="padding:15px 20px;overflow-y:auto;flex:1 1 auto;">${body}</div>
        <div style="padding:12px 20px;border-top:1px solid ${brd};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;background:${surface2};">
          <span style="font-size:11.5px;color:${sub};font-weight:600;">${en ? "May University in Cairo · CSAI" : "جامعة مايو بالقاهرة · كلية الحاسبات"}</span>
          <button id="mlm-ok" type="button" style="background:#8b1a2b;color:#fff;border:none;padding:9px 20px;border-radius:10px;font-weight:800;cursor:pointer;font-family:inherit;">${en ? "I Understand" : "تم الفهم والموافقة"}</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector("#mlm-x").onclick = () => ov.remove();
    ov.querySelector("#mlm-ok").onclick = () => ov.remove();
    ov.querySelector("#mlm-sw-terms").onclick = () => { if (!isTerms) openLegalModal("terms"); };
    ov.querySelector("#mlm-sw-priv").onclick = () => { if (isTerms) openLegalModal("privacy"); };
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  }

  function renderFooterInto(el) {
    const lang = isEn() ? "en" : "ar";
    if (!el || el.dataset.mucLang === lang || el.closest(".mnl-page") || el.closest("#muc-splash-screen")) return;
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

  let rafPending = false;
  function scheduleEnhance() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      enhanceFooter();
    });
  }

  function enhanceFooter() {
    let found = false;
    document.querySelectorAll("footer, .app-footer, .footer-note, .site-footer, .muc-pro-footer").forEach((f) => {
      if (f.closest(".mnl-page")) return;
      renderFooterInto(f);
      found = true;
    });
    if (!found) {
      const nodes = document.querySelectorAll("#app p, #app div");
      for (const el of nodes) {
        if (el.children.length === 0 && !el.closest(".mnl-page")) {
          const txt = (el.textContent || "").trim();
          if (
            ((txt.includes("كلية الحاسبات والذكاء الاصطناعي") && txt.includes("جامعة مايو بالقاهرة")) ||
              (txt.includes("Computers") && txt.includes("May University"))) &&
            txt.length < 110
          ) {
            renderFooterInto(el);
            break;
          }
        }
      }
    }
  }

  window.mucOpenLegalModal = openLegalModal;
  window.mucRefreshFooterLang = enhanceFooter;

  injectFontsAndStyle();
  const bodyObs = new MutationObserver(scheduleEnhance);
  const htmlObs = new MutationObserver(scheduleEnhance);

  const init = () => {
    enhanceFooter();
    const appEl = document.getElementById("app") || document.body;
    bodyObs.observe(appEl, { childList: true, subtree: true });
    htmlObs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
