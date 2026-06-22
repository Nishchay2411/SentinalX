export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

/**
 * Thin wrapper around fetch that:
 *  - prefixes every call with the API's base URL (client and server run
 *    on different origins/ports in dev — Next.js's relative `fetch("/api/...")`
 *    doesn't work here)
 *  - always sends credentials, since auth is a httpOnly cookie set by
 *    the Express server, not a bearer token
 *  - sets Content-Type: application/json automatically when a body is
 *    present, unless the caller already set their own headers
 */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const hasBody = init.body !== undefined;
  return fetch(`${API_URL}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
}
