/* eslint-disable @typescript-eslint/ban-ts-comment */
const browserHost =
  typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
const BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  `http://${browserHost}:5000`
).replace(/\/$/, "");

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
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, options);
  } catch {
    throw new Error(`No se pudo conectar con la API en ${BASE}. Verifique que Flask este ejecutandose.`);
  }
  return handleRes(res);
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
