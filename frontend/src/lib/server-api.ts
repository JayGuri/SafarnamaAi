import "server-only";
import { cache } from "react";

/**
 * Reads a public API resource while rendering on the server, so shared plans and listings arrive as HTML with
 * their own titles. "missing" is a real 404; null means the API didn't answer in time (a free host may be waking
 * up), and the browser then loads the page's data itself.
 */
export const serverGet = cache(async <T,>(path: string, revalidate = 60): Promise<T | "missing" | null> => {
  const base = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");
  const secret = process.env.PROXY_SECRET;
  try {
    const res = await fetch(`${base}/api${path}`, {
      headers: secret ? { "x-proxy-secret": secret } : {},
      next: { revalidate },
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 404) return "missing";
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}) as <T>(path: string, revalidate?: number) => Promise<T | "missing" | null>;
