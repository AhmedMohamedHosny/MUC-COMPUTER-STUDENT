// MUC CSAI Clean File Proxy (/files/d/<driveId>/<name> & /files/w/<fileId>/<name>)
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
  const isDownload = new URL(context.request.url).searchParams.get("dl") === "1";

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
  const ct = res.headers.get("content-type") || "";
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

  const finalType = guessContentType(safeName, res.headers.get("content-type"));
  const headers = new Headers();
  headers.set("Content-Type", finalType);
  headers.set("Content-Disposition", `${isDownload ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(safeName)}`);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-MUC-Source", "portal");

  return new Response(res.body, { status: 200, headers });
}
