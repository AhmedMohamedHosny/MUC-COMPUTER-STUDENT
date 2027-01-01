// MUC CSAI In-App File Viewer, Full-Screen & Study Annotation Studio (v9.3)
(function () {
  const OFFLINE_CACHE = "muc-csai-offline-files-v1";
  const NOTES_PREFIX = "muc_pdf_study_v1_";
  const PDFJS_BASE = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  const PDFJS_URL = PDFJS_BASE + "pdf.min.js";
  const PDFJS_WORKER = PDFJS_BASE + "pdf.worker.min.js";
  const CMAP_URL = PDFJS_BASE + "cmaps/";
  const STD_FONT_URL = PDFJS_BASE + "standard_fonts/";
  let cachedSet = new Set();
  let pdfJsPromise = null;
  let workerBlobUrl = null;

  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    return (localStorage.getItem("muc_lang") || "").toLowerCase().startsWith("en");
  }

  function isMobileDevice() {
    return window.innerWidth < 900 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  }

  function storageKeyFor(proxyUrl) {
    let h = 0;
    const s = String(proxyUrl || "");
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return NOTES_PREFIX + Math.abs(h).toString(36) + "_" + s.length;
  }

  function loadAnnotations(proxyUrl) {
    try {
      const raw = localStorage.getItem(storageKeyFor(proxyUrl));
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveAnnotations(proxyUrl, map) {
    try {
      const keys = Object.keys(map || {}).filter((k) => Array.isArray(map[k]) && map[k].length > 0);
      if (keys.length === 0) {
        localStorage.removeItem(storageKeyFor(proxyUrl));
      } else {
        const clean = {};
        keys.forEach((k) => { clean[k] = map[k]; });
        localStorage.setItem(storageKeyFor(proxyUrl), JSON.stringify(clean));
      }
    } catch {}
  }

  function hasAnyAnnotations(proxyUrl) {
    const m = loadAnnotations(proxyUrl);
    return Object.values(m).some((arr) => Array.isArray(arr) && arr.length > 0);
  }

  async function fetchCachedText(url) {
    if ("caches" in window) {
      const cache = await caches.open(OFFLINE_CACHE);
      const hit = await cache.match(url);
      if (hit) return await hit.text();
      const net = await fetch(url, { mode: "cors" });
      if (!net.ok) throw new Error("Failed to load " + url);
      await cache.put(url, net.clone());
      return await net.text();
    }
    const net = await fetch(url, { mode: "cors" });
    if (!net.ok) throw new Error("Failed to load " + url);
    return await net.text();
  }

  function warmPdfJsCache() {
    if (!("caches" in window) || !navigator.onLine) return;
    caches.open(OFFLINE_CACHE).then((cache) => {
      [PDFJS_URL, PDFJS_WORKER].forEach((u) => {
        cache.match(u).then((hit) => {
          if (!hit) {
            fetch(u, { mode: "cors" })
              .then((r) => { if (r.ok) cache.put(u, r.clone()); })
              .catch(() => {});
          }
        });
      });
    }).catch(() => {});
  }

  function loadPdfJs() {
    if (window.pdfjsLib && workerBlobUrl) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerBlobUrl;
      return Promise.resolve(window.pdfjsLib);
    }
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = (async () => {
      const [libCode, workerCode] = await Promise.all([
        fetchCachedText(PDFJS_URL),
        fetchCachedText(PDFJS_WORKER)
      ]);
      if (!workerBlobUrl) {
        workerBlobUrl = URL.createObjectURL(new Blob([workerCode], { type: "application/javascript" }));
      }
      if (!window.pdfjsLib) {
        const libUrl = URL.createObjectURL(new Blob([libCode], { type: "application/javascript" }));
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = libUrl;
          s.onload = () => { URL.revokeObjectURL(libUrl); resolve(); };
          s.onerror = () => { URL.revokeObjectURL(libUrl); reject(new Error("تعذر تشغيل محرك PDF")); };
          document.head.appendChild(s);
        });
      }
      if (!window.pdfjsLib) throw new Error("تعذر تهيئة محرك PDF");
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerBlobUrl;
      return window.pdfjsLib;
    })().catch((err) => {
      pdfJsPromise = null;
      throw err;
    });
    return pdfJsPromise;
  }

  function cleanFileName(title, fallbackExt) {
    const ext = fallbackExt || ".pdf";
    const base = String(title || "file").replace(/[\\/:*?"<>|]/g, "_").trim() || "file";
    return /\.[a-z0-9]{2,5}$/i.test(base) ? base : base + ext;
  }

  function extractTitle(a) {
    const generic = /^(معاينة|فتح|تحميل|تنزيل|عرض|open|view|preview|download|open\s*↗)$/i;
    const row = a.closest(".list-row, .card, .mat-row, .material-item, li, tr") || (a.parentElement && a.parentElement.parentElement);
    if (row) {
      const candidates = row.querySelectorAll(".row-line-1, .t-title, .mat-title, .item-title, h4, h3, strong");
      for (const el of candidates) {
        const t = (el.textContent || "").trim();
        if (t && !generic.test(t) && t.length > 1) return t;
      }
    }
    const own = (a.dataset.mucTitle || a.textContent || "").trim();
    return own && !generic.test(own) ? own : "ملف المقرر";
  }

  function toCleanProxyUrl(href, titleHint) {
    if (!href) return null;
    if (href.startsWith("/files/") || href.includes(location.origin + "/files/")) {
      return href.replace(location.origin, "");
    }
    const dm = href.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) || href.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/i);
    if (dm) {
      return "/files/d/" + encodeURIComponent(dm[1]) + "/" + encodeURIComponent(cleanFileName(titleHint, ".pdf"));
    }
    const wm = href.match(/\/api\/lms\/files\/([^/?#]+)/i);
    if (wm) {
      return "/files/w/" + encodeURIComponent(wm[1]) + "/" + encodeURIComponent(cleanFileName(titleHint, ".pdf"));
    }
    return null;
  }

  function fileIdKey(urlOrPath) {
    const m = String(urlOrPath || "").match(/\/files\/([dw])\/([^/?#]+)/i);
    return m ? `/files/${m[1].toLowerCase()}/${decodeURIComponent(m[2])}` : String(urlOrPath || "");
  }

  async function refreshCachedIndex() {
    if (!("caches" in window)) return;
    try {
      const cache = await caches.open(OFFLINE_CACHE);
      const keys = await cache.keys();
      const s = new Set();
      for (const r of keys) {
        const pn = new URL(r.url).pathname;
        s.add(pn);
        s.add(fileIdKey(pn));
      }
      cachedSet = s;
      decorateLinks();
    } catch (_) {}
  }
  window.MUC_FILE_VIEWER_SYNC = refreshCachedIndex;

  // FIXED: Show ONLY ONE offline badge inside .mat-actions (never next to Lecture title / PPTX!)
  function decorateLinks() {
    document.querySelectorAll(".mat-row").forEach((row) => {
      // Remove any stray badge placed directly inside .mat-row or .mat-main-link
      row.querySelectorAll(":scope > .muc-off-badge, .mat-main-link .muc-off-badge").forEach((b) => b.remove());
    });

    document.querySelectorAll("a[href]").forEach((a) => {
      if (a.closest("#muc-file-viewer-modal")) return;
      const rawHref = a.getAttribute("href") || "";
      const title = extractTitle(a);
      const clean = toCleanProxyUrl(rawHref, title);
      if (!clean) return;

      a.setAttribute("href", clean);
      a.dataset.mucProxy = clean;
      a.dataset.mucTitle = title;

      if (!cachedSet.has(clean) && !cachedSet.has(fileIdKey(clean))) return;

      // Skip main title link & sidebar sub-links so badge never duplicates next to lecture title
      if (a.classList.contains("mat-main-link") || a.classList.contains("cs-sub-link")) return;

      const matRow = a.closest(".mat-row");
      const targetParent = matRow ? matRow.querySelector(".mat-actions") : a.parentElement;
      if (!targetParent) return;
      if (targetParent.querySelector(".muc-off-badge")) return;

      const badge = document.createElement("span");
      badge.className = "muc-off-badge";
      badge.dataset.for = clean;
      badge.textContent = isEn() ? "✓ Offline" : "✓ أوفلاين";
      badge.style.cssText =
        "background:#dcfce7;color:#166534;border:1px solid #86efac;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;";
      targetParent.insertBefore(badge, targetParent.firstChild);
    });
  }

  function injectViewerStyles() {
    if (document.getElementById("muc-viewer-studio-css")) return;
    const st = document.createElement("style");
    st.id = "muc-viewer-studio-css";
    st.textContent = `
      #muc-file-viewer-modal.mfv-rotated {
        inset: auto !important;
        top: 50% !important;
        left: 50% !important;
        width: 100dvh !important;
        height: 100dvw !important;
        transform: translate(-50%, -50%) rotate(90deg) !important;
        transform-origin: center center !important;
      }
      #muc-file-viewer-modal .mfv-top-header {
        height: 50px;
        padding: 0 10px !important;
        flex-wrap: nowrap !important;
      }
      #muc-file-viewer-modal .mfv-ico-btn {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        border: 1px solid rgba(255,255,255,0.14);
        background: rgba(255,255,255,0.07);
        color: #f1f5f9;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        text-decoration: none;
        flex-shrink: 0;
        padding: 0;
        font-family: inherit;
      }
      #muc-file-viewer-modal .mfv-ico-btn.active { background: #981829; border-color: #f87171; color: #fff; }
      #muc-file-viewer-modal .mfv-ico-btn.green { background: rgba(22,163,74,0.22); border-color: rgba(74,222,128,0.4); color: #4ade80; }
      .mfv-pdf-root { display: flex; flex-direction: column; width: 100%; height: 100%; position: relative; }
      #mfv-pages { order: 1; }
      .mfv-anno-bar { order: 2; border-top: 1px solid rgba(255,255,255,0.12); border-bottom: none !important; padding-bottom: 6px !important; }
      .mfv-zoom-bar { order: 3; border-top: 1px solid rgba(255,255,255,0.1); border-bottom: none !important; padding: 7px 10px calc(7px + env(safe-area-inset-bottom, 0px)) !important; }
      #muc-file-viewer-modal.mfv-fullscreen .mfv-top-header { display: none !important; }
      #muc-file-viewer-modal.mfv-fullscreen .mfv-anno-bar { display: flex !important; }
      #muc-file-viewer-modal.mfv-fullscreen .mfv-fs-only { display: inline-flex !important; }
      #muc-file-viewer-modal:not(.mfv-fullscreen) .mfv-fs-only { display: none !important; }
      #muc-file-viewer-modal.mfv-fullscreen .mfv-fs-hud { display: none !important; }
      #muc-file-viewer-modal.mfv-dock-hidden .mfv-anno-bar,
      #muc-file-viewer-modal.mfv-dock-hidden .mfv-zoom-bar { display: none !important; }
      .mfv-dock-restore {
        display: none; position: absolute; bottom: calc(12px + env(safe-area-inset-bottom, 0px));
        left: 50%; transform: translateX(-50%); z-index: 30;
        background: rgba(15,23,42,0.88); color: #fff; border: 1px solid rgba(255,255,255,0.22);
        padding: 7px 16px; border-radius: 999px; font-size: 12px; font-weight: 800; cursor: pointer; font-family: inherit;
      }
      #muc-file-viewer-modal.mfv-dock-hidden .mfv-dock-restore { display: inline-flex !important; }
      .mfv-fs-hud {
        display: none;
        position: fixed;
        top: calc(12px + env(safe-area-inset-top, 0px));
        left: 12px;
        z-index: 100010;
        gap: 8px;
        align-items: center;
      }
      .mfv-fs-pill {
        background: rgba(15, 23, 42, 0.82);
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.22);
        backdrop-filter: blur(8px);
        padding: 7px 13px;
        border-radius: 999px;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        font-family: inherit;
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.36);
      }
      .mfv-tool-btn {
        background: #1e293b;
        color: #e2e8f0;
        border: 1px solid rgba(255, 255, 255, 0.14);
        padding: 6px 10px;
        border-radius: 9px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: background .15s, border-color .15s, transform .12s;
      }
      .mfv-tool-btn.active {
        background: #981829;
        color: #fff;
        border-color: #f87171;
        box-shadow: 0 0 0 2px rgba(248, 113, 113, 0.3);
      }
      .mfv-color-dot {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2px solid rgba(255, 255, 255, 0.3);
        cursor: pointer;
        flex-shrink: 0;
        padding: 0;
        transition: transform .14s;
      }
      .mfv-color-dot.active {
        border-color: #fff;
        transform: scale(1.22);
        box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.45);
      }
      .mfv-page-wrap {
        position: relative;
        flex-shrink: 0;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.38);
        background: #fff;
      }
      .mfv-anno-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 3;
      }

      /* ===== MUC_PDF_STUDIO_V1011: Obsidian Charcoal UI + Thumbnails Sidebar + Size Controls ===== */
      #muc-file-viewer-modal { background: rgba(18, 19, 22, 0.98) !important; }
      #muc-file-viewer-modal .mfv-top-header {
        background: #1e1f22 !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
      }
      #muc-file-viewer-modal #mfv-body { background: #2b2d31 !important; }
      .mfv-main-split {
        order: 1;
        flex: 1;
        min-height: 0;
        display: flex;
        width: 100%;
        overflow: hidden;
        position: relative;
      }
      #mfv-thumbs-rail {
        width: 178px;
        flex-shrink: 0;
        background: #18191c;
        border-right: 1px solid rgba(255, 255, 255, 0.08);
        overflow-y: auto;
        overflow-x: hidden;
        padding: 14px 12px 24px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        user-select: none;
      }
      #mfv-thumbs-rail.hidden { display: none !important; }
      #mfv-thumbs-rail::-webkit-scrollbar,
      #mfv-pages::-webkit-scrollbar { width: 8px; height: 8px; }
      #mfv-thumbs-rail::-webkit-scrollbar-track,
      #mfv-pages::-webkit-scrollbar-track { background: transparent; }
      #mfv-thumbs-rail::-webkit-scrollbar-thumb,
      #mfv-pages::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.16); border-radius: 999px; }
      #mfv-thumbs-rail::-webkit-scrollbar-thumb:hover,
      #mfv-pages::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.28); }
      .mfv-thumb-item {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        background: transparent;
        border: none;
        padding: 4px;
        cursor: pointer;
        color: #9ca3af;
        font-family: inherit;
        transition: color 0.14s ease;
      }
      .mfv-thumb-item:hover { color: #f3f4f6; }
      .mfv-thumb-box {
        width: 118px;
        min-height: 82px;
        background: #ffffff;
        border-radius: 5px;
        overflow: hidden;
        border: 2.5px solid transparent;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.42);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.14s ease;
      }
      .mfv-thumb-item:hover .mfv-thumb-box {
        border-color: rgba(147, 197, 253, 0.55);
        transform: translateY(-1px);
      }
      .mfv-thumb-item.active .mfv-thumb-box {
        border-color: #60a5fa;
        box-shadow: 0 0 0 3px rgba(96, 165, 250, 0.28), 0 6px 16px rgba(0, 0, 0, 0.45);
      }
      .mfv-thumb-item.active { color: #ffffff; font-weight: 800; }
      .mfv-thumb-box canvas { width: 100%; height: auto; display: block; }
      .mfv-thumb-num { font-size: 11.5px; font-weight: 700; line-height: 1; }

      .mfv-zoom-bar {
        background: #1e1f22 !important;
        border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
        padding: 7px 14px calc(7px + env(safe-area-inset-bottom, 0px)) !important;
      }
      .mfv-anno-bar {
        background: #18191c !important;
        border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
        padding: 8px 14px 8px !important;
      }
      .mfv-tool-btn {
        background: rgba(255, 255, 255, 0.06) !important;
        color: #e5e7eb !important;
        border: 1px solid rgba(255, 255, 255, 0.1) !important;
        border-radius: 9px !important;
        padding: 6px 11px !important;
      }
      .mfv-tool-btn:hover { background: rgba(255, 255, 255, 0.12) !important; }
      .mfv-tool-btn.active {
        background: #981829 !important;
        border-color: rgba(248, 113, 113, 0.65) !important;
        color: #ffffff !important;
      }
      .mfv-page-jump-wrap {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        padding: 2px 8px;
        font-size: 12px;
        font-weight: 700;
        color: #cbd5e1;
      }
      #mfv-page-input {
        width: 38px;
        text-align: center;
        background: rgba(0, 0, 0, 0.35);
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 5px;
        padding: 2px 4px;
        font-size: 12px;
        font-weight: 800;
        font-family: inherit;
        outline: none;
      }
      #mfv-page-input:focus { border-color: #60a5fa; }
      .mfv-divider {
        width: 1px;
        height: 20px;
        background: rgba(255, 255, 255, 0.12);
        margin: 0 3px;
        flex-shrink: 0;
      }
      .mfv-size-group {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 999px;
        padding: 3px 7px;
      }
      .mfv-size-lbl {
        font-size: 11px;
        font-weight: 700;
        color: #9ca3af;
        margin-inline-end: 2px;
      }
      .mfv-size-btn {
        min-width: 26px;
        height: 24px;
        padding: 0 6px;
        border-radius: 999px;
        border: 1px solid transparent;
        background: transparent;
        color: #d1d5db;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 11px;
        font-weight: 800;
        font-family: inherit;
        transition: all 0.14s ease;
      }
      .mfv-size-btn:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }
      .mfv-size-btn.active {
        background: #981829;
        border-color: rgba(248, 113, 113, 0.55);
        color: #ffffff;
      }
      .mfv-stroke-dot {
        border-radius: 50%;
        background: currentColor;
        display: inline-block;
      }
      #mfv-pages { background: #2b2d31 !important; }
      .mfv-page-wrap {
        border-radius: 4px !important;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.48) !important;
      }

      /* ===== MUC_PDF_NO_DOUBLE_SCROLL_V1012: Lock outer page scrollbar while PDF Viewer is open ===== */
      html.mfv-body-lock,
      body.mfv-body-lock {
        overflow: hidden !important;
        height: 100% !important;
        overscroll-behavior: none !important;
      }
      #muc-file-viewer-modal {
        width: 100vw !important;
        height: 100dvh !important;
        overflow: hidden !important;
      }

      @media (max-width: 899px) {
        .mfv-desktop-only { display: none !important; }
        #mfv-thumbs-rail { display: none !important; }
      }

    `;
    document.head.appendChild(st);
  }

  function promptTextNoteModal(initialText, onSave, onDelete) {
    const prev = document.getElementById("mfv-text-modal");
    if (prev) prev.remove();
    const en = isEn();
    const ov = document.createElement("div");
    ov.id = "mfv-text-modal";
    ov.style.cssText =
      "position:fixed;inset:0;z-index:100020;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;";
    ov.innerHTML = `
      <div style="background:#0f172a;color:#f8fafc;border:1px solid rgba(255,255,255,0.16);border-radius:16px;max-width:380px;width:100%;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,0.5);direction:${en ? "ltr" : "rtl"};">
        <div style="font-size:15px;font-weight:800;margin-bottom:10px;">${en ? "✍️ Add Study Note on Page" : "✍️ كتابة ملاحظة / نص على الصفحة"}</div>
        <textarea id="mfv-tm-inp" rows="3" placeholder="${en ? "Type your note here..." : "اكتب الملاحظة أو التعليق هنا..."}" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1.5px solid #334155;background:#1e293b;color:#fff;font-family:inherit;font-size:14px;resize:vertical;outline:none;">${String(initialText || "").replace(/</g, "&lt;")}</textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap;">
          <div>
            ${onDelete ? `<button id="mfv-tm-del" type="button" style="background:#7f1d1d;color:#fecaca;border:none;padding:8px 12px;border-radius:9px;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit;">🗑️ ${en ? "Delete" : "حذف"}</button>` : ""}
          </div>
          <div style="display:flex;gap:8px;">
            <button id="mfv-tm-cancel" type="button" style="background:#334155;color:#e2e8f0;border:none;padding:8px 14px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;">${en ? "Cancel" : "إلغاء"}</button>
            <button id="mfv-tm-ok" type="button" style="background:#16a34a;color:#fff;border:none;padding:8px 16px;border-radius:9px;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit;">💾 ${en ? "Save" : "حفظ"}</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    const inp = ov.querySelector("#mfv-tm-inp");
    setTimeout(() => inp.focus(), 40);
    const close = () => ov.remove();
    ov.querySelector("#mfv-tm-cancel").onclick = close;
    ov.onclick = (e) => { if (e.target === ov) close(); };
    const delBtn = ov.querySelector("#mfv-tm-del");
    if (delBtn && onDelete) delBtn.onclick = () => { close(); onDelete(); };
    ov.querySelector("#mfv-tm-ok").onclick = () => {
      const val = inp.value.trim();
      close();
      if (val) onSave(val);
    };
  }

  async function renderInteractivePdf(arrayBuffer, bodyEl, modalEl, proxyUrl, openToolsByDefault) {
    const pdfjsLib = await loadPdfJs();
    const pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer.slice(0)),
      cMapUrl: CMAP_URL,
      cMapPacked: true,
      standardFontDataUrl: STD_FONT_URL,
      useSystemFonts: false,
      isEvalSupported: false
    }).promise;

    const en = isEn();
    let zoom = 1.0;
    const MIN_ZOOM = 1.0;
    const MAX_ZOOM = 3.5;
    let renderToken = 0;
    let sharpenTimer = null;

    // Study Annotation State (persisted per file in localStorage)
    const annotations = loadAnnotations(proxyUrl); // { [pageNum]: [item, ...] }
    const historyStack = []; // for Undo
    const peekedIds = new Set(); // toggled-open hide boxes during study
    let revealAllHidden = false;

    // Saved User Preferences (Pen/HL/Text sizes + Desktop Layout Mode)
    const PREFS_KEY = "muc_pdf_studio_prefs_v1";
    let savedPrefs = {};
    try { savedPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") || {}; } catch {}
    const savePrefs = () => {
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify({
          penWidth, hlWidth, textSize, layoutMode, sidebarOpen
        }));
      } catch {}
    };

    let activeTool = "pan"; // pan | highlight | pen | text | hide | eraser
    let penColor = "#dc2626";
    let hlColor = "#fde047";
    let hideColor = "#0f172a";
    let penWidth = Number(savedPrefs.penWidth) || 0.0034;   // Fine default instead of thick!
    let hlWidth = Number(savedPrefs.hlWidth) || 0.030;
    let textSize = Number(savedPrefs.textSize) || 0.030;
    let toolsBarOpen = Boolean(openToolsByDefault);

    // Desktop 2 Layout Modes: "centered" (Sidebar + Centered like Chrome/Edge) | "full" (Full Width Focus)
    const isDesk = !isMobileDevice();
    let layoutMode = isDesk ? (savedPrefs.layoutMode === "full" ? "full" : "centered") : "full";
    let sidebarOpen = isDesk ? (savedPrefs.sidebarOpen !== undefined ? Boolean(savedPrefs.sidebarOpen) : (layoutMode === "centered")) : false;
    let currentPageNum = 1;

    const PEN_COLORS = ["#dc2626", "#2563eb", "#0f172a", "#16a34a", "#9333ea", "#ea580c"];
    const HL_COLORS = ["#fde047", "#4ade80", "#f472b6", "#38bdf8", "#fb923c"];
    const HIDE_COLORS = ["#0f172a", "#7f1d1d", "#1e3a8a", "#14532d"];

    const PEN_SIZES = [
      { v: 0.0020, dot: 4, lbl: en ? "XS" : "رفيع جداً" },
      { v: 0.0034, dot: 7, lbl: en ? "S" : "رفيع" },
      { v: 0.0054, dot: 10, lbl: en ? "M" : "متوسط" },
      { v: 0.0085, dot: 13, lbl: en ? "L" : "عريض" }
    ];
    const HL_SIZES = [
      { v: 0.018, dot: 6, lbl: en ? "S" : "رفيع" },
      { v: 0.030, dot: 9, lbl: en ? "M" : "متوسط" },
      { v: 0.046, dot: 13, lbl: en ? "L" : "عريض" }
    ];
    const TEXT_SIZES = [
      { v: 0.020, lbl: "S" },
      { v: 0.030, lbl: "M" },
      { v: 0.042, lbl: "L" },
      { v: 0.056, lbl: "XL" }
    ];

    bodyEl.innerHTML = `
      <div class="mfv-pdf-root">
        <button id="mfv-dock-restore" type="button" class="mfv-dock-restore">✏️ ${en ? "Tools & Exit" : "الأدوات والخروج"}</button>

        <!-- Bottom Studio Controls Bar (Desktop Layout Modes + Page Jump + Zoom + Study Toggle) -->
        <div class="mfv-zoom-bar" style="display:flex;align-items:center;justify-content:space-between;gap:8px;color:#e5e7eb;font-size:12px;font-weight:700;user-select:none;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button id="mfv-toggle-thumbs" type="button" class="mfv-tool-btn mfv-desktop-only ${sidebarOpen ? "active" : ""}" title="${en ? "Toggle Page Thumbnails Sidebar" : "إظهار / إخفاء شريط الصفحات الجانبي"}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
              <span>${en ? "Pages" : "الصفحات"}</span>
            </button>
            <button id="mfv-layout-mode" type="button" class="mfv-tool-btn mfv-desktop-only" title="${en ? "Switch Centered / Full-Width View" : "تبديل بين وضع التوسيط ووضع ملء الشاشة"}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
              <span id="mfv-layout-lbl">${layoutMode === "full" ? (en ? "Centered View" : "وضع التوسيط") : (en ? "Full Width" : "ملء العرض")}</span>
            </button>
            <span class="mfv-divider mfv-desktop-only"></span>
            <div class="mfv-page-jump-wrap" dir="ltr" title="${en ? "Jump to page" : "الانتقال لصفحة محددة"}">
              <input id="mfv-page-input" type="number" min="1" max="${pdf.numPages}" value="1" />
              <span>/ ${pdf.numPages}</span>
            </div>
            <span class="mfv-divider"></span>
            <button id="mfv-zout" type="button" class="mfv-tool-btn" style="padding:4px 10px !important;font-size:15px;">−</button>
            <button id="mfv-zreset" type="button" class="mfv-tool-btn" title="100%" style="min-width:56px;justify-content:center;">
              <span id="mfv-page-info">100%</span>
            </button>
            <button id="mfv-zin" type="button" class="mfv-tool-btn" style="padding:4px 10px !important;font-size:15px;">+</button>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button id="mfv-fs-exit-btm" type="button" class="mfv-tool-btn mfv-fs-only" style="background:rgba(239,68,68,0.24) !important;border-color:rgba(248,113,113,0.45) !important;color:#fecaca !important;">✕ ${en ? "Exit" : "خروج"}</button>
            <button id="mfv-fs-rot-btm" type="button" class="mfv-tool-btn mfv-fs-only" title="${en ? "Rotate" : "بالعرض"}">↻</button>
            <button id="mfv-dock-hide-btm" type="button" class="mfv-tool-btn mfv-fs-only" title="${en ? "Minimize" : "إخفاء الشريط"}">⌄</button>
            <button id="mfv-toggle-tools" type="button" class="mfv-tool-btn ${toolsBarOpen ? "active" : ""}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              <span>${en ? "Study Tools" : "قلم وتظليل"}</span>
            </button>
            <button id="mfv-peek-all" type="button" class="mfv-tool-btn" title="${en ? "Reveal / Hide" : "كشف / إخفاء"}" style="display:none;">👁</button>
          </div>
        </div>

        <!-- Collapsible Study & Annotation Toolbar (Clean Icons + Colors + Stroke/Font Size!) -->
        <div id="mfv-anno-bar" class="mfv-anno-bar" style="display:${toolsBarOpen ? "flex" : "none"};flex-direction:column;gap:8px;user-select:none;">
          <div style="display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:1px;">
            <button type="button" class="mfv-tool-btn active" data-tool="pan">🖐 ${en ? "Read" : "قراءة"}</button>
            <button type="button" class="mfv-tool-btn" data-tool="highlight">🖍️ ${en ? "Highlight" : "هايلايت"}</button>
            <button type="button" class="mfv-tool-btn" data-tool="pen">✏️ ${en ? "Pen" : "قلم"}</button>
            <button type="button" class="mfv-tool-btn" data-tool="text">🔤 ${en ? "Text" : "نص"}</button>
            <button type="button" class="mfv-tool-btn" data-tool="hide">🙈 ${en ? "Hide Box" : "إخفاء للحفظ"}</button>
            <button type="button" class="mfv-tool-btn" data-tool="eraser">🧹 ${en ? "Erase" : "ممحاة"}</button>
            <span class="mfv-divider"></span>
            <button id="mfv-undo" type="button" class="mfv-tool-btn">↩️ ${en ? "Undo" : "تراجع"}</button>
            <button id="mfv-clear-all" type="button" class="mfv-tool-btn" style="color:#fca5a5 !important;">🗑️ ${en ? "Clear" : "مسح"}</button>
          </div>
          <div id="mfv-tool-sub" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:11.5px;color:#9ca3af;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <div id="mfv-colors" style="display:flex;align-items:center;gap:7px;"></div>
              <div id="mfv-sizes" style="display:none;align-items:center;gap:5px;"></div>
            </div>
            <div id="mfv-hint" style="font-weight:600;"></div>
          </div>
        </div>

        <!-- Main Split Workspace: Left Page Thumbnails Sidebar + PDF Viewport -->
        <div class="mfv-main-split" dir="ltr">
          <aside id="mfv-thumbs-rail" class="${sidebarOpen ? "" : "hidden"}"></aside>
          <div id="mfv-pages" dir="ltr" style="flex:1;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;padding:0;overscroll-behavior:contain;">
            <div id="mfv-stage" dir="ltr" style="display:flex;flex-direction:column;align-items:center;margin:0 auto;transform-origin:0 0;will-change:transform;box-sizing:border-box;"></div>
          </div>
        </div>
      </div>
    `;

    const thumbsRail = bodyEl.querySelector("#mfv-thumbs-rail");
    const scroller = bodyEl.querySelector("#mfv-pages");
    const stage = bodyEl.querySelector("#mfv-stage");
    const infoEl = bodyEl.querySelector("#mfv-page-info");
    const pageInput = bodyEl.querySelector("#mfv-page-input");
    const toggleThumbsBtn = bodyEl.querySelector("#mfv-toggle-thumbs");
    const layoutModeBtn = bodyEl.querySelector("#mfv-layout-mode");
    const layoutLbl = bodyEl.querySelector("#mfv-layout-lbl");
    const annoBar = bodyEl.querySelector("#mfv-anno-bar");
    const toggleToolsBtn = bodyEl.querySelector("#mfv-toggle-tools");
    const peekAllBtn = bodyEl.querySelector("#mfv-peek-all");
    const colorsWrap = bodyEl.querySelector("#mfv-colors");
    const sizesWrap = bodyEl.querySelector("#mfv-sizes");
    const hintEl = bodyEl.querySelector("#mfv-hint");
    const fsPeekBtn = modalEl.querySelector("#mfv-fs-peek");

    const computeTargetVpWidth = () => {
      const w = scroller.clientWidth || (isRotatedCss() ? window.innerHeight : window.innerWidth);
      if (isMobileDevice()) return Math.max(296, Math.min(w, 860));
      if (layoutMode === "full") return Math.max(760, w - 26);
      return Math.max(520, Math.min(w - 36, 860));
    };

    let baseViewportW = computeTargetVpWidth();
    const basePageW = baseViewportW - 16;
    const BASE_PAD_TOP = 16;
    const BASE_GAP = 16;

    const pageEntries = [];
    const thumbButtons = [];
    const frag = document.createDocumentFragment();
    const thumbFrag = document.createDocumentFragment();

    for (let num = 1; num <= pdf.numPages; num++) {
      const page = await pdf.getPage(num);
      const vp1 = page.getViewport({ scale: 1 });
      const fitScale1 = basePageW / vp1.width;
      const baseW = vp1.width * fitScale1;
      const baseH = vp1.height * fitScale1;

      const wrap = document.createElement("div");
      wrap.className = "mfv-page-wrap";
      wrap.dataset.page = String(num);

      const pdfCanvas = document.createElement("canvas");
      pdfCanvas.dir = "ltr";
      pdfCanvas.style.display = "block";
      pdfCanvas.style.width = "100%";
      pdfCanvas.style.height = "100%";

      const annoCanvas = document.createElement("canvas");
      annoCanvas.className = "mfv-anno-canvas";
      annoCanvas.dir = "ltr";

      wrap.appendChild(pdfCanvas);
      wrap.appendChild(annoCanvas);
      frag.appendChild(wrap);

      // Build lightweight thumbnail slot (rendered lazily when visible in sidebar!)
      const tBtn = document.createElement("button");
      tBtn.type = "button";
      tBtn.className = "mfv-thumb-item" + (num === 1 ? " active" : "");
      tBtn.dataset.page = String(num);
      tBtn.innerHTML = `<div class="mfv-thumb-box"><canvas></canvas></div><span class="mfv-thumb-num">${num}</span>`;
      const tCanvas = tBtn.querySelector("canvas");
      tBtn.onclick = () => jumpToPage(num);
      thumbFrag.appendChild(tBtn);
      thumbButtons.push(tBtn);

      pageEntries.push({
        num,
        page,
        fitScale1,
        baseW,
        baseH,
        wrap,
        canvas: pdfCanvas,
        annoCanvas,
        thumbBtn: tBtn,
        thumbCanvas: tCanvas,
        thumbRendered: false,
        renderedZoom: 0
      });
    }
    stage.appendChild(frag);
    if (thumbsRail) thumbsRail.appendChild(thumbFrag);

    function setActivePageUI(num, scrollThumb = false) {
      if (num === currentPageNum) return;
      currentPageNum = num;
      if (pageInput && document.activeElement !== pageInput) pageInput.value = String(num);
      for (const tb of thumbButtons) {
        const isAct = Number(tb.dataset.page) === num;
        tb.classList.toggle("active", isAct);
        if (isAct && scrollThumb && sidebarOpen) {
          tb.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      }
    }

    function jumpToPage(num) {
      const clamped = Math.max(1, Math.min(pdf.numPages, Number(num) || 1));
      const target = pageEntries[clamped - 1];
      if (!target) return;
      scroller.scrollTo({ top: Math.max(0, target.wrap.offsetTop - 12), behavior: "smooth" });
      setActivePageUI(clamped, true);
      scheduleSharpen(140);
    }

    async function renderThumb(entry) {
      if (!entry || entry.thumbRendered || !entry.thumbCanvas) return;
      entry.thumbRendered = true;
      try {
        const vp1 = entry.page.getViewport({ scale: 1 });
        const sc = 136 / Math.max(1, vp1.width);
        const vp = entry.page.getViewport({ scale: sc });
        const c = entry.thumbCanvas;
        c.width = Math.max(1, Math.floor(vp.width));
        c.height = Math.max(1, Math.floor(vp.height));
        const ctx = c.getContext("2d");
        ctx.direction = "ltr";
        await entry.page.render({ canvasContext: ctx, viewport: vp }).promise;
      } catch {
        entry.thumbRendered = false;
      }
    }

    let thumbObs = null;
    function setupThumbObserver() {
      if (thumbObs) thumbObs.disconnect();
      if (!thumbsRail || !sidebarOpen || typeof IntersectionObserver === "undefined") return;
      thumbObs = new IntersectionObserver((ents) => {
        for (const e of ents) {
          if (e.isIntersecting) {
            const pNum = Number(e.target.dataset.page);
            const entry = pageEntries[pNum - 1];
            if (entry) renderThumb(entry);
          }
        }
      }, { root: thumbsRail, rootMargin: "220px 0px" });
      for (const tb of thumbButtons) thumbObs.observe(tb);
    }
    setupThumbObserver();

    let scrollSyncRaf = 0;
    scroller.addEventListener("scroll", () => {
      if (scrollSyncRaf) return;
      scrollSyncRaf = requestAnimationFrame(() => {
        scrollSyncRaf = 0;
        const midY = scroller.scrollTop + scroller.clientHeight * 0.35;
        let best = 1;
        for (const item of pageEntries) {
          if (item.wrap.offsetTop <= midY) best = item.num;
          else break;
        }
        setActivePageUI(best, true);
        scheduleSharpen(75);
      });
    }, { passive: true });

    if (pageInput) {
      pageInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); jumpToPage(pageInput.value); pageInput.blur(); }
      });
      pageInput.addEventListener("change", () => jumpToPage(pageInput.value));
    }

    if (toggleThumbsBtn) {
      toggleThumbsBtn.onclick = () => {
        sidebarOpen = !sidebarOpen;
        thumbsRail.classList.toggle("hidden", !sidebarOpen);
        toggleThumbsBtn.classList.toggle("active", sidebarOpen);
        savePrefs();
        if (sidebarOpen) setupThumbObserver();
        setTimeout(() => modalEl.__mucRefit && modalEl.__mucRefit(true), 40);
      };
    }

    if (layoutModeBtn) {
      layoutModeBtn.onclick = () => {
        layoutMode = layoutMode === "full" ? "centered" : "full";
        if (layoutMode === "full") {
          sidebarOpen = false;
          thumbsRail.classList.add("hidden");
          if (toggleThumbsBtn) toggleThumbsBtn.classList.remove("active");
        } else {
          sidebarOpen = true;
          thumbsRail.classList.remove("hidden");
          if (toggleThumbsBtn) toggleThumbsBtn.classList.add("active");
          setupThumbObserver();
        }
        if (layoutLbl) layoutLbl.textContent = layoutMode === "full" ? (en ? "Centered View" : "وضع التوسيط") : (en ? "Full Width" : "ملء العرض");
        savePrefs();
        setTimeout(() => modalEl.__mucRefit && modalEl.__mucRefit(true), 40);
      };
    }

    function countHideBoxes() {
      let c = 0;
      for (const arr of Object.values(annotations)) {
        if (!Array.isArray(arr)) continue;
        for (const it of arr) if (it.type === "hide") c++;
      }
      return c;
    }

    function syncPeekButtons() {
      const hasHide = countHideBoxes() > 0;
      if (peekAllBtn) {
        peekAllBtn.style.display = hasHide ? "inline-flex" : "none";
        peekAllBtn.classList.toggle("active", revealAllHidden);
        peekAllBtn.textContent = revealAllHidden
          ? (en ? "🙈 Re-hide All" : "🙈 إخفاء الكل")
          : (en ? "👁 Reveal All" : "👁 كشف المخفي");
      }
      if (fsPeekBtn) {
        fsPeekBtn.style.display = hasHide ? "inline-flex" : "none";
        fsPeekBtn.textContent = revealAllHidden ? (en ? "🙈 Hide" : "🙈 إخفاء") : (en ? "👁 Reveal" : "👁 كشف");
      }
    }

    function drawSingleItem(ctx, it, w, h) {
      ctx.save();
      if (it.type === "pen" || it.type === "highlight") {
        const pts = it.pts || [];
        if (pts.length > 0) {
          ctx.beginPath();
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.strokeStyle = it.color || "#dc2626";
          ctx.globalAlpha = it.type === "highlight" ? 0.34 : 0.95;
          ctx.lineWidth = (it.width || (it.type === "highlight" ? 0.032 : 0.0045)) * w;
          ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i][0] * w, pts[i][1] * h);
          }
          if (pts.length === 1) ctx.lineTo(pts[0][0] * w + 0.5, pts[0][1] * h + 0.5);
          ctx.stroke();
        }
      } else if (it.type === "hide") {
        const rx = Math.min(it.x1, it.x2) * w;
        const ry = Math.min(it.y1, it.y2) * h;
        const rw = Math.abs(it.x2 - it.x1) * w;
        const rh = Math.abs(it.y2 - it.y1) * h;
        const isPeeked = revealAllHidden || peekedIds.has(it.id);

        const rad = Math.min(8, rw / 4, rh / 4);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(rx, ry, rw, rh, rad);
        else ctx.rect(rx, ry, rw, rh);

        if (isPeeked) {
          // Subtle faint ghost trace ("أثر خفيف") — text underneath stays 100% crisp & readable
          ctx.fillStyle = "rgba(245, 158, 11, 0.07)";
          ctx.fill();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = "rgba(245, 158, 11, 0.62)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else {
          ctx.fillStyle = it.color || "#0f172a";
          ctx.globalAlpha = 0.97;
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.35)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
          if (rw > 42 && rh > 16) {
            ctx.fillStyle = "rgba(255,255,255,0.82)";
            ctx.font = `700 ${Math.max(10, Math.min(13, Math.floor(rh * 0.48)))}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(en ? "Tap to peek" : "اضغط للكشف", rx + rw / 2, ry + rh / 2);
          }
        }
      } else if (it.type === "text") {
        const tx = it.x * w;
        const ty = it.y * h;
        const fontSize = Math.max(12, Math.round((it.size || 0.036) * w));
        ctx.font = `700 ${fontSize}px "IBM Plex Sans Arabic", sans-serif`;
        const lines = String(it.text || "").split("\n");
        let maxW = 0;
        lines.forEach((ln) => { maxW = Math.max(maxW, ctx.measureText(ln).width); });
        const padX = 8;
        const padY = 5;
        const lineH = fontSize * 1.35;
        const boxW = maxW + padX * 2;
        const boxH = lines.length * lineH + padY * 2;

        ctx.fillStyle = "rgba(255, 251, 235, 0.94)";
        ctx.strokeStyle = it.color || "#dc2626";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(tx - boxW / 2, ty - boxH / 2, boxW, boxH, 7);
        else ctx.rect(tx - boxW / 2, ty - boxH / 2, boxW, boxH);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = it.color || "#dc2626";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, tx, ty - boxH / 2 + padY + lineH * (idx + 0.5));
        });
      }
      ctx.restore();
    }

    function drawAnnotationsForPage(entry, draftItem) {
      const list = annotations[entry.num] || [];
      const c = entry.annoCanvas;
      if (list.length === 0 && !draftItem) {
        if (c.width !== 1 || c.height !== 1) {
          c.width = 1;
          c.height = 1;
        }
        return;
      }
      const w = Math.max(1, Math.round(entry.baseW * zoom));
      const h = Math.max(1, Math.round(entry.baseH * zoom));
      const dpr = Math.min(window.devicePixelRatio || 1.5, 1.75, 2048 / Math.max(1, w, h));
      const targetPW = Math.max(1, Math.floor(w * dpr));
      const targetPH = Math.max(1, Math.floor(h * dpr));
      if (c.width !== targetPW || c.height !== targetPH) {
        c.width = targetPW;
        c.height = targetPH;
      }
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      for (const it of list) drawSingleItem(ctx, it, w, h);
      if (draftItem) drawSingleItem(ctx, draftItem, w, h);
    }

    function redrawAllAnnotations() {
      for (const entry of pageEntries) drawAnnotationsForPage(entry, null);
      syncPeekButtons();
    }

    function applyLayoutForZoom(z) {
      stage.style.width = Math.round(baseViewportW * z) + "px";
      stage.style.paddingTop = Math.round(BASE_PAD_TOP * z) + "px";
      stage.style.paddingBottom = Math.round(36 * z) + "px";
      stage.style.gap = Math.round(BASE_GAP * z) + "px";
      for (const item of pageEntries) {
        const w = Math.round(item.baseW * z) + "px";
        const h = Math.round(item.baseH * z) + "px";
        item.wrap.style.width = w;
        item.wrap.style.height = h;
      }
      redrawAllAnnotations();
    }

    async function sharpenPages(targetZoom) {
      const myToken = ++renderToken;
      const baseDpr = Math.min(window.devicePixelRatio || 1.5, 1.75);
      const viewH = Math.max(400, scroller.clientHeight || window.innerHeight);
      const vTop = scroller.scrollTop - viewH * 1.1;
      const vBot = scroller.scrollTop + viewH * 2.1;
      const keepTop = scroller.scrollTop - viewH * 5.5;
      const keepBot = scroller.scrollTop + viewH * 6.5;

      const visibleItems = [];
      for (const item of pageEntries) {
        const top = item.wrap.offsetTop;
        const bot = top + item.wrap.offsetHeight;
        if (bot >= vTop && top <= vBot) {
          visibleItems.push(item);
        } else if ((bot < keepTop || top > keepBot) && item.renderedZoom > 0) {
          item.canvas.width = 1;
          item.canvas.height = 1;
          item.renderedZoom = 0;
        }
      }

      const centerY = scroller.scrollTop + viewH * 0.5;
      visibleItems.sort((a, b) => {
        const da = Math.abs((a.wrap.offsetTop + a.wrap.offsetHeight * 0.5) - centerY);
        const db = Math.abs((b.wrap.offsetTop + b.wrap.offsetHeight * 0.5) - centerY);
        return da - db;
      });

      for (const item of visibleItems) {
        if (myToken !== renderToken) return;
        if (Math.abs(item.renderedZoom - targetZoom) < 0.04) continue;

        const viewport = item.page.getViewport({ scale: item.fitScale1 * targetZoom });
        const safeDpr = Math.min(baseDpr, 2400 / Math.max(1, viewport.width, viewport.height));
        const pixelW = Math.max(1, Math.floor(viewport.width * safeDpr));
        const pixelH = Math.max(1, Math.floor(viewport.height * safeDpr));

        const off = document.createElement("canvas");
        off.width = pixelW;
        off.height = pixelH;
        const offCtx = off.getContext("2d");
        offCtx.direction = "ltr";
        offCtx.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);

        await item.page.render({ canvasContext: offCtx, viewport }).promise;
        if (myToken !== renderToken) return;

        item.canvas.width = pixelW;
        item.canvas.height = pixelH;
        const liveCtx = item.canvas.getContext("2d");
        liveCtx.drawImage(off, 0, 0);
        item.renderedZoom = targetZoom;

        await new Promise((r) => requestAnimationFrame(r));
      }
      if (myToken === renderToken && infoEl) {
        infoEl.textContent = `${Math.round(zoom * 100)}%`;
      }
    }

    function scheduleSharpen(delayMs) {
      if (sharpenTimer) clearTimeout(sharpenTimer);
      sharpenTimer = setTimeout(() => sharpenPages(zoom), delayMs);
    }

    function commitZoomAtPoint(nextZoom, vx, vy, anchorContentX, anchorContentY) {
      const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +nextZoom.toFixed(3)));
      const ratio = clamped / zoom;
      const cx = anchorContentX !== undefined ? anchorContentX : (scroller.scrollLeft + vx);
      const cy = anchorContentY !== undefined ? anchorContentY : (scroller.scrollTop + vy);

      zoom = clamped;
      stage.style.transform = "";
      applyLayoutForZoom(zoom);

      scroller.scrollLeft = Math.max(0, Math.round(cx * ratio - vx));
      scroller.scrollTop = Math.max(0, Math.round(cy * ratio - vy));
      infoEl.textContent = `${Math.round(zoom * 100)}%`;
      scheduleSharpen(120);
    }

    // ===== Toolbar & Color Picker UI =====
    function updateToolUI() {
      annoBar.querySelectorAll("[data-tool]").forEach((b) => {
        b.classList.toggle("active", b.dataset.tool === activeTool);
      });
      scroller.style.touchAction = activeTool === "pan" ? "pan-x pan-y" : "none";
      scroller.style.cursor = activeTool === "pan" ? "default" : (activeTool === "text" ? "text" : "crosshair");

      let palette = [];
      let curCol = "";
      let onPick = null;
      let hint = "";

      if (activeTool === "pan") {
        hint = en ? "Scroll & pinch-zoom · Tap any Hide Box to peek" : "تصفح وتكبير بالصباعين · اضغط على أي مربع إخفاء لكشفه";
      } else if (activeTool === "highlight") {
        palette = HL_COLORS; curCol = hlColor; onPick = (c) => { hlColor = c; updateToolUI(); };
        hint = en ? "Drag over text to highlight" : "اسحب فوق السطر لعمل هايلايت شفاف";
      } else if (activeTool === "pen") {
        palette = PEN_COLORS; curCol = penColor; onPick = (c) => { penColor = c; updateToolUI(); };
        hint = en ? "Draw or write freely on the page" : "اكتب أو ارسم بحرية على الصفحة";
      } else if (activeTool === "text") {
        palette = PEN_COLORS; curCol = penColor; onPick = (c) => { penColor = c; updateToolUI(); };
        hint = en ? "Tap anywhere on a page to place a text note" : "اضغط في أي مكان بالصفحة لكتابة ملاحظة نصية";
      } else if (activeTool === "hide") {
        palette = HIDE_COLORS; curCol = hideColor; onPick = (c) => { hideColor = c; updateToolUI(); };
        hint = en ? "Drag to hide text · Tap any box or tap Hide again to peek/re-hide" : "اسحب مربعاً لإخفاء النص · اضغط على المربع أو على زر الإخفاء مجدداً للكشف بأثر خفيف/الإخفاء";
      } else if (activeTool === "eraser") {
        hint = en ? "Tap or drag over any mark/box to erase it" : "اضغط أو امسح فوق أي تظليل أو خط أو مربع لحذفه";
      }

      colorsWrap.innerHTML = "";
      palette.forEach((col) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "mfv-color-dot" + (col === curCol ? " active" : "");
        dot.style.background = col;
        dot.onclick = () => onPick(col);
        colorsWrap.appendChild(dot);
      });

      if (sizesWrap) {
        sizesWrap.innerHTML = "";
        let sizeOpts = null;
        let curSizeVal = 0;
        let onSizePick = null;
        let sizeTitle = "";
        if (activeTool === "pen") {
          sizeOpts = PEN_SIZES; curSizeVal = penWidth; sizeTitle = en ? "Stroke:" : "سمك القلم:";
          onSizePick = (v) => { penWidth = v; savePrefs(); updateToolUI(); };
        } else if (activeTool === "highlight") {
          sizeOpts = HL_SIZES; curSizeVal = hlWidth; sizeTitle = en ? "Width:" : "العرض:";
          onSizePick = (v) => { hlWidth = v; savePrefs(); updateToolUI(); };
        } else if (activeTool === "text") {
          sizeOpts = TEXT_SIZES; curSizeVal = textSize; sizeTitle = en ? "Font:" : "حجم الخط:";
          onSizePick = (v) => { textSize = v; savePrefs(); updateToolUI(); };
        }

        if (sizeOpts) {
          sizesWrap.style.display = "inline-flex";
          const grp = document.createElement("div");
          grp.className = "mfv-size-group";
          const lbl = document.createElement("span");
          lbl.className = "mfv-size-lbl";
          lbl.textContent = sizeTitle;
          grp.appendChild(lbl);
          sizeOpts.forEach((opt) => {
            const sb = document.createElement("button");
            sb.type = "button";
            sb.className = "mfv-size-btn" + (Math.abs(opt.v - curSizeVal) < 0.0005 ? " active" : "");
            sb.title = opt.lbl;
            if (opt.dot) {
              sb.innerHTML = `<span class="mfv-stroke-dot" style="width:${opt.dot}px;height:${opt.dot}px;"></span>`;
            } else {
              sb.textContent = opt.lbl;
            }
            sb.onclick = () => onSizePick(opt.v);
            grp.appendChild(sb);
          });
          sizesWrap.appendChild(grp);
        } else {
          sizesWrap.style.display = "none";
        }
      }

      hintEl.textContent = hint;
    }

    toggleToolsBtn.onclick = () => {
      toolsBarOpen = !toolsBarOpen;
      annoBar.style.display = toolsBarOpen ? "flex" : "none";
      toggleToolsBtn.classList.toggle("active", toolsBarOpen);
      if (!toolsBarOpen) {
        activeTool = "pan";
        updateToolUI();
      }
    };

    const toggleRevealAll = () => {
      revealAllHidden = !revealAllHidden;
      if (!revealAllHidden) peekedIds.clear();
      redrawAllAnnotations();
    };
    peekAllBtn.onclick = toggleRevealAll;
    if (fsPeekBtn) fsPeekBtn.onclick = toggleRevealAll;

    annoBar.querySelectorAll("[data-tool]").forEach((b) => {
      b.onclick = () => {
        const nextTool = b.dataset.tool;
        // Pressing Hide Box button again while active toggles Reveal (faint trace) <-> Hide All!
        if (nextTool === "hide" && activeTool === "hide" && countHideBoxes() > 0) {
          toggleRevealAll();
          if (navigator.vibrate) try { navigator.vibrate(9); } catch {}
          return;
        }
        activeTool = nextTool;
        updateToolUI();
      };
    });

    annoBar.querySelector("#mfv-undo").onclick = () => {
      const last = historyStack.pop();
      if (!last) return;
      const list = annotations[last.pageNum];
      if (Array.isArray(list)) {
        const i = list.findIndex((x) => x.id === last.id);
        if (i >= 0) list.splice(i, 1);
      }
      saveAnnotations(proxyUrl, annotations);
      redrawAllAnnotations();
    };

    annoBar.querySelector("#mfv-clear-all").onclick = async () => {
      const ok = window.mucConfirm
        ? await window.mucConfirm({
            title: en ? "Clear All Study Marks?" : "مسح كل التظليلات والملاحظات؟",
            message: en ? "Delete all highlights, notes, and hide boxes on this file?" : "هل تريد مسح كل التظليلات والملاحظات ومربعات الحفظ على هذا الملف؟",
            confirmText: en ? "Clear All" : "مسح الكل",
            danger: true
          })
        : confirm(en ? "Delete all highlights?" : "مسح كل التظليلات؟");
      if (!ok) return;
      Object.keys(annotations).forEach((k) => delete annotations[k]);
      historyStack.length = 0;
      peekedIds.clear();
      saveAnnotations(proxyUrl, annotations);
      redrawAllAnnotations();
    };

    // ===== Helper: Hit-test & Coordinate Conversion on Pages =====
    function isRotatedCss() { return modalEl.classList.contains("mfv-rotated"); }
    function clientToPageNorm(entry, cx, cy) {
      const r = entry.wrap.getBoundingClientRect();
      if (isRotatedCss()) {
        return {
          nx: Math.max(0, Math.min(1, (cy - r.top) / Math.max(1, r.height))),
          ny: Math.max(0, Math.min(1, (r.right - cx) / Math.max(1, r.width)))
        };
      }
      return {
        nx: Math.max(0, Math.min(1, (cx - r.left) / Math.max(1, r.width))),
        ny: Math.max(0, Math.min(1, (cy - r.top) / Math.max(1, r.height)))
      };
    }
    function findEntryAtClient(cx, cy) {
      for (const entry of pageEntries) {
        const r = entry.wrap.getBoundingClientRect();
        if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) {
          const { nx, ny } = clientToPageNorm(entry, cx, cy);
          return { entry, nx, ny };
        }
      }
      return null;
    }

    function hitTestItem(it, nx, ny) {
      if (it.type === "hide") {
        const minX = Math.min(it.x1, it.x2), maxX = Math.max(it.x1, it.x2);
        const minY = Math.min(it.y1, it.y2), maxY = Math.max(it.y1, it.y2);
        return nx >= minX && nx <= maxX && ny >= minY && ny <= maxY;
      }
      if (it.type === "text") {
        return Math.abs(nx - it.x) < 0.14 && Math.abs(ny - it.y) < 0.045;
      }
      if (it.type === "pen" || it.type === "highlight") {
        const tol = it.type === "highlight" ? 0.032 : 0.022;
        for (const pt of it.pts || []) {
          if (Math.hypot(pt[0] - nx, pt[1] - ny) < tol) return true;
        }
      }
      return false;
    }

    function eraseAt(entry, nx, ny) {
      const list = annotations[entry.num];
      if (!Array.isArray(list) || !list.length) return;
      for (let i = list.length - 1; i >= 0; i--) {
        if (hitTestItem(list[i], nx, ny)) {
          list.splice(i, 1);
          saveAnnotations(proxyUrl, annotations);
          drawAnnotationsForPage(entry, null);
          syncPeekButtons();
          return;
        }
      }
    }

    // ===== Unified Pointer Drawing (Mouse + Touch) + Heavy 2-Finger Pinch-Zoom =====
    let activeDraw = null; // { entry, item }
    let pinching = false;
    let pinchCommitted = false;
    let startDist = 1;
    let startZoom = 1;
    let anchorX = 0;
    let anchorY = 0;
    let lastMidX = 0;
    let lastMidY = 0;
    let liveTargetZoom = 1;

    let tapStartX = 0;
    let tapStartY = 0;
    let tapStartTime = 0;
    let tapMoved = false;
    let multiTouchActive = false;
    let prevTapTime = 0;
    let prevTapX = 0;
    let prevTapY = 0;

    function getTouchMetrics(touches) {
      const rect = scroller.getBoundingClientRect();
      const t0 = touches[0], t1 = touches[1];
      const mx = (t0.clientX + t1.clientX) / 2, my = (t0.clientY + t1.clientY) / 2;
      return {
        dist: Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1,
        midX: isRotatedCss() ? (my - rect.top) : (mx - rect.left),
        midY: isRotatedCss() ? (rect.right - mx) : (my - rect.top)
      };
    }

    function beginDrawAt(cx, cy) {
      const hit = findEntryAtClient(cx, cy);
      if (!hit) return;
      const { entry, nx, ny } = hit;

      if (activeTool === "eraser") {
        activeDraw = { entry, erasing: true };
        eraseAt(entry, nx, ny);
        return;
      }

      if (activeTool === "text") {
        const list = annotations[entry.num] || [];
        const existingIdx = list.findIndex((it) => it.type === "text" && hitTestItem(it, nx, ny));
        if (existingIdx >= 0) {
          const ex = list[existingIdx];
          promptTextNoteModal(
            ex.text,
            (val) => {
              ex.text = val;
              ex.color = penColor;
              ex.size = textSize;
              saveAnnotations(proxyUrl, annotations);
              drawAnnotationsForPage(entry, null);
            },
            () => {
              list.splice(existingIdx, 1);
              saveAnnotations(proxyUrl, annotations);
              drawAnnotationsForPage(entry, null);
            }
          );
        } else {
          promptTextNoteModal("", (val) => {
            const id = "t_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
            if (!annotations[entry.num]) annotations[entry.num] = [];
            annotations[entry.num].push({ id, type: "text", x: nx, y: ny, text: val, color: penColor, size: textSize });
            historyStack.push({ pageNum: entry.num, id });
            saveAnnotations(proxyUrl, annotations);
            drawAnnotationsForPage(entry, null);
          });
        }
        return;
      }

      const id = "a_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      if (activeTool === "pen" || activeTool === "highlight") {
        const item = {
          id,
          type: activeTool,
          color: activeTool === "highlight" ? hlColor : penColor,
          width: activeTool === "highlight" ? hlWidth : penWidth,
          pts: [[nx, ny]]
        };
        activeDraw = { entry, item };
        drawAnnotationsForPage(entry, item);
      } else if (activeTool === "hide") {
        const item = { id, type: "hide", color: hideColor, x1: nx, y1: ny, x2: nx, y2: ny };
        activeDraw = { entry, item };
        drawAnnotationsForPage(entry, item);
      }
    }

    function moveDrawAt(cx, cy) {
      if (!activeDraw) return;
      const { entry, item, erasing } = activeDraw;
      const { nx, ny } = clientToPageNorm(entry, cx, cy);

      if (erasing) {
        eraseAt(entry, nx, ny);
        return;
      }
      if (item.type === "pen" || item.type === "highlight") {
        const last = item.pts[item.pts.length - 1];
        if (Math.hypot(nx - last[0], ny - last[1]) > 0.003) {
          item.pts.push([nx, ny]);
          drawAnnotationsForPage(entry, item);
        }
      } else if (item.type === "hide") {
        item.x2 = nx;
        item.y2 = ny;
        drawAnnotationsForPage(entry, item);
      }
    }

    function endDraw() {
      if (!activeDraw) return;
      const { entry, item, erasing } = activeDraw;
      activeDraw = null;
      if (erasing || !item) return;

      if (item.type === "hide") {
        if (Math.abs(item.x2 - item.x1) < 0.02 || Math.abs(item.y2 - item.y1) < 0.012) {
          // Quick tap without dragging while on Hide tool -> toggle existing Hide Box (peek with faint trace <-> re-hide)!
          const list = annotations[entry.num] || [];
          let toggled = false;
          for (let i = list.length - 1; i >= 0; i--) {
            const ex = list[i];
            if (ex.type === "hide" && hitTestItem(ex, item.x1, item.y1)) {
              toggleSingleHideBox(ex.id);
              toggled = true;
              break;
            }
          }
          if (!toggled) drawAnnotationsForPage(entry, null);
          else redrawAllAnnotations();
          return;
        }
      }
      if (!annotations[entry.num]) annotations[entry.num] = [];
      annotations[entry.num].push(item);
      historyStack.push({ pageNum: entry.num, id: item.id });
      saveAnnotations(proxyUrl, annotations);
      drawAnnotationsForPage(entry, null);
      syncPeekButtons();
    }

    function toggleSingleHideBox(boxId) {
      if (revealAllHidden) {
        // Switch from global reveal to per-box state with all OTHER boxes still revealed, and THIS box hidden again
        revealAllHidden = false;
        peekedIds.clear();
        for (const arr of Object.values(annotations)) {
          if (!Array.isArray(arr)) continue;
          for (const it of arr) {
            if (it.type === "hide" && it.id !== boxId) peekedIds.add(it.id);
          }
        }
      } else {
        if (peekedIds.has(boxId)) peekedIds.delete(boxId);
        else peekedIds.add(boxId);
      }
      if (navigator.vibrate) try { navigator.vibrate(8); } catch {}
    }

    function handlePanSingleTap(cx, cy) {
      const hit = findEntryAtClient(cx, cy);
      if (!hit) return false;
      const list = annotations[hit.entry.num] || [];
      for (let i = list.length - 1; i >= 0; i--) {
        const it = list[i];
        if (it.type === "hide" && hitTestItem(it, hit.nx, hit.ny)) {
          toggleSingleHideBox(it.id);
          redrawAllAnnotations();
          return true;
        }
      }
      return false;
    }

    // Mouse events for Desktop drawing & clicking hide-boxes
    let mouseDown = false;
    scroller.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (activeTool === "pan") {
        handlePanSingleTap(e.clientX, e.clientY);
        return;
      }
      mouseDown = true;
      e.preventDefault();
      beginDrawAt(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", (e) => {
      if (!mouseDown || !activeDraw) return;
      moveDrawAt(e.clientX, e.clientY);
    });
    window.addEventListener("mouseup", () => {
      if (!mouseDown) return;
      mouseDown = false;
      endDraw();
    });

    // Touch events (2-finger Pinch-Zoom ALWAYS works; 1-finger draws when tool active, or pans/peeks in pan mode)
    scroller.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) {
        if (activeDraw) {
          const entry = activeDraw.entry;
          activeDraw = null;
          drawAnnotationsForPage(entry, null);
        }
        multiTouchActive = true;
        tapMoved = true;
        prevTapTime = 0;
        if (sharpenTimer) clearTimeout(sharpenTimer);

        const m = getTouchMetrics(e.touches);
        pinching = true;
        pinchCommitted = false;
        startDist = m.dist;
        startZoom = zoom;
        liveTargetZoom = zoom;
        lastMidX = m.midX;
        lastMidY = m.midY;
        anchorX = scroller.scrollLeft + m.midX;
        anchorY = scroller.scrollTop + m.midY;
      } else if (e.touches.length === 1 && !pinching) {
        multiTouchActive = false;
        tapMoved = false;
        tapStartX = e.touches[0].clientX;
        tapStartY = e.touches[0].clientY;
        tapStartTime = Date.now();
        if (activeTool !== "pan") {
          e.preventDefault();
          beginDrawAt(tapStartX, tapStartY);
        }
      } else if (e.touches.length > 2) {
        multiTouchActive = true;
        tapMoved = true;
      }
    }, { passive: false });

    scroller.addEventListener("touchmove", (e) => {
      if (pinching && e.touches.length === 2) {
        e.preventDefault();
        const m = getTouchMetrics(e.touches);
        if (!pinchCommitted && Math.abs(m.dist - startDist) < 12) return;
        pinchCommitted = true;

        const rawFactor = m.dist / startDist;
        liveTargetZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, startZoom * rawFactor));
        const scale = liveTargetZoom / startZoom;

        lastMidX = m.midX;
        lastMidY = m.midY;

        const tx = lastMidX + scroller.scrollLeft - anchorX * scale;
        const ty = lastMidY + scroller.scrollTop - anchorY * scale;
        stage.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        infoEl.textContent = `${pdf.numPages} ${en ? "p" : "صفحة"} (${Math.round(liveTargetZoom * 100)}%)`;
      } else if (e.touches.length === 1) {
        if (activeDraw && activeTool !== "pan") {
          e.preventDefault();
          moveDrawAt(e.touches[0].clientX, e.touches[0].clientY);
          return;
        }
        if (!tapMoved) {
          const dx = e.touches[0].clientX - tapStartX;
          const dy = e.touches[0].clientY - tapStartY;
          if (Math.hypot(dx, dy) > 10) tapMoved = true;
        }
      }
    }, { passive: false });

    function finishTouch(e) {
      if (activeDraw && e.touches.length === 0) {
        endDraw();
        return;
      }
      if (pinching && e.touches.length < 2) {
        pinching = false;
        if (pinchCommitted) {
          pinchCommitted = false;
          commitZoomAtPoint(liveTargetZoom, lastMidX, lastMidY, anchorX, anchorY);
        } else {
          stage.style.transform = "";
        }
        return;
      }

      if (e.touches.length === 0 && !multiTouchActive && !tapMoved && activeTool === "pan") {
        const now = Date.now();
        const dt = now - tapStartTime;
        if (dt < 240) {
          // 1) First check if user tapped a Hide Box to peek/reveal it!
          if (handlePanSingleTap(tapStartX, tapStartY)) {
            prevTapTime = 0;
            return;
          }
          // 2) Otherwise check stationary double-tap zoom
          const distFromPrev = Math.hypot(tapStartX - prevTapX, tapStartY - prevTapY);
          if (now - prevTapTime < 280 && distFromPrev < 32) {
            prevTapTime = 0;
            const rect = scroller.getBoundingClientRect();
            const nextZ = zoom > 1.25 ? 1.0 : 2.0;
            if (navigator.vibrate) try { navigator.vibrate(10); } catch {}
            commitZoomAtPoint(nextZ, tapStartX - rect.left, tapStartY - rect.top);
          } else {
            prevTapTime = now;
            prevTapX = tapStartX;
            prevTapY = tapStartY;
          }
        }
      }
      if (e.touches.length === 0) multiTouchActive = false;
    }

    scroller.addEventListener("touchend", finishTouch, { passive: true });
    scroller.addEventListener("touchcancel", finishTouch, { passive: true });

    bodyEl.querySelector("#mfv-zin").onclick = () => {
      commitZoomAtPoint(zoom + 0.35, scroller.clientWidth / 2, scroller.clientHeight / 2);
    };
    bodyEl.querySelector("#mfv-zout").onclick = () => {
      commitZoomAtPoint(zoom - 0.35, scroller.clientWidth / 2, scroller.clientHeight / 2);
    };
    bodyEl.querySelector("#mfv-zreset").onclick = () => {
      commitZoomAtPoint(1.0, scroller.clientWidth / 2, scroller.clientHeight / 2);
    };

    const fsExitBtm = bodyEl.querySelector("#mfv-fs-exit-btm");
    if (fsExitBtm) fsExitBtm.onclick = () => modalEl.__mucExitFs && modalEl.__mucExitFs();
    const fsRotBtm = bodyEl.querySelector("#mfv-fs-rot-btm");
    if (fsRotBtm) fsRotBtm.onclick = () => modalEl.__mucToggleRot && modalEl.__mucToggleRot();
    const dhBtm = bodyEl.querySelector("#mfv-dock-hide-btm");
    if (dhBtm) dhBtm.onclick = () => modalEl.classList.add("mfv-dock-hidden");
    const drBtm = bodyEl.querySelector("#mfv-dock-restore");
    if (drBtm) drBtm.onclick = () => modalEl.classList.remove("mfv-dock-hidden");

    modalEl.__mucRefit = (forceRefit) => {
      const nextVpW = computeTargetVpWidth();
      if (!forceRefit && Math.abs(nextVpW / Math.max(1, baseViewportW) - 1) < 0.03) return;
      baseViewportW = nextVpW;
      const newPageW = nextVpW - 16;
      for (const item of pageEntries) {
        const vp1 = item.page.getViewport({ scale: 1 });
        item.fitScale1 = newPageW / vp1.width;
        item.baseW = vp1.width * item.fitScale1;
        item.baseH = vp1.height * item.fitScale1;
        item.renderedZoom = 0;
      }
      applyLayoutForZoom(zoom);
      scheduleSharpen(90);
    };
    const onResizeOrient = () => setTimeout(() => modalEl.__mucRefit && modalEl.__mucRefit(), 120);
    window.addEventListener("resize", onResizeOrient);
    window.addEventListener("orientationchange", onResizeOrient);

    updateToolUI();
    applyLayoutForZoom(1.0);
    await sharpenPages(1.0);
  }

  async function openInAppViewer(proxyUrl, title) {
    if (typeof window.mucRecordFileOpened === "function") window.mucRecordFileOpened(proxyUrl);
    injectViewerStyles();
    const prev = document.getElementById("muc-file-viewer-modal");
    if (prev) prev.remove();

    const en = isEn();
    const safeTitle = String(title || (en ? "Course File" : "ملف المقرر")).replace(/</g, "&lt;");
    const modal = document.createElement("div");
    modal.id = "muc-file-viewer-modal";
    modal.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.97);display:flex;flex-direction:column;backdrop-filter:blur(4px);animation:mucViewerFade .18s ease-out;";
    modal.innerHTML = `
      <!-- Floating Exit Full-Screen HUD -->
      <div class="mfv-fs-hud">
        <button id="mfv-fs-exit" type="button" class="mfv-fs-pill">✕ ${en ? "Exit Fullscreen" : "خروج من ملء الشاشة"}</button>
        <button id="mfv-fs-peek" type="button" class="mfv-fs-pill" style="display:none;">👁 ${en ? "Reveal" : "كشف"}</button>
      </div>

      <div class="mfv-top-header" style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#0f172a;color:#fff;border-bottom:1px solid rgba(255,255,255,0.1);">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
          <button id="mfv-close" type="button" class="mfv-ico-btn" style="font-size:15px;font-weight:800;">✕</button>
          <div style="min-width:0;flex:1;">
            <div style="font-weight:800;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeTitle}</div>
            <div id="mfv-status" style="font-size:10.5px;color:#94a3b8;">${en ? "Loading..." : "جاري التحميل..."}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
          <button id="mfv-desktop-study" type="button" class="mfv-ico-btn" style="display:none;" title="${en ? "Study Tools" : "قلم وتظليل"}">✏️</button>
          <button id="mfv-rotate-btn" type="button" class="mfv-ico-btn" title="${en ? "Landscape" : "عرض بالعرض"}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><polyline points="21 3 21 8 16 8"/></svg></button>
          <button id="mfv-fullscreen-btn" type="button" class="mfv-ico-btn" title="${en ? "Full Screen" : "ملء الشاشة"}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></button>
          <a id="mfv-download" href="${proxyUrl}?dl=1" download class="mfv-ico-btn green" title="${en ? "Download" : "تحميل"}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></a>
          <a id="mfv-newtab" href="${proxyUrl}" target="_blank" rel="noopener" class="mfv-ico-btn" title="${en ? "Open externally" : "فتح خارجي"}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></a>
        </div>
      </div>
      <div id="mfv-body" style="flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#1e293b;">
        <div style="color:#e2e8f0;font-weight:700;font-size:14px;">⏳ ${en ? "Preparing file & saving offline..." : "جاري تجهيز الملف وحفظه للأوفلاين..."}</div>
      </div>
    `;
    document.documentElement.classList.add("mfv-body-lock");
    document.body.classList.add("mfv-body-lock");
    document.body.appendChild(modal);
    if (typeof window.MUC_HISTORY_PUSH === "function") window.MUC_HISTORY_PUSH({ mucKind: "modal", modalId: "pdf" });

    let blobUrl = null;
    const rotBtn = modal.querySelector("#mfv-rotate-btn");
    const toggleRot = () => {
      const next = !modal.classList.contains("mfv-rotated");
      modal.classList.toggle("mfv-rotated", next);
      if (rotBtn) rotBtn.classList.toggle("active", next);
      if (navigator.vibrate) try { navigator.vibrate(10); } catch {}
      setTimeout(() => modal.__mucRefit && modal.__mucRefit(), 50);
    };
    const exitFs = () => {
      modal.classList.remove("mfv-fullscreen", "mfv-dock-hidden");
      setTimeout(() => modal.__mucRefit && modal.__mucRefit(), 40);
    };
    const enterFs = () => {
      modal.classList.add("mfv-fullscreen");
      modal.classList.remove("mfv-dock-hidden");
      setTimeout(() => modal.__mucRefit && modal.__mucRefit(), 40);
    };
    modal.__mucExitFs = exitFs;
    modal.__mucToggleRot = toggleRot;
    if (rotBtn) rotBtn.onclick = toggleRot;
    const cleanup = () => {
      exitFs();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      modal.remove();
    };
    modal.querySelector("#mfv-close").onclick = cleanup;
    modal.querySelector("#mfv-fullscreen-btn").onclick = enterFs;
    modal.querySelector("#mfv-fs-exit").onclick = exitFs;

    const onEsc = (e) => {
      if (e.key === "Escape" && modal.classList.contains("mfv-fullscreen")) exitFs();
    };
    document.addEventListener("keydown", onEsc);
    const origRemove = modal.remove.bind(modal);
    modal.remove = () => {
      document.removeEventListener("keydown", onEsc);
      document.documentElement.classList.remove("mfv-body-lock");
      document.body.classList.remove("mfv-body-lock");
      if (!modal.dataset.mucClosedByPop && typeof window.MUC_HISTORY_POP_MODAL === "function") window.MUC_HISTORY_POP_MODAL("pdf");
      origRemove();
    };

    const statusEl = modal.querySelector("#mfv-status");
    const bodyEl = modal.querySelector("#mfv-body");
    const dlLink = modal.querySelector("#mfv-download");
    const deskStudyBtn = modal.querySelector("#mfv-desktop-study");

    try {
      let res = null;
      let fromCache = false;

      if ("caches" in window) {
        const cache = await caches.open(OFFLINE_CACHE);
        res = await cache.match(proxyUrl);
        if (!res) {
          const wantKey = fileIdKey(proxyUrl);
          const allKeys = await cache.keys();
          for (const kReq of allKeys) {
            if (fileIdKey(new URL(kReq.url).pathname) === wantKey) {
              res = await cache.match(kReq);
              if (res) break;
            }
          }
        }
        if (res) fromCache = true;
      }

      if (!res) {
        res = await fetch(proxyUrl);
        if (!res.ok) throw new Error((en ? "Failed to load file (" : "تعذر تحميل الملف (") + res.status + ")");
        if ("caches" in window) {
          const cache = await caches.open(OFFLINE_CACHE);
          await cache.put(proxyUrl, res.clone());
          cachedSet.add(proxyUrl);
          decorateLinks();
        }
      }

      const ct = (res.headers.get("content-type") || "").toLowerCase();
      const buf = await res.arrayBuffer();
      const blob = new Blob([buf], { type: ct || "application/pdf" });
      blobUrl = URL.createObjectURL(blob);
      dlLink.href = blobUrl;
      dlLink.download = cleanFileName(title, ct.includes("pdf") ? ".pdf" : "");

      statusEl.innerHTML = fromCache
        ? `<span style="color:#4ade80;font-weight:700;">✓ ${en ? "Opened from device (Offline)" : "مفتوح من ذاكرة الجهاز (أوفلاين)"}</span>`
        : `<span style="color:#38bdf8;font-weight:700;">✓ ${en ? "Saved on device for offline study" : "تم الحفظ على جهازك للأوفلاين"}</span>`;

      if (ct.includes("image/")) {
        bodyEl.innerHTML = `<img src="${blobUrl}" alt="" style="max-width:100%;max-height:100%;object-fit:contain;" />`;
      } else if (ct.includes("pdf") || proxyUrl.toLowerCase().endsWith(".pdf")) {
        await renderInteractivePdf(buf, bodyEl, modal, proxyUrl, false);
      } else {
        bodyEl.innerHTML = `
          <div style="text-align:center;color:#fff;padding:24px;max-width:360px;">
            <div style="font-size:44px;margin-bottom:10px;">📄</div>
            <div style="font-weight:800;font-size:15px;margin-bottom:8px;">${en ? "File is saved offline on your device" : "الملف جاهز ومحفوظ أوفلاين على جهازك"}</div>
            <p style="font-size:12.5px;color:#cbd5e1;margin-bottom:16px;">${en ? "Tap below to open or save it." : "اضغط بالأسفل لفتحه أو حفظه على الهاتف."}</p>
            <a href="${blobUrl}" download="${dlLink.download}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:10px 20px;border-radius:10px;font-weight:800;">⬇ ${en ? "Download File" : "فتح / تحميل الملف"}</a>
          </div>`;
      }
    } catch (err) {
      statusEl.innerHTML = `<span style="color:#f87171;">${en ? "Failed to open file" : "تعذر فتح الملف"}</span>`;
      bodyEl.innerHTML = `
        <div style="text-align:center;color:#fecaca;padding:24px;max-width:360px;">
          <div style="font-size:32px;margin-bottom:8px;">⚠️</div>
          <div style="font-weight:700;margin-bottom:12px;">${navigator.onLine ? err.message : (en ? "You are offline and this file was not saved yet." : "أنت غير متصل بالإنترنت وهذا الملف لم يُحفظ بعد.")}</div>
          <a href="${blobUrl || proxyUrl}" download style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:9px 18px;border-radius:9px;font-weight:700;">⬇ ${en ? "Download" : "تحميل الملف"}</a>
        </div>`;
    }
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.closest("#muc-file-viewer-modal")) return;
    const rawHref = a.getAttribute("href") || "";
    const clean = a.dataset.mucProxy || toCleanProxyUrl(rawHref, extractTitle(a));
    if (!clean) return;
    e.preventDefault();
    openInAppViewer(clean, a.dataset.mucTitle || extractTitle(a));
  }, true);

  const obs = new MutationObserver(() => decorateLinks());
  const init = () => {
    warmPdfJsCache();
    refreshCachedIndex();
    obs.observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
