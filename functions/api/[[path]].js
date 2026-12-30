// MUC CSAI Clean Same-Origin API Proxy (/api/* -> Cloudflare Worker on internal edge)
const WORKER_ORIGIN = "https://muc-csai-api.ahmedmohamedhosny100.workers.dev";

export async function onRequest(context) {
  const { request } = context;
  const reqUrl = new URL(request.url);
  const targetUrl = WORKER_ORIGIN + reqUrl.pathname + reqUrl.search;

  const fwdHeaders = new Headers();
  for (const h of ["content-type", "authorization", "x-device-id", "accept", "user-agent"]) {
    const val = request.headers.get(h);
    if (val) fwdHeaders.set(h, val);
  }
  fwdHeaders.set("Origin", "https://muc-csai-student.pages.dev");

  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) fwdHeaders.set("X-Forwarded-For", cfIp);

  const method = request.method.toUpperCase();
  const hasBody = !["GET", "HEAD", "OPTIONS"].includes(method);

  const upstreamRes = await fetch(targetUrl, {
    method,
    headers: fwdHeaders,
    body: hasBody ? request.body : undefined,
    redirect: "follow"
  });

  const resHeaders = new Headers(upstreamRes.headers);
  resHeaders.delete("access-control-allow-origin");
  resHeaders.set("Cache-Control", "no-store");
  resHeaders.set("X-MUC-Gateway", "portal");

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    statusText: upstreamRes.statusText,
    headers: resHeaders
  });
}
