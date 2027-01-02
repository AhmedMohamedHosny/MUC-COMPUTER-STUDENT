// MUC CSAI Student Forced OTA Auto-Updater (v10.18)
// Preserves offline saved lectures ("muc-csai-offline-files-v1") 100%, nukes stale app caches & reloads cleanly!
(function () {
  const VER_KEY = "muc_student_app_ver_v1";
  const OFFLINE_FILES_CACHE = "muc-csai-offline-files-v1";
  let lastCheckMs = 0;
  let updating = false;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);

  try {
    const u = new URL(location.href);
    if (u.searchParams.has("u")) {
      u.searchParams.delete("u");
      history.replaceState(history.state, "", u.pathname + (u.search || "") + (u.hash || ""));
    }
  } catch {}

  function showUpdatingOverlay(customNote) {
    if (document.getElementById("muc-force-upd-ov")) return;
    const ov = document.createElement("div");
    ov.id = "muc-force-upd-ov";
    ov.dir = isEn() ? "ltr" : "rtl";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:linear-gradient(155deg,#18090e,#0d1017);color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:inherit;";
    ov.innerHTML = `
      <div style="max-width:360px;width:100%;background:rgba(255,255,255,0.05);border:1px solid rgba(212,168,67,0.4);border-radius:22px;padding:26px 22px;box-shadow:0 24px 64px rgba(0,0,0,0.55);">
        <div style="width:58px;height:58px;border-radius:16px;background:rgba(139,26,43,0.3);border:1.5px solid #D4A843;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FDE68A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
        </div>
        <h3 style="margin:0 0 8px;font-size:17px;font-weight:900;color:#FDE68A;">${L("\u062c\u0627\u0631\u064a \u062a\u0646\u0632\u064a\u0644 \u0627\u0644\u062a\u062d\u062f\u064a\u062b \u0627\u0644\u062c\u062f\u064a\u062f...", "Installing New Update...")}</h3>
        <p style="margin:0 0 18px;font-size:13px;color:#cbd5e1;line-height:1.65;">${customNote || L("\u062a\u0645 \u0625\u0637\u0644\u0627\u0642 \u0646\u0633\u062e\u0629 \u0645\u062d\u062f\u0651\u062b\u0629 \u0645\u0646 \u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628 \u2014 \u062c\u0627\u0631\u064a \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u062a\u0637\u0628\u064a\u0642 \u062a\u0644\u0642\u0627\u0626\u064a\u0627\u064b (\u0645\u0644\u0641\u0627\u062a\u0643 \u0627\u0644\u0623\u0648\u0641\u0644\u0627\u064a\u0646 \u0645\u062d\u0641\u0648\u0638\u0629 \u0628\u0623\u0645\u0627\u0646).", "Updating the Student Portal automatically. Your saved offline files stay safe.")}</p>
        <div style="height:7px;background:rgba(255,255,255,0.12);border-radius:999px;overflow:hidden;">
          <div style="height:100%;width:72%;background:linear-gradient(90deg,#981829,#D4A843,#22c55e);border-radius:999px;"></div>
        </div>
      </div>`;
    document.body.appendChild(ov);
  }

  async function applyForcedUpdate(serverVer, note) {
    if (updating) return;
    updating = true;
    showUpdatingOverlay(note);
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys.filter((k) => k !== OFFLINE_FILES_CACHE).map((k) => caches.delete(k).catch(() => {}))
        );
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister().catch(() => {})));
      }
    } catch {}

    try { localStorage.setItem(VER_KEY, String(serverVer)); } catch {}
    setTimeout(() => {
      location.replace(location.pathname + "?u=" + encodeURIComponent(String(serverVer)));
    }, 650);
  }

  async function checkAppVersion(forceNow = false) {
    if (updating || !navigator.onLine) return;
    const now = Date.now();
    if (!forceNow && now - lastCheckMs < 45000) return;
    lastCheckMs = now;
    try {
      const res = await fetch("/api/app/version?t=" + now, { cache: "no-store" });
      if (!res.ok) return;
      const d = await res.json().catch(() => null);
      if (!d || !d.version) return;
      const serverVer = Number(d.version) || 1;
      const localRaw = localStorage.getItem(VER_KEY);

      if (!localRaw) {
        if (Number(d.forcedAt || 0) > 0) {
          await applyForcedUpdate(serverVer, d.note || "");
        } else {
          localStorage.setItem(VER_KEY, String(serverVer));
        }
        return;
      }

      const localVer = Number(localRaw) || 0;
      if (serverVer > localVer) {
        await applyForcedUpdate(serverVer, d.note || "");
      }
    } catch {}
  }

  if ("serviceWorker" in navigator) {
    let swReloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (swReloaded || updating) return;
      swReloaded = true;
      location.reload();
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkAppVersion(false);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistration().then((r) => r && r.update().catch(() => {})).catch(() => {});
      }
    }
  });
  window.addEventListener("online", () => checkAppVersion(true));

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(() => checkAppVersion(true), 700));
  } else {
    setTimeout(() => checkAppVersion(true), 700);
  }
})();
