import { API_BASE } from '../config'

export class ApiError extends Error {
  status: number
  code: string
  requestId?: string
  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message)
    this.status = status
    this.code = code
    this.requestId = requestId
  }
}

type Params = Record<string, string | number | boolean | string[] | undefined | null>

export function qs(params: Params): string {
  const u = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    if (Array.isArray(v)) v.forEach((x) => u.append(k, x)) // repeated params, never comma-joined (TECH §6)
    else u.append(k, String(v))
  }
  const s = u.toString()
  return s ? `?${s}` : ''
}

async function request<T>(method: 'GET' | 'POST', path: string, opts: { params?: Params; body?: unknown; signal?: AbortSignal; retries?: number } = {}): Promise<T> {
  const url = `${API_BASE}/api/v1${path}${qs(opts.params ?? {})}`
  let attempt = 0
  const retries = opts.retries ?? 1
  for (;;) {
    try {
      const res = await fetch(url, {
        method,
        signal: opts.signal,
        headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      })
      if (!res.ok) {
        let code = 'HTTP_' + res.status
        let msg = res.statusText
        let rid: string | undefined
        try {
          const j = await res.json()
          code = j.error?.code ?? code
          msg = j.error?.message ?? msg
          rid = j.error?.request_id
        } catch { /* non-JSON */ }
        throw new ApiError(res.status, code, msg, rid)
      }
      return (await res.json()) as T
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e
      // retry only transient errors (network / 5xx), never 4xx (TECH §11)
      const transient = !(e instanceof ApiError) || e.status >= 500
      if (!transient || attempt >= retries) throw e
      attempt += 1
      await new Promise((r) => setTimeout(r, 400 * attempt))
    }
  }
}

export const api = {
  get: <T,>(path: string, params?: Params, signal?: AbortSignal) => request<T>('GET', path, { params, signal }),
  post: <T,>(path: string, body: unknown, signal?: AbortSignal) => request<T>('POST', path, { body, signal }),
  exportUrl: (params: Params) => `${API_BASE}/api/v1/export/records${qs(params)}`,
}

export function isAbort(e: unknown) {
  return (e as Error)?.name === 'AbortError'
}
