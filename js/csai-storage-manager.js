// MUC CSAI Student Offline Storage Manager (v9.5 - Bilingual Profile Widget)
(function () {
  const OFFLINE_CACHE = "muc-csai-offline-files-v1";
  const NOTES_PREFIX = "muc_pdf_study_v1_";

  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    return (localStorage.getItem("muc_lang") || "").toLowerCase().startsWith("en");
  }

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatBytes(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    if (b < 1024 * 1024 * 1024) return (b / (1024 * 1024)).toFixed(2) + " MB";
    return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }

  function extractNiceName(pathname) {
    const segs = String(pathname || "").split("/").filter(Boolean);
    const raw = segs.length >= 3 ? segs.slice(2).join("/") : segs[segs.length - 1] || "file.pdf";
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  function notify(msg, kind) {
    if (typeof window.mucShowAlert === "function") window.mucShowAlert(msg, kind || "ok");
    else alert(msg);
  }

  function scanNotes() {
    let count = 0;
    let bytes = 0;
    const keys = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(NOTES_PREFIX)) {
          const val = localStorage.getItem(k) || "";
          count++;
          bytes += val.length * 2;
          keys.push(k);
        }
      }
    } catch {}
    return { count, bytes, keys };
  }

  async function inspectOfflineStorage() {
    const files = [];
    let filesBytes = 0;
    let engineBytes = 0;

    if ("caches" in window) {
      try {
        const cache = await caches.open(OFFLINE_CACHE);
        const reqs = await cache.keys();
        for (const req of reqs) {
          const u = new URL(req.url);
          const res = await cache.match(req);
          if (!res) continue;
          let size = Number(res.headers.get("content-length")) || 0;
          if (!size) {
            try {
              const blob = await res.clone().blob();
              size = blob.size || 0;
            } catch {}
          }
          if (u.pathname.startsWith("/files/")) {
            files.push({
              url: req.url,
              pathname: u.pathname,
              name: extractNiceName(u.pathname),
              size
            });
            filesBytes += size;
          } else {
            engineBytes += size;
          }
        }
      } catch {}
    }

    files.sort((a, b) => b.size - a.size);
    const notes = scanNotes();

    let quota = null;
    if (navigator.storage && typeof navigator.storage.estimate === "function") {
      try {
        const est = await navigator.storage.estimate();
        if (est && est.quota) {
          quota = { usage: est.usage || 0, quota: est.quota };
        }
      } catch {}
    }

    return { files, filesBytes, engineBytes, notes, quota };
  }

  async function mount(container) {
    if (!container) return;
    const en = isEn();
    let listOpen = false;

    container.innerHTML = `
      <section class="section-block">
        <h2 class="t-section">${en ? "Offline Storage" : "إدارة التخزين الأوفلاين"}</h2>
        <div class="card" style="padding:16px;font-size:13px;color:var(--text-sub,#64748b);">
          ⏳ ${en ? "Calculating saved offline files..." : "جاري حساب مساحة الملفات المحفوظة..."}
        </div>
      </section>
    `;

    async function render() {
      const info = await inspectOfflineStorage();
      const totalSaved = info.files.length;
      const totalMB = formatBytes(info.filesBytes);
      const notesCount = info.notes.count;

      let quotaHtml = "";
      if (info.quota && info.quota.quota > 0) {
        const pct = Math.min(100, Math.max(1, Math.round((info.quota.usage / info.quota.quota) * 100)));
        quotaHtml = `
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:2px;">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-sub,#64748b);font-weight:600;">
              <span>${en ? "Device app storage" : "مساحة التطبيق على جهازك"}</span>
              <span dir="ltr">${formatBytes(info.quota.usage)} / ${formatBytes(info.quota.quota)}</span>
            </div>
            <div style="height:6px;background:rgba(148,163,184,0.22);border-radius:999px;overflow:hidden;">
              <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#16a34a,#0284c7);border-radius:999px;"></div>
            </div>
          </div>
        `;
      }

      const filesListHtml = totalSaved > 0 && listOpen
        ? `
          <div style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto;border-top:1px solid var(--border,#e2e8f0);padding-top:10px;">
            ${info.files.map((f, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;background:var(--surface-subtle,rgba(148,163,184,0.08));border-radius:10px;font-size:12.5px;">
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:700;color:var(--text,#0f172a);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">📄 ${esc(f.name)}</div>
                  <div style="font-size:11px;color:var(--text-sub,#64748b);" dir="ltr">${formatBytes(f.size)}</div>
                </div>
                <button type="button" class="msm-del-one" data-idx="${idx}" style="background:#fee2e2;color:#b91c1c;border:none;padding:5px 9px;border-radius:8px;font-size:11.5px;font-weight:800;cursor:pointer;font-family:inherit;flex-shrink:0;">
                  🗑️ ${en ? "Remove" : "حذف"}
                </button>
              </div>
            `).join("")}
          </div>
        `
        : "";

      container.innerHTML = `
        <section class="section-block">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <h2 class="t-section">📦 ${en ? "Offline Storage" : "إدارة التخزين الأوفلاين"}</h2>
            ${totalSaved > 0 ? `
              <button id="msm-toggle-list" type="button" style="background:transparent;border:1px solid var(--border,#e2e8f0);color:var(--text,#0f172a);padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;">
                ${listOpen ? (en ? "Hide list ▴" : "إخفاء القائمة ▴") : (en ? `View files (${totalSaved}) ▾` : `عرض الملفات (${totalSaved}) ▾`)}
              </button>
            ` : ""}
          </div>

          <div class="card" style="display:flex;flex-direction:column;gap:12px;padding:15px;">
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
              <div style="background:var(--surface-subtle,rgba(148,163,184,0.08));padding:10px 6px;border-radius:11px;">
                <div style="font-size:16px;font-weight:900;color:var(--text,#0f172a);">${totalSaved}</div>
                <div style="font-size:11px;color:var(--text-sub,#64748b);margin-top:2px;">${en ? "Saved Files" : "ملفات محفوظة"}</div>
              </div>
              <div style="background:var(--surface-subtle,rgba(148,163,184,0.08));padding:10px 6px;border-radius:11px;">
                <div style="font-size:15px;font-weight:900;color:#16a34a;" dir="ltr">${totalMB}</div>
                <div style="font-size:11px;color:var(--text-sub,#64748b);margin-top:2px;">${en ? "Used Space" : "المساحة"}</div>
              </div>
              <div style="background:var(--surface-subtle,rgba(148,163,184,0.08));padding:10px 6px;border-radius:11px;">
                <div style="font-size:16px;font-weight:900;color:#d97706;">${notesCount}</div>
                <div style="font-size:11px;color:var(--text-sub,#64748b);margin-top:2px;">${en ? "Study Notes" : "ملفات بملاحظات"}</div>
              </div>
            </div>

            ${quotaHtml}

            <div style="font-size:11.5px;color:var(--text-sub,#64748b);line-height:1.6;">
              ${en
                ? "Clearing offline files frees phone storage without signing you out or deleting your highlights & study notes."
                : "تفريغ ملفات الأوفلاين يوفّر مساحة على جهازك بدون تسجيل الخروج وبدون حذف تظليلاتك وملاحظاتك."}
            </div>

            ${filesListHtml}

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button id="msm-clear-files" type="button" ${totalSaved === 0 ? "disabled" : ""} style="flex:1;min-width:160px;background:${totalSaved === 0 ? "#94a3b8" : "#991b1b"};color:#fff;border:none;padding:9px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:${totalSaved === 0 ? "not-allowed" : "pointer"};opacity:${totalSaved === 0 ? ".55" : "1"};font-family:inherit;">
                🗑️ ${en ? "Clear Offline Files" : "تفريغ ملفات الأوفلاين"}
              </button>
              ${notesCount > 0 ? `
                <button id="msm-clear-notes" type="button" style="background:var(--surface-subtle,rgba(148,163,184,0.14));color:var(--text,#0f172a);border:1px solid var(--border,#e2e8f0);padding:9px 12px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;">
                  🧹 ${en ? "Clear Notes" : "مسح التظليلات"}
                </button>
              ` : ""}
            </div>
          </div>
        </section>
      `;

      const tog = container.querySelector("#msm-toggle-list");
      if (tog) {
        tog.onclick = () => {
          listOpen = !listOpen;
          render();
        };
      }

      container.querySelectorAll(".msm-del-one").forEach((b) => {
        b.onclick = async () => {
          const item = info.files[Number(b.dataset.idx)];
          if (!item || !("caches" in window)) return;
          const cache = await caches.open(OFFLINE_CACHE);
          await cache.delete(item.url);
          await cache.delete(item.pathname);
          notify(
            en ? `Removed "${item.name}" from offline storage.` : `تم حذف "${item.name}" من مساحة الأوفلاين.`,
            "ok"
          );
          render();
        };
      });

      const clrFilesBtn = container.querySelector("#msm-clear-files");
      if (clrFilesBtn && totalSaved > 0) {
        clrFilesBtn.onclick = async () => {
          const ok = window.mucConfirm
            ? await window.mucConfirm({
                title: en ? "Clear Offline Files" : "تفريغ ملفات الأوفلاين",
                message: en
                  ? `Remove all ${totalSaved} cached offline files (${totalMB})? Your highlights and notes will stay safe.`
                  : `هل تريد تفريغ كل الـ ${totalSaved} ملف أوفلاين (${totalMB}) لتوفير مساحة على جهازك؟ (يمكنك تحميلهم مجدداً ولن تُحذف ملاحظاتك).`,
                confirmText: en ? "Clear Files" : "تفريغ الملفات",
                danger: true
              })
            : true;
          if (!ok || !("caches" in window)) return;
          const cache = await caches.open(OFFLINE_CACHE);
          for (const f of info.files) {
            await cache.delete(f.url);
            await cache.delete(f.pathname);
          }
          notify(
            en ? `Freed ${totalMB} of offline storage!` : `تم تفريغ ${totalMB} من مساحة الأوفلاين بنجاح!`,
            "ok"
          );
          listOpen = false;
          render();
        };
      }

      const clrNotesBtn = container.querySelector("#msm-clear-notes");
      if (clrNotesBtn) {
        clrNotesBtn.onclick = async () => {
          const ok = window.mucConfirm
            ? await window.mucConfirm({
                title: en ? "Clear All Study Notes" : "مسح جميع التظليلات والملاحظات",
                message: en
                  ? `Delete all highlights, notes, and memory hide boxes across ${notesCount} file(s)?`
                  : `هل تريد مسح كل التظليلات والملاحظات ومربعات الحفظ في (${notesCount}) ملف؟ لا يمكن التراجع عن هذا الإجراء.`,
                confirmText: en ? "Clear Notes" : "مسح الكل",
                danger: true
              })
            : true;
          if (!ok) return;
          info.notes.keys.forEach((k) => {
            try { localStorage.removeItem(k); } catch {}
          });
          notify(
            en ? "All study annotations cleared." : "تم مسح جميع التظليلات والملاحظات بنجاح.",
            "ok"
          );
          render();
        };
      }
    }

    await render();
  }

  window.MUC_STORAGE_MGR = { mount };
})();
