const API = "/api";

async function handle(res) {
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      /* non-JSON body */
    }
  }
  if (!res.ok) {
    const msg = data?.error || res.statusText || "Request failed";
    throw new Error(msg);
  }
  return data;
}

export function getJSON(path) {
  return fetch(`${API}${path}`).then(handle);
}

export function sendJSON(path, method, body) {
  return fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body != null ? JSON.stringify(body) : undefined,
  }).then(handle);
}

export function uploadCSV(file) {
  const fd = new FormData();
  fd.append("file", file);
  return fetch(`${API}/import/csv`, { method: "POST", body: fd }).then(handle);
}

export function del(path) {
  return fetch(`${API}${path}`, { method: "DELETE" }).then(handle);
}
