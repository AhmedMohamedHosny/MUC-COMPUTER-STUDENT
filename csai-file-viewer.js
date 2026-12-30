// MUC CSAI In-App File Viewer & Offline Cache Engine (v9.0 - Heavy Native Pinch-Zoom + Crisp Arabic PDF)
(function () {
  const OFFLINE_CACHE = "muc-csai-offline-files-v1";
  const PDFJS_BASE = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  const PDFJS_URL = PDFJS_BASE + "pdf.min.js";
  const PDFJS_WORKER = PDFJS_BASE + "pdf.worker.min.js";
  const CMAP_URL = PDFJS_BASE + "cmaps/";
  const STD_FONT_URL = PDFJS_BASE + "standard_fonts/";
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
    const pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer.slice(0)),
      cMapUrl: CMAP_URL,
      cMapPacked: true,
      standardFontDataUrl: STD_FONT_URL,
      useSystemFonts: false,
      isEvalSupported: false
    }).promise;

    let zoom = 1.0;
    const MIN_ZOOM = 1.0;
    const MAX_ZOOM = 3.5;
    let renderToken = 0;
    let sharpenTimer = null;

    bodyEl.innerHTML = `
      <div style="display:flex;flex-direction:column;width:100%;height:100%;">
        <div style="display:flex;align-items:center;justify-content:center;gap:10px;padding:8px 12px;background:#0f172a;border-bottom:1px solid rgba(255,255,255,0.1);color:#e2e8f0;font-size:12.5px;font-weight:700;user-select:none;">
          <button id="mfv-zout" type="button" style="background:#334155;color:#fff;border:none;width:32px;height:30px;border-radius:8px;font-size:16px;font-weight:800;cursor:pointer;">−</button>
          <button id="mfv-zreset" type="button" title="إعادة الحجم 100%" style="background:#1e293b;color:#e2e8f0;border:1px solid rgba(255,255,255,0.15);padding:4px 12px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;">
            <span id="mfv-page-info">${pdf.numPages} صفحة (100%)</span>
          </button>
          <button id="mfv-zin" type="button" style="background:#334155;color:#fff;border:none;width:32px;height:30px;border-radius:8px;font-size:16px;font-weight:800;cursor:pointer;">+</button>
        </div>
        <div id="mfv-pages" dir="ltr" style="flex:1;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;padding:0;background:#1e293b;overscroll-behavior:contain;">
          <div id="mfv-stage" dir="ltr" style="display:flex;flex-direction:column;align-items:center;transform-origin:0 0;will-change:transform;box-sizing:border-box;"></div>
        </div>
      </div>
    `;

    const scroller = bodyEl.querySelector("#mfv-pages");
    const stage = bodyEl.querySelector("#mfv-stage");
    const infoEl = bodyEl.querySelector("#mfv-page-info");

    const baseViewportW = Math.max(296, Math.min(scroller.clientWidth || window.innerWidth, 860));
    const basePageW = baseViewportW - 16;
    const BASE_PAD_TOP = 12;
    const BASE_GAP = 12;

    // Pre-build persistent page slots once (never cleared -> zero flicker!)
    const pageEntries = [];
    const frag = document.createDocumentFragment();
    for (let num = 1; num <= pdf.numPages; num++) {
      const page = await pdf.getPage(num);
      const vp1 = page.getViewport({ scale: 1 });
      const fitScale1 = basePageW / vp1.width;
      const baseW = vp1.width * fitScale1;
      const baseH = vp1.height * fitScale1;

      const canvas = document.createElement("canvas");
      canvas.dir = "ltr";
      canvas.style.display = "block";
      canvas.style.background = "#fff";
      canvas.style.borderRadius = "8px";
      canvas.style.boxShadow = "0 6px 20px rgba(0,0,0,0.36)";
      canvas.style.flexShrink = "0";
      frag.appendChild(canvas);

      pageEntries.push({
        num,
        page,
        fitScale1,
        baseW,
        baseH,
        canvas,
        renderedZoom: 0
      });
    }
    stage.appendChild(frag);

    // Apply exact geometric scaling (every coordinate scales identically by z!)
    function applyLayoutForZoom(z) {
      stage.style.width = Math.round(baseViewportW * z) + "px";
      stage.style.paddingTop = Math.round(BASE_PAD_TOP * z) + "px";
      stage.style.paddingBottom = Math.round(36 * z) + "px";
      stage.style.gap = Math.round(BASE_GAP * z) + "px";
      for (const item of pageEntries) {
        item.canvas.style.width = Math.round(item.baseW * z) + "px";
        item.canvas.style.height = Math.round(item.baseH * z) + "px";
      }
    }

    // Crisp offscreen swap render (zero blank white flash!)
    async function sharpenPages(targetZoom) {
      const myToken = ++renderToken;
      const dpr = Math.min(window.devicePixelRatio || 1.5, 2.25);
      // Prioritize pages currently near the viewport first
      const vTop = scroller.scrollTop - 400;
      const vBot = scroller.scrollTop + scroller.clientHeight + 400;
      const ordered = [...pageEntries].sort((a, b) => {
        const aTop = a.canvas.offsetTop;
        const aBot = aTop + a.canvas.offsetHeight;
        const bTop = b.canvas.offsetTop;
        const bBot = bTop + b.canvas.offsetHeight;
        const aVis = aBot >= vTop && aTop <= vBot ? 0 : 1;
        const bVis = bBot >= vTop && bTop <= vBot ? 0 : 1;
        return aVis - bVis || a.num - b.num;
      });

      for (const item of ordered) {
        if (myToken !== renderToken) return;
        if (Math.abs(item.renderedZoom - targetZoom) < 0.04) continue;

        const viewport = item.page.getViewport({ scale: item.fitScale1 * targetZoom });
        const pixelW = Math.max(1, Math.floor(viewport.width * dpr));
        const pixelH = Math.max(1, Math.floor(viewport.height * dpr));

        // Render to an offscreen canvas first so existing page remains 100% visible
        const off = document.createElement("canvas");
        off.width = pixelW;
        off.height = pixelH;
        const offCtx = off.getContext("2d");
        offCtx.direction = "ltr";
        offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        await item.page.render({ canvasContext: offCtx, viewport }).promise;
        if (myToken !== renderToken) return;

        item.canvas.width = pixelW;
        item.canvas.height = pixelH;
        const liveCtx = item.canvas.getContext("2d");
        liveCtx.drawImage(off, 0, 0);
        item.renderedZoom = targetZoom;
      }
      if (myToken === renderToken) {
        infoEl.textContent = `${pdf.numPages} صفحة (${Math.round(zoom * 100)}%)`;
      }
    }

    function scheduleSharpen(delayMs) {
      if (sharpenTimer) clearTimeout(sharpenTimer);
      sharpenTimer = setTimeout(() => sharpenPages(zoom), delayMs);
    }

    // Zoom smoothly anchored at exact viewport point (vx, vy)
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
      infoEl.textContent = `${pdf.numPages} صفحة (${Math.round(zoom * 100)}%)`;
      scheduleSharpen(120);
    }

    // ===== Heavy, Pinpoint 2-Finger Pinch-to-Zoom + Safe Double-Tap =====
    let pinching = false;
    let pinchCommitted = false;
    let startDist = 1;
    let startZoom = 1;
    let anchorX = 0;
    let anchorY = 0;
    let lastMidX = 0;
    let lastMidY = 0;
    let liveTargetZoom = 1;

    // Strict stationary tap tracking (scrolling NEVER triggers double-tap!)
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
      const t0 = touches[0];
      const t1 = touches[1];
      const dx = t1.clientX - t0.clientX;
      const dy = t1.clientY - t0.clientY;
      return {
        dist: Math.hypot(dx, dy) || 1,
        midX: (t0.clientX + t1.clientX) / 2 - rect.left,
        midY: (t0.clientY + t1.clientY) / 2 - rect.top
      };
    }

    scroller.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) {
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
      } else if (e.touches.length > 2) {
        multiTouchActive = true;
        tapMoved = true;
      }
    }, { passive: true });

    scroller.addEventListener("touchmove", (e) => {
      if (pinching && e.touches.length === 2) {
        e.preventDefault();
        const m = getTouchMetrics(e.touches);
        // 12px deadzone so accidental 2-finger rests never jitter zoom
        if (!pinchCommitted && Math.abs(m.dist - startDist) < 12) return;
        pinchCommitted = true;

        const rawFactor = m.dist / startDist;
        liveTargetZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, startZoom * rawFactor));
        const scale = liveTargetZoom / startZoom;

        lastMidX = m.midX;
        lastMidY = m.midY;

        // Exact focal-point pinning: the word under your 2 fingers never drifts!
        const tx = lastMidX + scroller.scrollLeft - anchorX * scale;
        const ty = lastMidY + scroller.scrollTop - anchorY * scale;
        stage.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        infoEl.textContent = `${pdf.numPages} صفحة (${Math.round(liveTargetZoom * 100)}%)`;
      } else if (e.touches.length === 1 && !tapMoved) {
        const dx = e.touches[0].clientX - tapStartX;
        const dy = e.touches[0].clientY - tapStartY;
        if (Math.hypot(dx, dy) > 10) {
          tapMoved = true;
        }
      }
    }, { passive: false });

    function finishTouch(e) {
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

      if (e.touches.length === 0 && !multiTouchActive && !tapMoved) {
        const now = Date.now();
        const dt = now - tapStartTime;
        if (dt < 240) {
          const distFromPrev = Math.hypot(tapStartX - prevTapX, tapStartY - prevTapY);
          if (now - prevTapTime < 280 && distFromPrev < 32) {
            prevTapTime = 0;
            const rect = scroller.getBoundingClientRect();
            const vx = tapStartX - rect.left;
            const vy = tapStartY - rect.top;
            const nextZ = zoom > 1.25 ? 1.0 : 2.0;
            if (navigator.vibrate) try { navigator.vibrate(10); } catch {}
            commitZoomAtPoint(nextZ, vx, vy);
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

    applyLayoutForZoom(1.0);
    await sharpenPages(1.0);
  }

  async function openInAppViewer(proxyUrl, title) {
    const prev = document.getElementById("muc-file-viewer-modal");
    if (prev) prev.remove();

    const safeTitle = String(title || "ملف المقرر").replace(/</g, "&lt;");
    const modal = document.createElement("div");
    modal.id = "muc-file-viewer-modal";
    modal.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.96);display:flex;flex-direction:column;backdrop-filter:blur(4px);animation:mucViewerFade .18s ease-out;";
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
