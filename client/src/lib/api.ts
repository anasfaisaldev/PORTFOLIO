const base = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export class ApiError extends Error {
  constructor(message: string, public status = 0, public fields: Record<string,string> = {}) { super(message); this.name = 'ApiError'; }
}
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15_000);
  const signal = options.signal;
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const res = await fetch(base + '/api' + path, {
      ...options, credentials: 'include', signal: controller.signal,
      headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) throw new ApiError('The server returned an unexpected response. Please try again.', res.status);
    const data = await res.json();
    if (!res.ok) throw new ApiError(data.message || 'Request failed. Please try again.', res.status, data.fields);
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    throw new ApiError(controller.signal.aborted ? 'The request timed out. Please try again.' : 'Unable to connect to the server. Please try again shortly.');
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
export const json = (method: string, body?: unknown): RequestInit => ({ method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
export const errorText = (error: unknown) => error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
export function safeUrl(value?: string) {
  if (!value) return '';
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
