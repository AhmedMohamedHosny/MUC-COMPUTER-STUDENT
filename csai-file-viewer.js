// MUC CSAI In-App File Viewer & Offline Cache Engine (v8.4 - Mobile PDF.js Offline Support)
(function () {
  const OFFLINE_CACHE = "muc-csai-offline-files-v1";
  const PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  let cachedSet = new Set();
  let pdfJsPromise = null;
  let workerBlobUrl = null;

  function isMobileDevice() {
    return window.innerWidth < 900 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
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

  async function refreshCachedIndex() {
    if (!("caches" in window)) return;
    try {
      const cache = await caches.open(OFFLINE_CACHE);
      const keys = await cache.keys();
      cachedSet = new Set(keys.map((r) => new URL(r.url).pathname));
      decorateLinks();
    } catch (_) {}
  }

  function decorateLinks() {
    document.querySelectorAll("a[href]").forEach((a) => {
      if (a.closest("#muc-file-viewer-modal")) return;
      const rawHref = a.getAttribute("href") || "";
      const title = extractTitle(a);
      const clean = toCleanProxyUrl(rawHref, title);
      if (!clean) return;

      a.setAttribute("href", clean);
      a.dataset.mucProxy = clean;
      a.dataset.mucTitle = title;

      const isSaved = cachedSet.has(clean);
      const existing = a.parentElement && a.parentElement.querySelector(".muc-off-badge[data-for='" + CSS.escape(clean) + "']");
      if (isSaved && !existing && a.parentElement) {
        const badge = document.createElement("span");
        badge.className = "muc-off-badge";
        badge.dataset.for = clean;
        badge.textContent = "✓ أوفلاين";
        badge.style.cssText = "background:#dcfce7;color:#166534;border:1px solid #86efac;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;";
        a.parentElement.insertBefore(badge, a);
      }
    });
  }

  async function renderPdfOnMobile(arrayBuffer, bodyEl) {
    const pdfjsLib = await loadPdfJs();
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
    let zoom = 1.0;
    let renderToken = 0;

    bodyEl.innerHTML = `
      <div style="display:flex;flex-direction:column;width:100%;height:100%;">
        <div style="display:flex;align-items:center;justify-content:center;gap:12px;padding:8px 12px;background:#0f172a;border-bottom:1px solid rgba(255,255,255,0.1);color:#e2e8f0;font-size:12.5px;font-weight:700;">
          <button id="mfv-zout" type="button" style="background:#334155;color:#fff;border:none;width:32px;height:30px;border-radius:8px;font-size:16px;font-weight:800;cursor:pointer;">−</button>
          <span id="mfv-page-info">${pdf.numPages} صفحة</span>
          <button id="mfv-zin" type="button" style="background:#334155;color:#fff;border:none;width:32px;height:30px;border-radius:8px;font-size:16px;font-weight:800;cursor:pointer;">+</button>
        </div>
        <div id="mfv-pages" style="flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 8px 32px;display:flex;flex-direction:column;align-items:center;gap:12px;background:#1e293b;"></div>
      </div>
    `;

    const pagesWrap = bodyEl.querySelector("#mfv-pages");
    const infoEl = bodyEl.querySelector("#mfv-page-info");

    async function drawAllPages() {
      const myToken = ++renderToken;
      pagesWrap.innerHTML = "";
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const containerW = Math.max(280, Math.min(window.innerWidth - 20, 860));

      for (let num = 1; num <= pdf.numPages; num++) {
        if (myToken !== renderToken) return;
        infoEl.textContent = `صفحة ${num} / ${pdf.numPages}`;
        const page = await pdf.getPage(num);
        const baseVp = page.getViewport({ scale: 1 });
        const fitScale = (containerW / baseVp.width) * zoom;
        const viewport = page.getViewport({ scale: fitScale });

        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = Math.floor(viewport.width) + "px";
        canvas.style.height = Math.floor(viewport.height) + "px";
        canvas.style.background = "#fff";
        canvas.style.borderRadius = "8px";
        canvas.style.boxShadow = "0 6px 20px rgba(0,0,0,0.35)";
        pagesWrap.appendChild(canvas);

        const ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        await page.render({ canvasContext: ctx, viewport }).promise;
      }
      if (myToken === renderToken) {
        infoEl.textContent = `${pdf.numPages} صفحة (${Math.round(zoom * 100)}%)`;
      }
    }

    bodyEl.querySelector("#mfv-zin").onclick = () => { zoom = Math.min(2.2, +(zoom + 0.25).toFixed(2)); drawAllPages(); };
    bodyEl.querySelector("#mfv-zout").onclick = () => { zoom = Math.max(0.75, +(zoom - 0.25).toFixed(2)); drawAllPages(); };
    await drawAllPages();
  }

  async function openInAppViewer(proxyUrl, title) {
    const prev = document.getElementById("muc-file-viewer-modal");
    if (prev) prev.remove();

    const safeTitle = String(title || "ملف المقرر").replace(/</g, "&lt;");
    const modal = document.createElement("div");
    modal.id = "muc-file-viewer-modal";
    modal.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.96);display:flex;flex-direction:column;backdrop-filter:blur(4px);";
    modal.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#0f172a;color:#fff;border-bottom:1px solid rgba(255,255,255,0.12);flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <button id="mfv-close" type="button" style="background:#334155;color:#fff;border:none;width:34px;height:34px;border-radius:9px;font-size:16px;font-weight:800;cursor:pointer;">✕</button>
          <div style="min-width:0;">
            <div style="font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:52vw;">${safeTitle}</div>
            <div id="mfv-status" style="font-size:11.5px;color:#94a3b8;">جاري التحميل...</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <a id="mfv-download" href="${proxyUrl}?dl=1" download style="background:#16a34a;color:#fff;text-decoration:none;padding:7px 12px;border-radius:8px;font-size:12.5px;font-weight:700;">⬇ تحميل</a>
          <a id="mfv-newtab" href="${proxyUrl}" target="_blank" rel="noopener" style="background:#1e293b;color:#e2e8f0;border:1px solid rgba(255,255,255,0.15);text-decoration:none;padding:7px 12px;border-radius:8px;font-size:12.5px;font-weight:700;">↗ فتح خارجي</a>
        </div>
      </div>
      <div id="mfv-body" style="flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#1e293b;">
        <div style="color:#e2e8f0;font-weight:700;font-size:14px;">⏳ جاري تجهيز الملف وحفظه للأوفلاين...</div>
      </div>
    `;
    document.body.appendChild(modal);

    let blobUrl = null;
    const cleanup = () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      modal.remove();
    };
    modal.querySelector("#mfv-close").onclick = cleanup;

    const statusEl = modal.querySelector("#mfv-status");
    const bodyEl = modal.querySelector("#mfv-body");
    const dlLink = modal.querySelector("#mfv-download");

    try {
      let res = null;
      let fromCache = false;

      if ("caches" in window) {
        const cache = await caches.open(OFFLINE_CACHE);
        res = await cache.match(proxyUrl);
        if (res) fromCache = true;
      }

      if (!res) {
        res = await fetch(proxyUrl);
        if (!res.ok) throw new Error("تعذر تحميل الملف (" + res.status + ")");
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
        ? '<span style="color:#4ade80;font-weight:700;">✓ مفتوح من ذاكرة الجهاز (يعمل أوفلاين بدون إنترنت)</span>'
        : '<span style="color:#38bdf8;font-weight:700;">✓ تم الحفظ على جهازك — يمكنك فتحه أوفلاين لاحقاً</span>';

      if (ct.includes("image/")) {
        bodyEl.innerHTML = `<img src="${blobUrl}" alt="" style="max-width:100%;max-height:100%;object-fit:contain;" />`;
      } else if (ct.includes("pdf") || proxyUrl.toLowerCase().endsWith(".pdf")) {
        if (isMobileDevice()) {
          await renderPdfOnMobile(buf, bodyEl);
        } else {
          bodyEl.innerHTML = `<iframe src="${blobUrl}" style="width:100%;height:100%;border:none;background:#fff;"></iframe>`;
        }
      } else {
        bodyEl.innerHTML = `
          <div style="text-align:center;color:#fff;padding:24px;max-width:360px;">
            <div style="font-size:44px;margin-bottom:10px;">📄</div>
            <div style="font-weight:800;font-size:15px;margin-bottom:8px;">الملف جاهز ومحفوظ أوفلاين على جهازك</div>
            <p style="font-size:12.5px;color:#cbd5e1;margin-bottom:16px;">اضغط بالأسفل لفتحه أو حفظه على الهاتف.</p>
            <a href="${blobUrl}" download="${dlLink.download}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:10px 20px;border-radius:10px;font-weight:800;">⬇ فتح / تحميل الملف</a>
          </div>`;
      }
    } catch (err) {
      statusEl.innerHTML = '<span style="color:#f87171;">تعذر فتح الملف</span>';
      bodyEl.innerHTML = `
        <div style="text-align:center;color:#fecaca;padding:24px;max-width:360px;">
          <div style="font-size:32px;margin-bottom:8px;">⚠️</div>
          <div style="font-weight:700;margin-bottom:12px;">${navigator.onLine ? err.message : "أنت غير متصل بالإنترنت وهذا الملف أو محرك العرض لم يُحفظ بعد."}</div>
          <a href="${blobUrl || proxyUrl}" download style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:9px 18px;border-radius:9px;font-weight:700;">⬇ تحميل الملف</a>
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
