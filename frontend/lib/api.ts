/* eslint-disable @typescript-eslint/ban-ts-comment */
const browserHost =
  typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
const configuredBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
const API_BASES = Array.from(new Set([
  configuredBase,
  `http://${browserHost}:5000`,
  "http://127.0.0.1:5000",
  "http://localhost:5000",
].filter((base): base is string => Boolean(base))));
const BASE = API_BASES[0];

async function handleRes(res: Response) {
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    const error = new Error(data?.error || data?.message || res.statusText || "Error en API");
    // @ts-ignore
    error.status = res.status;
    // @ts-ignore
    error.body = data;
    throw error;
  }
  return data;
}

async function fetchApi(path: string, options: RequestInit) {
  let lastError: unknown;
  for (const base of API_BASES) {
    try {
      const res = await fetch(`${base}${path}`, options);
      return handleRes(res);
    } catch (err) {
      lastError = err;
      if (err instanceof Error && err.name !== "TypeError") {
        throw err;
      }
    }
  }
  throw new Error(
    `No se pudo conectar con la API. Verifique que Flask este ejecutandose en ${BASE}.`
  );
}

export const api = {
  get: async (path: string) => {
    return fetchApi(path, {
      method: "GET",
      credentials: "include", 
      headers: { "Accept": "application/json" },
    });
  },

  post: async (path: string, body?: unknown) => {
    return fetchApi(path, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
  },

  put: async (path: string, body?: unknown) => {
    return fetchApi(path, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
  },

  del: async (path: string) => {
    return fetchApi(path, {
      method: "DELETE",
      credentials: "include",
    });
  },
};
