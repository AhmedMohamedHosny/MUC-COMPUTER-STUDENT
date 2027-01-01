// MUC CSAI Native OS Back Gesture & Real-Gesture History Stack + Exit Confirmation (v10.16)
// Zero custom horizontal touch hijacking -> 100% smooth tab/chip scrolling on mobile!
(function () {
  let exitModalOpen = false;
  let allowingExit = false;
  let silentPopCount = 0;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);

  // Mark initial entry (depth 0) as the Exit Guard sentinel
  try {
    const cur = history.state;
    if (!cur || !cur.mucKind) {
      history.replaceState({ mucKind: "guard", depth: 0 }, "", location.href);
    }
  } catch {}

  function ensureBaseHomeEntry() {
    if (allowingExit) return;
    try {
      const st = history.state;
      if (!st || st.mucKind === "guard") {
        history.pushState({ mucKind: "screen", depth: 1, route: "home", selectedCourseId: "", courseTab: "overview" }, "", location.href);
      }
    } catch {}
  }

  window.MUC_HISTORY_PUSH = function (info) {
    if (allowingExit) return;
    try {
      ensureBaseHomeEntry();
      const cur = history.state || { depth: 1 };
      const next = {
        mucKind: info.mucKind || "screen",
        depth: (Number(cur.depth) || 1) + 1,
        route: info.route || "home",
        selectedCourseId: info.selectedCourseId || "",
        courseTab: info.courseTab || "overview",
        modalId: info.modalId || ""
      };
      if (
        cur.mucKind === next.mucKind &&
        cur.route === next.route &&
        cur.selectedCourseId === next.selectedCourseId &&
        cur.courseTab === next.courseTab &&
        cur.modalId === next.modalId
      ) {
        return;
      }
      history.pushState(next, "", location.href);
    } catch {}
  };

  window.MUC_HISTORY_POP_MODAL = function (modalId) {
    try {
      const st = history.state;
      if (st && st.mucKind === "modal" && (!modalId || st.modalId === modalId)) {
        silentPopCount++;
        history.back();
      }
    } catch {}
  };

  function closeTopModalIfAny() {
    const ex = document.getElementById("muc-exit-confirm-modal");
    if (ex) { ex.remove(); exitModalOpen = false; return true; }

    const dr = document.getElementById("cd-drawer-backdrop");
    if (dr) { dr.click(); return true; }

    const fv = document.getElementById("muc-file-viewer-modal");
    if (fv) {
      fv.dataset.mucClosedByPop = "1";
      if (fv.classList.contains("mfv-fullscreen") && typeof fv.__mucExitFs === "function") {
        fv.__mucExitFs();
      }
      const cl = fv.querySelector("#mfv-close");
      if (cl) cl.click();
      else fv.remove();
      return true;
    }

    for (const id of ["muc-legal-modal", "mfv-text-modal", "muc-sec-audit-box"]) {
      const m = document.getElementById(id);
      if (m) { m.remove(); return true; }
    }

    const qExit = document.getElementById("qr-exit");
    if (qExit) { qExit.click(); return true; }

    return false;
  }

  function showExitConfirmModal() {
    if (exitModalOpen) return;
    exitModalOpen = true;
    const isDark = document.body.classList.contains("dark") || localStorage.getItem("muc_theme") === "dark";
    const bg = isDark ? "#181b22" : "#ffffff";
    const fg = isDark ? "#eef1f6" : "#0f172a";
    const sub = isDark ? "#9ca3af" : "#475569";
    const brd = isDark ? "#2d3240" : "#e2e8f0";
    const secBg = isDark ? "#242936" : "#f1f5f9";

    const ov = document.createElement("div");
    ov.id = "muc-exit-confirm-modal";
    ov.dir = isEn() ? "ltr" : "rtl";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483640;background:rgba(10,12,16,0.76);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:18px;";
    ov.innerHTML = `
      <div style="background:${bg};color:${fg};border:1px solid ${brd};border-radius:20px;max-width:360px;width:100%;padding:22px 20px;box-shadow:0 24px 64px rgba(0,0,0,0.5);text-align:center;">
        <div style="width:48px;height:48px;border-radius:15px;background:rgba(139,26,43,0.14);color:#8b1a2b;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </div>
        <h3 style="margin:0 0 6px;font-size:16.5px;font-weight:900;">${L("\u0647\u0644 \u0623\u0646\u062a \u0645\u062a\u0623\u0643\u062f \u0645\u0646 \u0627\u0644\u062e\u0631\u0648\u062c \u0645\u0646 \u0627\u0644\u0645\u0648\u0642\u0639\u061f", "Exit Student Portal?")}</h3>
        <p style="margin:0 0 18px;font-size:13px;color:${sub};line-height:1.65;">${L("\u0623\u0646\u062a \u0627\u0644\u0622\u0646 \u0641\u064a \u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629 \u0644\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628. \u0647\u0644 \u062a\u0631\u064a\u062f \u0645\u063a\u0627\u062f\u0631\u0629 \u0627\u0644\u0628\u0648\u0627\u0628\u0629\u061f", "You are on the home screen. Are you sure you want to leave?")}</p>
        <div style="display:flex;gap:10px;">
          <button type="button" id="mec-stay" style="flex:1;padding:11px 14px;border-radius:12px;border:1px solid ${brd};background:${secBg};color:${fg};font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;">${L("\u0627\u0644\u0628\u0642\u0627\u0621 \u0641\u064a \u0627\u0644\u0645\u0648\u0642\u0639", "Stay")}</button>
          <button type="button" id="mec-leave" style="flex:1;padding:11px 14px;border-radius:12px;border:none;background:#8b1a2b;color:#fff;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;">${L("\u0646\u0639\u0645\u060c \u062e\u0631\u0648\u062c", "Yes, Exit")}</button>
        </div>
      </div>`;
    document.body.appendChild(ov);

    const closeStay = () => {
      ov.remove();
      exitModalOpen = false;
      ensureBaseHomeEntry();
    };
    ov.querySelector("#mec-stay").onclick = closeStay;
    ov.onclick = (e) => { if (e.target === ov) closeStay(); };
    ov.querySelector("#mec-leave").onclick = () => {
      allowingExit = true;
      exitModalOpen = false;
      ov.remove();
      try { window.close(); } catch {}
      setTimeout(() => {
        try { history.back(); } catch {}
      }, 20);
    };
  }

  window.addEventListener("popstate", (ev) => {
    if (allowingExit) return;
    if (silentPopCount > 0) {
      silentPopCount--;
      return;
    }

    const st = ev.state;
    if (closeTopModalIfAny()) {
      if (!st || st.mucKind === "guard") {
        try { history.pushState({ mucKind: "screen", depth: 1, route: "home", selectedCourseId: "", courseTab: "overview" }, "", location.href); } catch {}
      }
      return;
    }

    if (st && st.mucKind === "screen" && typeof window.MUC_RESTORE_HISTORY === "function") {
      window.MUC_RESTORE_HISTORY(st);
      return;
    }

    if (typeof window.MUC_STEP_BACK === "function" && window.MUC_STEP_BACK()) {
      return;
    }
    showExitConfirmModal();
  });

  const armOnGesture = () => ensureBaseHomeEntry();
  document.addEventListener("pointerdown", armOnGesture, { capture: true, passive: true });
  document.addEventListener("touchstart", armOnGesture, { capture: true, passive: true });
  document.addEventListener("keydown", armOnGesture, { capture: true, passive: true });
})();
