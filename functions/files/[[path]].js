// MUC CSAI Clean File Proxy + Cloudflare Edge Cache Shield (/files/d/<driveId>/<name> & /files/w/<fileId>/<name>)
const WORKER_ORIGIN = "https://muc-csai-api.ahmedmohamedhosny100.workers.dev";

function guessContentType(name, fallback) {
  const n = String(name || "").toLowerCase();
  if (n.endsWith(".pdf")) return "application/pdf";
  if (n.endsWith(".png")) return "image/png";
  if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
  if (n.endsWith(".webp")) return "image/webp";
  if (n.endsWith(".pptx")) return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  if (n.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (n.endsWith(".zip")) return "application/zip";
  return fallback || "application/octet-stream";
}

export async function onRequestGet(context) {
  const parts = Array.isArray(context.params.path) ? context.params.path : [context.params.path].filter(Boolean);
  if (parts.length < 2) {
    return new Response("Invalid file path", { status: 400 });
  }

  const kind = parts[0]; // "d" = Google Drive, "w" = Worker D1
  const id = decodeURIComponent(parts[1]);
  const rawName = parts[2] ? decodeURIComponent(parts.slice(2).join("/")) : "lecture.pdf";
  const safeName = rawName.replace(/[\r\n"]/g, "_");
  const reqUrl = new URL(context.request.url);
  const isDownload = reqUrl.searchParams.get("dl") === "1";

  // Normalized Edge Cache Key (shared between preview & download so Drive is hit ONCE per PoP)
  const cacheKey = new Request(reqUrl.origin + reqUrl.pathname, { method: "GET" });
  const edgeCache = typeof caches !== "undefined" && caches.default ? caches.default : null;

  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached && cached.ok) {
        const hitHeaders = new Headers(cached.headers);
        hitHeaders.set(
          "Content-Disposition",
          `${isDownload ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(safeName)}`
        );
        hitHeaders.set("X-MUC-Cache", "HIT");
        return new Response(cached.body, { status: 200, headers: hitHeaders });
      }
    } catch (_) {}
  }

  let upstreamUrl = "";
  if (kind === "d") {
    upstreamUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
  } else if (kind === "w") {
    upstreamUrl = `${WORKER_ORIGIN}/api/lms/files/${encodeURIComponent(id)}`;
  } else {
    return new Response("Unsupported source", { status: 400 });
  }

  let res = await fetch(upstreamUrl, { redirect: "follow" });

  // التعامل مع صفحة تأكيد الفيروسات لملفات Google Drive الكبيرة
  const ct = (res.headers.get("content-type") || "").toLowerCase();
  if (kind === "d" && ct.includes("text/html")) {
    const html = await res.text();
    const confirmMatch = html.match(/name="confirm"\s+value="([^"]+)"/i) || html.match(/confirm=([0-9A-Za-z_\-]+)/i);
    const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/i);
    if (confirmMatch) {
      let retryUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=${encodeURIComponent(confirmMatch[1])}`;
      if (uuidMatch) retryUrl += `&uuid=${encodeURIComponent(uuidMatch[1])}`;
      res = await fetch(retryUrl, { redirect: "follow" });
    } else {
      return new Response("File is not publicly accessible on Drive.", { status: 502 });
    }
  }

  if (!res.ok) {
    return new Response("File not found", { status: res.status });
  }

  // تأكد ألا نُخزّن صفحة خطأ HTML بالخطأ في كاش السيرفر
  const finalUpstreamCt = (res.headers.get("content-type") || "").toLowerCase();
  if (kind === "d" && finalUpstreamCt.includes("text/html")) {
    return new Response("Upstream returned HTML instead of file.", { status: 502 });
  }

  const finalType = guessContentType(safeName, res.headers.get("content-type"));
  const baseHeaders = new Headers();
  baseHeaders.set("Content-Type", finalType);
  baseHeaders.set("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(safeName)}`);
  baseHeaders.set("Cache-Control", "public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400");
  baseHeaders.set("X-MUC-Source", "portal");
  baseHeaders.set("X-MUC-Cache", "MISS");

  const cl = res.headers.get("content-length");
  if (cl) baseHeaders.set("Content-Length", cl);

  const baseRes = new Response(res.body, { status: 200, headers: baseHeaders });

  // حفظ نسخة في Cloudflare Edge Cache بالخلفية (مجاني تماماً ويحمي Google Drive وقت الامتحانات)
  if (edgeCache && context.waitUntil) {
    try {
      const lenNum = cl ? Number(cl) : 0;
      if (!lenNum || lenNum <= 50 * 1024 * 1024) {
        const toCache = baseRes.clone();
        context.waitUntil(edgeCache.put(cacheKey, toCache).catch(() => {}));
      }
    } catch (_) {}
  }

  if (!isDownload) {
    return baseRes;
  }
  const dlHeaders = new Headers(baseRes.headers);
  dlHeaders.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`);
  return new Response(baseRes.body, { status: 200, headers: dlHeaders });
}
