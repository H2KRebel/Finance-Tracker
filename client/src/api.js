const API = "/api";
let authToken = localStorage.getItem("auth_token") || "";

export function setAuthToken(token) {
  authToken = token || "";
  if (authToken) localStorage.setItem("auth_token", authToken);
  else localStorage.removeItem("auth_token");
}

export function getAuthToken() {
  return authToken;
}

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

export function sendJSON(path, method, body) {
  return fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: body != null ? JSON.stringify(body) : undefined,
  }).then(handle);
}

export function postJSON(path, body) {
  return sendJSON(path, "POST", body);
}

export function uploadCSV(file) {
  const fd = new FormData();
  fd.append("file", file);
  return fetch(`${API}/import/csv`, {
    method: "POST",
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    body: fd,
  }).then(handle);
}

export function del(path) {
  return fetch(`${API}${path}`, {
    method: "DELETE",
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
  }).then(handle);
}

export function getJSON(path) {
  return fetch(`${API}${path}`, {
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
  }).then(handle);
}
