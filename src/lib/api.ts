/** Backend base URL. Tolerates a trailing slash and a missing "/api" suffix. */
export const API_URL = (() => {
  const raw = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").trim().replace(/\/+$/, "");
  return raw.endsWith("/api") ? raw : `${raw}/api`;
})();
const TOKEN_KEY = "fm_token";

export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Fetch wrapper: adds JWT, parses JSON, turns Nest validation errors into a readable message */
export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method || (opts.body ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your internet connection.", 0);
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "Something went wrong";
    if (res.status === 401 && token) {
      tokenStore.clear();
      window.dispatchEvent(new Event("fm:logout"));
    }
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

/** Download a file (e.g. Excel export) with the login token and save it in the browser */
export async function download(path: string, fallbackName: string) {
  const token = tokenStore.get();
  const res = await fetch(`${API_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    let msg = "Download failed";
    try { msg = (await res.json())?.message || msg; } catch { /* not JSON */ }
    throw new ApiError(Array.isArray(msg) ? msg.join(", ") : msg, res.status);
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") || "")?.[1] || fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Fetch a private file (e.g. payment screenshot) with the login token → object URL for <img> */
export async function fetchBlobUrl(path: string) {
  const token = tokenStore.get();
  const res = await fetch(`${API_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: "no-store" });
  if (!res.ok) {
    let msg = "Could not load file";
    try { msg = (await res.json())?.message || msg; } catch { /* not JSON */ }
    throw new ApiError(Array.isArray(msg) ? msg.join(", ") : msg, res.status);
  }
  return URL.createObjectURL(await res.blob());
}
