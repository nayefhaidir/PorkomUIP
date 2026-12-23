const apiOrigin = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export function apiFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  let target = input;
  if (typeof input === "string" && input.startsWith("/api/") && apiOrigin) target = `${apiOrigin}${input}`;
  return fetch(target, { ...init, credentials: init.credentials ?? "include" });
}

export async function apiItems<T>(path: string, query: URLSearchParams = new URLSearchParams()): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  while (true) {
    const params = new URLSearchParams(query);
    params.set("page", String(page));
    params.set("pageSize", "100");
    const response = await apiFetch(`/api/${path.replace(/^\/+/, "")}?${params}`);
    const result = await response.json() as { items?: T[]; total?: number; error?: string };
    if (!response.ok || !Array.isArray(result.items)) throw new Error(result.error ?? "Daftar data gagal dimuat.");
    items.push(...result.items);
    if (!result.items.length || items.length >= (result.total ?? items.length)) break;
    page++;
  }
  return items;
}
