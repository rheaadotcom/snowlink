import { apiVersion, routes, type ApiResult, type ApiSource } from '../../src/types/api.ts'
import { allowedOrigin, readJson, reject, RequestError, respond, type HttpEvent, type HttpResponse } from './http.ts'
import { analyzeRisk, compare, health, simulate } from './services.ts'
import { allocationInput, riskInput } from './validation.ts'

interface Options {
  source: ApiSource
  allowedOrigins: string
}

const endpoints = new Map<string, (body: unknown) => unknown>([
  [routes.risk, body => analyzeRisk(riskInput(body))],
  [routes.simulate, body => simulate(allocationInput(body))],
  [routes.compare, body => compare(allocationInput(body))],
])

export function route(event: HttpEvent, options: Options): HttpResponse {
  const responseHeaders: Record<string, string> = {}
  try {
    const method = event?.requestContext?.http?.method
    if (event?.version !== '2.0' || typeof method !== 'string' || typeof event.rawPath !== 'string') {
      throw new RequestError(400, 'INVALID_EVENT', 'Expected an HTTP API payload version 2.0 event.')
    }

    const headers = new Map(Object.entries(event.headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]))
    const origin = headers.get('origin')
    if (origin !== undefined) {
      if (!allowedOrigin(origin, options.allowedOrigins)) {
        throw new RequestError(403, 'ORIGIN_DENIED', 'Origin is not allowed.')
      }
      responseHeaders['access-control-allow-origin'] = origin
    }

    const stage = event.requestContext.stage
    const path = stage && stage !== '$default' && event.rawPath.startsWith('/' + stage + '/')
      ? event.rawPath.slice(stage.length + 1) : event.rawPath
    const post = endpoints.get(path)
    if (!post && path !== routes.health) throw new RequestError(404, 'NOT_FOUND', 'Route not found.')
    const expected = post ? 'POST' : 'GET'
    if (method === 'OPTIONS' && origin) {
      const requested = headers.get('access-control-request-method')
      const extra = headers.get('access-control-request-headers')?.split(',')
        .some(name => name.trim().toLowerCase() !== 'content-type')
      if (requested !== expected || extra) throw new RequestError(403, 'PREFLIGHT_DENIED', 'Preflight is not allowed.')
      return respond(204, {
        ...responseHeaders,
        'access-control-allow-methods': expected,
        'access-control-allow-headers': 'Content-Type',
        'access-control-max-age': '600',
      })
    }
    if (method !== expected) {
      responseHeaders.allow = expected + ', OPTIONS'
      throw new RequestError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed for this route.')
    }
    const { source } = options
    if (!post) return respond(200, responseHeaders, health(source))
    const data = post(readJson(event, headers.get('content-type') ?? ''))
    return respond(200, responseHeaders, {
      apiVersion, source, synthetic: true, data,
    } satisfies ApiResult<unknown>)
  } catch (error) {
    return reject(error, responseHeaders)
  }
}
