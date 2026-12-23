interface Env { API_ORIGIN: string }

export const onRequest = async ({ request, env }: { request: Request; env: Env }) => {
  const base = env.API_ORIGIN?.replace(/\/$/, "");
  if (!base) return Response.json({ error: "API_ORIGIN belum dikonfigurasi." }, { status: 503 });
  const incoming = new URL(request.url);
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== incoming.origin) return Response.json({ error: "Permintaan lintas situs ditolak." }, { status: 403 });
      } catch {
        return Response.json({ error: "Origin tidak valid." }, { status: 403 });
      }
    }
  }
  const target = new URL(incoming.pathname + incoming.search, base);
  const headers = new Headers(request.headers);
  headers.delete("origin");
  headers.delete("host");
  const upstream = new Request(target, { method: request.method, headers, body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body, redirect: "manual" });
  const response = await fetch(upstream);
  const outgoing = new Headers(response.headers);
  outgoing.delete("access-control-allow-origin");
  outgoing.delete("access-control-allow-credentials");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: outgoing });
};
