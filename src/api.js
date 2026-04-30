const BASE    = import.meta.env.VITE_API_URL ?? "";
const SECRET  = import.meta.env.VITE_API_SECRET ?? "";

function headers() {
  return {
    "Content-Type": "application/json",
    ...(SECRET ? { Authorization: `Bearer ${SECRET}` } : {}),
  };
}

async function request(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: headers() });
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return res.json();
}

export const api = {
  list:   ()       => request("/api/entries"),
  create: (entry)  => request("/api/entries", { method: "POST", body: JSON.stringify(entry) }),
  remove: (id)     => request(`/api/entries/${id}`, { method: "DELETE" }),
};
