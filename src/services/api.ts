/** An API failure with a message that is safe to show. `fields` maps form fields to their problem. */
export class ApiError extends Error {
  status: number
  code: string
  fields?: Record<string, string>
  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  /** Anything else the endpoint reported about the list. */
  meta?: Record<string, unknown>
}

/** Calls the site's own /api. Throws ApiError with a readable message for network, server and validation errors. */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const { json, ...rest } = init
  const headers = new Headers(rest.headers)
  if (json !== undefined) headers.set('Content-Type', 'application/json')
  let res: Response
  try {
    res = await fetch(`/api${path}`, { ...rest, headers, body: json !== undefined ? JSON.stringify(json) : rest.body, credentials: 'same-origin' })
  } catch {
    throw new ApiError(0, 'network', 'We could not reach the server. Check your connection and try again.')
  }
  if (res.status === 204) return { data: undefined as T }
  const body = await res.json().catch(() => null)
  if (!res.ok || !body) {
    const e = body?.error
    throw new ApiError(res.status, e?.code ?? 'server_error', e?.message ?? 'Something went wrong on our side. Please try again in a moment.', e?.fields)
  }
  return body
}

export const toPage = <T,>({ data, meta }: { data: T[]; meta?: Record<string, unknown> }): Page<T> =>
  ({ items: data, total: Number(meta?.total ?? data.length), page: Number(meta?.page ?? 1), pageSize: Number(meta?.pageSize ?? data.length), meta })

/** One key per filled-in form, so a retried or double-clicked submission is stored once. */
export const newIdempotencyKey = () => crypto.randomUUID()
