// MUC CSAI Console & DevTools Shield (Owner Unlock: ?dev=MUC2026 or Ctrl+Alt+Shift+D)
(function () {
  const KEY = "muc_owner_dev_unlocked";
  const SECRET = "MUC2026";
  try {
    const p = new URLSearchParams(location.search).get("dev");
    if (p === SECRET) {
      sessionStorage.setItem(KEY, "1");
      try {
        const u = new URL(location.href);
        u.searchParams.delete("dev");
        history.replaceState({}, "", u.pathname + u.search + u.hash);
      } catch {}
    } else if (p === "0") {
      sessionStorage.removeItem(KEY);
    }
  } catch {}

  const isOwner = () => sessionStorage.getItem(KEY) === "1" || location.hostname === "localhost" || location.hostname === "127.0.0.1";

  // Owner secret shortcut: Ctrl + Alt + Shift + D
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.altKey && e.shiftKey && (e.key === "D" || e.key === "d")) {
      if (sessionStorage.getItem(KEY) === "1") {
        sessionStorage.removeItem(KEY);
        alert("Dev Shield Re-Locked");
      } else {
        sessionStorage.setItem(KEY, "1");
        alert("Owner Dev Mode Unlocked");
      }
      location.reload();
      return;
    }
    if (isOwner()) return;
    const k = (e.key || "").toUpperCase();
    if (
      k === "F12" ||
      (e.ctrlKey && e.shiftKey && ["I", "J", "C", "K"].includes(k)) ||
      (e.ctrlKey && (k === "U" || k === "S"))
    ) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  }, true);

  if (!isOwner()) {
    const noop = function () {};
    try {
      for (const m of ["log", "info", "warn", "debug", "table", "dir", "trace", "group", "groupCollapsed"]) {
        if (typeof console[m] === "function") console[m] = noop;
      }
    } catch {}
  }
})();
