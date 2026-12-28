export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  // Access 登入過期時會把 API 轉去登入頁，fetch 跟不過去，重新整理讓 Access 接手登入
  const r = await fetch(url, { ...init, redirect: 'manual' });
  if (r.type === 'opaqueredirect') {
    location.reload();
    throw new ApiError('Sign in required', 401);
  }
  const d = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw new ApiError(d.error ?? `HTTP ${r.status}`, r.status);
  return d as T;
}

export const postJSON = <T>(url: string, body: unknown) =>
  request<T>(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

export function triggerDownload(url: string, filename?: string) {
  const a = document.createElement('a');
  a.href = url;
  if (filename) a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
}
