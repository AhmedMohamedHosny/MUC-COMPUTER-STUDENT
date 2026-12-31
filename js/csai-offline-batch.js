// MUC CSAI Smart Course Offline Pack Downloader (v9.1)
// Downloads all uncached files of the open course, skips already-cached files, and notifies if 100% cached.
(function () {
  const OFFLINE_CACHE = "muc-csai-offline-files-v1";
  const PDFJS_FILES = [
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
  ];

  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    return (localStorage.getItem("muc_lang") || "").toLowerCase().startsWith("en");
  }

  function cleanFileName(title, fallbackExt) {
    const ext = fallbackExt || ".pdf";
    const base = String(title || "file").replace(/[\\/:*?"<>|]/g, "_").trim() || "file";
    return /\.[a-z0-9]{2,5}$/i.test(base) ? base : base + ext;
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

  function collectCourseFiles(materials) {
    const seen = new Set();
    const out = [];
    for (const m of materials || []) {
      const rawUrl = String(m.fileUrl || "").trim();
      if (!rawUrl || /youtube\.com|youtu\.be/i.test(rawUrl)) continue;
      const proxy = toCleanProxyUrl(rawUrl, m.title || "file");
      if (!proxy || seen.has(proxy)) continue;
      seen.add(proxy);
      out.push({ url: proxy, title: String(m.title || "ملف") });
    }
    return out;
  }

  function fileIdKey(urlOrPath) {
    const m = String(urlOrPath || "").match(/\/files\/([dw])\/([^/?#]+)/i);
    return m ? `/files/${m[1].toLowerCase()}/${decodeURIComponent(m[2])}` : String(urlOrPath || "");
  }

  async function getCachedPathSet() {
    if (!("caches" in window)) return new Set();
    try {
      const cache = await caches.open(OFFLINE_CACHE);
      const keys = await cache.keys();
      const s = new Set();
      for (const r of keys) {
        const pn = new URL(r.url).pathname;
        s.add(pn);
        s.add(fileIdKey(pn));
      }
      return s;
    } catch {
      return new Set();
    }
  }

  function markLinkBadges(cachedSet) {
    if (typeof window.MUC_FILE_VIEWER_SYNC === "function") {
      window.MUC_FILE_VIEWER_SYNC();
    }
    document.querySelectorAll("a[href]").forEach((a) => {
      if (a.closest("#muc-file-viewer-modal") || a.classList.contains("mat-main-link") || a.classList.contains("cs-sub-link")) return;
      const _mr = a.closest(".mat-row");
      if (_mr && _mr.querySelector(".muc-off-badge")) return;
      const href = a.dataset.mucProxy || a.getAttribute("href") || "";
      if (!href.startsWith("/files/")) return;
      if (!cachedSet.has(href) && !cachedSet.has(fileIdKey(href))) return;
      const targetParent = _mr ? _mr.querySelector(".mat-actions") : a.parentElement;
      if (targetParent && !targetParent.querySelector(".muc-off-badge")) {
        const badge = document.createElement("span");
        badge.className = "muc-off-badge";
        badge.dataset.for = href;
        badge.textContent = isEn() ? "✓ Offline" : "✓ أوفلاين";
        badge.style.cssText = "background:#dcfce7;color:#166534;border:1px solid #86efac;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;";
        targetParent.insertBefore(badge, targetParent.firstChild);
      }
    });
  }

  async function ensurePdfEngineCached(cache) {
    for (const u of PDFJS_FILES) {
      try {
        const hit = await cache.match(u);
        if (!hit) {
          const r = await fetch(u, { mode: "cors" });
          if (r && r.ok) await cache.put(u, r.clone());
        }
      } catch {}
    }
  }

  function notify(msg, kind) {
    if (typeof window.mucShowAlert === "function") {
      window.mucShowAlert(msg, kind || "info");
    } else {
      alert(msg);
    }
  }

  async function mountCourseOfflineBar(container, materials) {
    if (!container) return;
    const files = collectCourseFiles(materials);
    if (!files.length) {
      container.innerHTML = "";
      return;
    }

    const en = isEn();
    let busy = false;

    async function renderBar() {
      const cachedSet = await getCachedPathSet();
      const missing = files.filter((f) => !cachedSet.has(f.url) && !cachedSet.has(fileIdKey(f.url)));
      const savedCount = files.length - missing.length;
      const allDone = missing.length === 0;

      const btnLabel = allDone
        ? (en ? `✓ All Saved Offline (${files.length}/${files.length})` : `✓ كل الملفات محفوظة أوفلاين (${files.length}/${files.length})`)
        : savedCount > 0
          ? (en ? `📥 Download Remaining Offline (${missing.length} left)` : `📥 تحميل الباقي أوفلاين (${missing.length} متبقي من ${files.length})`)
          : (en ? `📥 Save Full Course Offline (${files.length} files)` : `📥 تحميل المقرر كامل أوفلاين (${files.length} ملف)`);

      const subText = allDone
        ? (en ? "Ready for study anytime without internet." : "جميع ملفات المقرر محفوظة على جهازك وتعمل بدون إنترنت.")
        : savedCount > 0
          ? (en ? `${savedCount} already saved — only ${missing.length} new files will be downloaded.` : `محفوظ لديك ${savedCount} من ${files.length} — سيتم تحميل الـ ${missing.length} ملفات المتبقية فقط.`)
          : (en ? "Save all lectures & sheets once to open them anytime offline." : "احفظ كل المحاضرات والشيتات بضغطة واحدة لفتحها لاحقاً بدون إنترنت.");

      container.innerHTML = `
        <div class="muc-offpack-card" style="background:var(--surface,#fff);border:1.5px solid ${allDone ? "#86efac" : "var(--border,#e2e8f0)"};border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div style="min-width:0;flex:1;">
              <div style="font-size:13.5px;font-weight:800;color:var(--text,#0f172a);display:flex;align-items:center;gap:6px;">
                <span>${allDone ? "✅" : "📦"}</span>
                <span>${en ? "Offline Study Pack" : "حزمة المذاكرة أوفلاين"}</span>
              </div>
              <div id="mop-sub" style="font-size:12px;color:var(--text-sub,#64748b);margin-top:2px;">${subText}</div>
            </div>
            <button id="mop-btn" type="button" style="background:${allDone ? "#166534" : "#8b1a2b"};color:#fff;border:none;padding:9px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap;">
              ${btnLabel}
            </button>
          </div>
          <div id="mop-prog-wrap" style="display:none;flex-direction:column;gap:5px;">
            <div style="background:rgba(148,163,184,0.22);border-radius:999px;height:7px;overflow:hidden;">
              <div id="mop-prog-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#16a34a,#22c55e);transition:width .25s ease;"></div>
            </div>
            <div id="mop-prog-txt" style="font-size:11.5px;font-weight:700;color:var(--text-sub,#64748b);"></div>
          </div>
        </div>
      `;

      const btn = container.querySelector("#mop-btn");
      const progWrap = container.querySelector("#mop-prog-wrap");
      const progBar = container.querySelector("#mop-prog-bar");
      const progTxt = container.querySelector("#mop-prog-txt");

      btn.onclick = async () => {
        if (busy) return;
        const freshSet = await getCachedPathSet();
        const toDownload = files.filter((f) => !freshSet.has(f.url) && !freshSet.has(fileIdKey(f.url)));

        if (toDownload.length === 0) {
          notify(
            en
              ? `You have already downloaded all ${files.length} files of this course offline!`
              : `أنت بالفعل محمّل جميع ملفات هذا المقرر أوفلاين بالكامل (${files.length}/${files.length})!`,
            "ok"
          );
          return;
        }

        if (!navigator.onLine) {
          notify(
            en
              ? `You are offline. Connect to the internet to download the remaining ${toDownload.length} file(s).`
              : `أنت غير متصل بالإنترنت حالياً — اتصل بالنت لتحميل الـ ${toDownload.length} ملفات المتبقية.`,
            "warn"
          );
          return;
        }

        busy = true;
        btn.disabled = true;
        btn.style.opacity = "0.75";
        progWrap.style.display = "flex";
        progBar.style.width = "6%";

        let okCnt = 0;
        let failCnt = 0;
        try {
          const cache = await caches.open(OFFLINE_CACHE);
          await ensurePdfEngineCached(cache);

          for (let i = 0; i < toDownload.length; i++) {
            const item = toDownload[i];
            progTxt.textContent = en
              ? `Downloading ${i + 1} of ${toDownload.length}: ${item.title}`
              : `جاري تحميل ${i + 1} من ${toDownload.length} المتبقية: ${item.title}`;
            btn.textContent = en
              ? `⏳ Saving (${i + 1}/${toDownload.length})...`
              : `⏳ جاري الحفظ (${i + 1}/${toDownload.length})...`;

            try {
              const res = await fetch(item.url);
              if (!res.ok) throw new Error("HTTP " + res.status);
              await cache.put(item.url, res.clone());
              freshSet.add(item.url); freshSet.add(fileIdKey(item.url));
              okCnt++;
            } catch {
              failCnt++;
            }
            const pct = Math.round(((i + 1) / toDownload.length) * 100);
            progBar.style.width = pct + "%";
          }

          markLinkBadges(freshSet);
          if (failCnt === 0) {
            notify(
              en
                ? `Saved ${okCnt} file(s) offline! The full course is now available without internet.`
                : `تم حفظ ${okCnt} ملف بنجاح! المقرر بالكامل متاح الآن للمذاكرة أوفلاين بدون إنترنت.`,
              "ok"
            );
          } else {
            notify(
              en
                ? `Saved ${okCnt} file(s), but ${failCnt} failed. Tap again to retry the remaining files.`
                : `تم حفظ ${okCnt} ملف، وتعذر تحميل ${failCnt} ملف. اضغط مرة أخرى لاستكمال الباقي.`,
              "warn"
            );
          }
        } catch (err) {
          notify(en ? "Offline save failed: " + err.message : "تعذر الحفظ الأوفلاين: " + err.message, "err");
        } finally {
          busy = false;
          await renderBar();
        }
      };
    }

    await renderBar();
  }

  window.MUC_OFFLINE_BATCH = { mountCourseOfflineBar };
})();
