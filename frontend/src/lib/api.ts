async function parseResponse<T>(resp: Response): Promise<T> {
  if (resp.redirected) {
    window.location.href = resp.url;
  }
  const text = await resp.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

export async function apiGet<T = unknown>(path: string): Promise<T> {
  const resp = await fetch(`./${path.replace(/^\.?\//, "")}`, {
    method: "GET",
    credentials: "same-origin",
  });
  return parseResponse<T>(resp);
}

export async function apiPost<T = unknown>(
  path: string,
  body: unknown
): Promise<T> {
  const resp = await fetch(`./${path.replace(/^\.?\//, "")}`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  return parseResponse<T>(resp);
}
