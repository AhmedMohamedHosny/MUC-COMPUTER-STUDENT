// MUC CSAI In-App File Viewer & Offline Cache Engine (v8.3)
(function () {
  const OFFLINE_CACHE = "muc-csai-offline-files-v1";
  let cachedSet = new Set();

  function cleanFileName(title, fallbackExt = ".pdf") {
    const base = String(title || "file").replace(/[\\/:*?"<>|]/g, "_").trim() || "file";
    return /\.[a-z0-9]{2,5}$/i.test(base) ? base : base + fallbackExt;
  }

  function toCleanProxyUrl(href, titleHint) {
    if (!href) return null;
    if (href.startsWith("/files/") || href.includes(location.origin + "/files/")) {
      return href.replace(location.origin, "");
    }
    // 1) Google Drive URL
    const dm = href.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) || href.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/i);
    if (dm) {
      return `/files/d/${encodeURIComponent(dm[1])}/${encodeURIComponent(cleanFileName(titleHint, ".pdf"))}`;
    }
    // 2) Cloudflare Worker D1 File URL
    const wm = href.match(/\/api\/lms\/files\/([^/?#]+)/i);
    if (wm) {
      return `/files/w/${encodeURIComponent(wm[1])}/${encodeURIComponent(cleanFileName(titleHint, ".pdf"))}`;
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
      const rawHref = a.getAttribute("href") || "";
      const row = a.closest(".list-row, .card, .mat-row, div");
      const titleEl = row ? row.querySelector(".row-line-1, .t-title, strong") : null;
      const title = a.dataset.mucTitle || (titleEl ? titleEl.textContent.trim() : a.textContent.trim());
      const clean = toCleanProxyUrl(rawHref, title);
      if (!clean) return;

      a.setAttribute("href", clean);
      a.dataset.mucProxy = clean;
      a.dataset.mucTitle = title || "ملف المقرر";

      const isSaved = cachedSet.has(clean);
      let badge = a.parentElement && a.parentElement.querySelector(".muc-off-badge[data-for='" + CSS.escape(clean) + "']");
      if (isSaved && !badge) {
        badge = document.createElement("span");
        badge.className = "muc-off-badge";
        badge.dataset.for = clean;
        badge.textContent = "✓ أوفلاين";
        badge.style.cssText = "background:#dcfce7;color:#166534;border:1px solid #86efac;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;";
        a.parentElement.insertBefore(badge, a);
      }
    });
  }

  async function openInAppViewer(proxyUrl, title) {
    const prev = document.getElementById("muc-file-viewer-modal");
    if (prev) prev.remove();

    const modal = document.createElement("div");
    modal.id = "muc-file-viewer-modal";
    modal.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.92);display:flex;flex-direction:column;backdrop-filter:blur(4px);";
    modal.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 16px;background:#0f172a;color:#fff;border-bottom:1px solid rgba(255,255,255,0.12);flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <button id="mfv-close" type="button" style="background:#334155;color:#fff;border:none;width:34px;height:34px;border-radius:9px;font-size:16px;font-weight:800;cursor:pointer;">✕</button>
          <div style="min-width:0;">
            <div style="font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45vw;">${title.replace(/</g, "&lt;")}</div>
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
      const blob = await res.blob();
      blobUrl = URL.createObjectURL(blob);
      dlLink.href = blobUrl;
      dlLink.download = cleanFileName(title, ct.includes("pdf") ? ".pdf" : "");

      statusEl.innerHTML = fromCache
        ? '<span style="color:#4ade80;font-weight:700;">✓ مفتوح من ذاكرة الجهاز (يعمل أوفلاين بدون إنترنت)</span>'
        : '<span style="color:#38bdf8;font-weight:700;">✓ تم الحفظ على جهازك — يمكنك فتحه أوفلاين لاحقاً</span>';

      if (ct.includes("image/")) {
        bodyEl.innerHTML = `<img src="${blobUrl}" alt="" style="max-width:100%;max-height:100%;object-fit:contain;" />`;
      } else if (ct.includes("pdf")) {
        bodyEl.innerHTML = `<iframe src="${blobUrl}" style="width:100%;height:100%;border:none;background:#fff;"></iframe>`;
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
        <div style="text-align:center;color:#fecaca;padding:24px;">
          <div style="font-size:32px;margin-bottom:8px;">⚠️</div>
          <div style="font-weight:700;margin-bottom:10px;">${navigator.onLine ? err.message : "أنت غير متصل بالإنترنت وهذا الملف لم يُفتح من قبل."}</div>
          <a href="${proxyUrl}" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:700;">محاولة الفتح في تبويب جديد ↗</a>
        </div>`;
    }
  }

  // اعتراض الضغط على أي رابط ملف وفتحه جوه العارض الداخلي
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.closest("#muc-file-viewer-modal")) return;
    const rawHref = a.getAttribute("href") || "";
    const clean = a.dataset.mucProxy || toCleanProxyUrl(rawHref, a.dataset.mucTitle || a.textContent.trim());
    if (!clean) return;
    e.preventDefault();
    openInAppViewer(clean, a.dataset.mucTitle || a.textContent.trim() || "ملف المقرر");
  }, true);

  const obs = new MutationObserver(() => decorateLinks());
  document.addEventListener("DOMContentLoaded", () => {
    refreshCachedIndex();
    obs.observe(document.body, { childList: true, subtree: true });
  });
  if (document.readyState !== "loading") {
    refreshCachedIndex();
    obs.observe(document.body, { childList: true, subtree: true });
  }
})();
