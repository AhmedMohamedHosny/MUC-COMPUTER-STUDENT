// MUC CSAI Native Swipe-Back & OS Back Gesture + Exit Confirmation (v10.14)
(function () {
  let exitModalOpen = false;
  let allowingExit = false;
  let guardArmed = false;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);

  function armHistoryGuard() {
    if (guardArmed) return;
    try {
      // Base sentinel + active state so OS Back/Swipe-Back fires popstate instead of instantly closing the site
      history.replaceState({ mucGuard: "base" }, "", location.href);
      history.pushState({ mucGuard: "app", ts: Date.now() }, "", location.href);
      guardArmed = true;
    } catch {}
  }

  function closeTopModalIfAny() {
    // 1. Exit Confirm modal itself
    const ex = document.getElementById("muc-exit-confirm-modal");
    if (ex) { ex.remove(); exitModalOpen = false; return true; }

    // 2. PDF Study Studio Viewer
    const fv = document.getElementById("muc-file-viewer-modal");
    if (fv) {
      if (fv.classList.contains("mfv-fullscreen") && typeof fv.__mucExitFs === "function") {
        fv.__mucExitFs();
      } else {
        const cl = fv.querySelector("#mfv-close");
        if (cl) cl.click();
        else fv.remove();
      }
      return true;
    }

    // 3. Legal / Confirm / Generic overlays
    for (const id of ["muc-legal-modal", "mfv-text-modal", "muc-sec-audit-box"]) {
      const m = document.getElementById(id);
      if (m) { m.remove(); return true; }
    }

    // 4. Quiz modal -> trigger safe exit button (shows submit warning)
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
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483640;background:rgba(10,12,16,0.72);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:18px;animation:mucFadeIn .16s ease;";
    ov.innerHTML = `
      <div style="background:${bg};color:${fg};border:1px solid ${brd};border-radius:20px;max-width:360px;width:100%;padding:22px 20px;box-shadow:0 24px 64px rgba(0,0,0,0.45);text-align:center;">
        <div style="width:48px;height:48px;border-radius:15px;background:rgba(139,26,43,0.14);color:#8b1a2b;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;font-size:22px;">🚪</div>
        <h3 style="margin:0 0 6px;font-size:16.5px;font-weight:900;">${L("هل أنت متأكد من الخروج من الموقع؟", "Exit Student Portal?")}</h3>
        <p style="margin:0 0 18px;font-size:13px;color:${sub};line-height:1.65;">${L("أنت الآن في الصفحة الرئيسية لبوابة الطالب. هل تريد مغادرة البوابة؟", "You are on the home screen. Are you sure you want to leave?")}</p>
        <div style="display:flex;gap:10px;">
          <button type="button" id="mec-stay" style="flex:1;padding:11px 14px;border-radius:12px;border:1px solid ${brd};background:${secBg};color:${fg};font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;">${L("البقاء في الموقع", "Stay")}</button>
          <button type="button" id="mec-leave" style="flex:1;padding:11px 14px;border-radius:12px;border:none;background:#8b1a2b;color:#fff;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;">${L("نعم، خروج", "Yes, Exit")}</button>
        </div>
      </div>`;
    document.body.appendChild(ov);

    const closeStay = () => {
      ov.remove();
      exitModalOpen = false;
    };
    ov.querySelector("#mec-stay").onclick = closeStay;
    ov.onclick = (e) => { if (e.target === ov) closeStay(); };
    ov.querySelector("#mec-leave").onclick = () => {
      allowingExit = true;
      exitModalOpen = false;
      ov.remove();
      try { window.close(); } catch {}
      setTimeout(() => {
        try { history.go(-2); } catch { history.back(); }
      }, 40);
    };
  }

  function handleStepBack() {
    if (closeTopModalIfAny()) return;
    if (typeof window.MUC_STEP_BACK === "function") {
      const stepped = window.MUC_STEP_BACK();
      if (stepped) return;
    }
    showExitConfirmModal();
  }

  // 1) OS Back Gesture / Android Back Button via popstate
  window.addEventListener("popstate", () => {
    if (allowingExit) return;
    // Immediately re-push guard so browser stays inside the portal while we step back or ask confirmation
    try { history.pushState({ mucGuard: "app", ts: Date.now() }, "", location.href); } catch {}
    handleStepBack();
  });

  // 2) Smooth In-App Horizontal Swipe-Back Gesture (with Native Edge Arrow Indicator)
  let swActive = false;
  let swSide = "right"; // "left" | "right"
  let swStartX = 0;
  let swStartY = 0;
  let swDx = 0;
  let swLocked = false;
  let pillEl = null;

  function ensurePill() {
    if (pillEl) return pillEl;
    pillEl = document.createElement("div");
    pillEl.id = "muc-swipe-pill";
    pillEl.style.cssText = "position:fixed;top:50%;z-index:2147483630;width:42px;height:42px;border-radius:50%;background:rgba(139,26,43,0.92);color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;box-shadow:0 8px 24px rgba(0,0,0,0.34);pointer-events:none;opacity:0;transition:opacity .12s ease;transform:translateY(-50%);";
    document.body.appendChild(pillEl);
    return pillEl;
  }

  function isInsideHorizontalScrollOrInput(target) {
    if (!target || !target.closest) return false;
    if (document.getElementById("muc-file-viewer-modal")) return true; // Never interfere with PDF Studio pan/draw!
    if (target.closest("input, textarea, select, [contenteditable='true'], .chips-row, .course-tabs, table, .mat-actions")) return true;
    return false;
  }

  document.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || exitModalOpen) return;
    if (isInsideHorizontalScrollOrInput(e.target)) return;
    const t = e.touches[0];
    const w = window.innerWidth || 390;
    // Allow natural swipe-back starting near either edge (48px zone) OR anywhere horizontally with strict angle
    if (t.clientX <= 48) {
      swActive = true; swSide = "left";
    } else if (t.clientX >= w - 48) {
      swActive = true; swSide = "right";
    } else {
      // Mid-screen horizontal swipe also supported (needs longer travel & strict horizontal lock)
      swActive = true; swSide = "mid";
    }
    swStartX = t.clientX;
    swStartY = t.clientY;
    swDx = 0;
    swLocked = false;
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!swActive || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - swStartX;
    const dy = t.clientY - swStartY;

    if (!swLocked) {
      if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx) * 0.75) {
        swActive = false;
        return;
      }
      const validDir =
        (swSide === "left" && dx > 14) ||
        (swSide === "right" && dx < -14) ||
        (swSide === "mid" && Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 2.2);
      if (validDir) swLocked = true;
      else return;
    }

    swDx = dx;
    const dist = Math.abs(dx);
    const threshold = swSide === "mid" ? 105 : 70;
    const prog = Math.min(1, dist / threshold);
    const p = ensurePill();
    const fromRight = dx < 0;
    p.textContent = fromRight ? "→" : "←";
    p.style.left = fromRight ? "auto" : `${Math.round(8 + prog * 18)}px`;
    p.style.right = fromRight ? `${Math.round(8 + prog * 18)}px` : "auto";
    p.style.opacity = String((0.25 + prog * 0.75).toFixed(2));
    p.style.background = prog >= 1 ? "#15803d" : "rgba(139,26,43,0.92)";
  }, { passive: true });

  const endSwipe = () => {
    if (!swActive) return;
    const threshold = swSide === "mid" ? 105 : 70;
    const triggered = swLocked && Math.abs(swDx) >= threshold;
    swActive = false;
    swLocked = false;
    swDx = 0;
    if (pillEl) pillEl.style.opacity = "0";
    if (triggered) {
      if (navigator.vibrate) try { navigator.vibrate(10); } catch {}
      handleStepBack();
    }
  };
  document.addEventListener("touchend", endSwipe, { passive: true });
  document.addEventListener("touchcancel", endSwipe, { passive: true });

  // Arm history guard on first user interaction & on load (browsers require gesture for reliable popstate on some engines)
  armHistoryGuard();
  document.addEventListener("pointerdown", armHistoryGuard, { once: true, passive: true });
})();
