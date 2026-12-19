import type { ApiError } from '../../src/types/api.ts'

export const maxBytes = 128 * 1024

// Minimal HTTP API 2.0 proxy contract. Ignore unrelated gateway context.
export interface HttpEvent {
  version: '2.0'
  rawPath: string
  requestContext: { http: { method: string }; stage?: string }
  headers?: Record<string, string>
  body?: string
  isBase64Encoded?: boolean
}

export interface HttpResponse {
  statusCode: number
  headers: Record<string, string>
  isBase64Encoded: false
  body: string
}

export class RequestError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function respond(statusCode: number, headers: Record<string, string>, data?: unknown): HttpResponse {
  return {
    statusCode, isBase64Encoded: false, headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      vary: 'Origin',
      ...headers,
    },
    body: data === undefined ? '' : JSON.stringify(data),
  }
}

export function reject(error: unknown, headers: Record<string, string>) {
  // Never echo exception messages, input, headers or stack traces.
  const failure = error instanceof RequestError ? error
    : new RequestError(500, 'INTERNAL_ERROR', 'SnowLink could not process this request.')
  return respond(failure.status, headers, {
    error: { code: failure.code, message: failure.message },
  } satisfies ApiError)
}

export function allowedOrigin(origin: string, allowlist: string) {
  if (!allowlist.split(',').some(item => item.trim() === origin)) return false
  try {
    const url = new URL(origin)
    return ['https:', 'http:'].includes(url.protocol) && url.origin === origin && !origin.includes('*')
  } catch {
    return false
  }
}

export function tooLarge() {
  return new RequestError(413, 'PAYLOAD_TOO_LARGE', 'The request body must not exceed 128 KiB.')
}

export function readJson(event: HttpEvent, contentType: string): unknown {
  if (!/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(contentType.trim())) {
    throw new RequestError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send an application/json request.')
  }
  const { body, isBase64Encoded = false } = event
  if (typeof body !== 'string' || !body || typeof isBase64Encoded !== 'boolean') {
    throw new RequestError(400, 'INVALID_BODY', 'A JSON body is required.')
  }
  if (isBase64Encoded && body.length > 4 * Math.ceil(maxBytes / 3)) throw tooLarge()
  if (!isBase64Encoded && Buffer.byteLength(body) > maxBytes) throw tooLarge()
  try {
    if (!isBase64Encoded) return JSON.parse(body)
    const bytes = Buffer.from(body, 'base64')
    if (bytes.length > maxBytes) throw tooLarge()
    if (bytes.toString('base64') !== body) throw new Error()
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch (error) {
    if (error instanceof RequestError) throw error
    throw new RequestError(400, 'INVALID_JSON', 'Expected a valid UTF-8 JSON document.')
  }
}
