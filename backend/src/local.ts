import { createServer } from 'node:http'
import { allowedOrigin, maxBytes, reject, tooLarge, type HttpResponse } from './http.ts'
import { memoryRepository } from './memory.ts'
import { route } from './router.ts'

const repository = process.env.SNOWLINK_LOCAL_SNAPSHOTS === 'memory' ? memoryRepository() : undefined
const port = Number(process.env.PORT ?? 8787)
const allowedOrigins = process.env.ALLOWED_ORIGINS ??
  'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173'

// Loopback only. Feed bytes through the same HTTP API v2 decoder as Lambda.
const server = createServer({ requestTimeout: 10_000 }, async (req, res) => {
  function send(result: HttpResponse) {
    res.writeHead(result.statusCode, result.headers)
    res.end(result.body)
  }

  try {
    const headers: Record<string, string> = {}
    for (const [name, value] of Object.entries(req.headers)) {
      if (typeof value === 'string') headers[name] = value
    }
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      size += chunk.length
      if (size > maxBytes) {
        req.resume()
        const origin = headers.origin
        const responseHeaders: Record<string, string> = { connection: 'close' }
        if (origin && allowedOrigin(origin, allowedOrigins)) responseHeaders['access-control-allow-origin'] = origin
        return send(reject(tooLarge(), responseHeaders))
      }
      chunks.push(chunk)
    }

    send(await route({
      version: '2.0', rawPath: (req.url ?? '').split('?')[0], headers,
      requestContext: { http: { method: req.method ?? '' } },
      body: Buffer.concat(chunks).toString('base64'), isBase64Encoded: true,
    }, { source: 'local-api', allowedOrigins, repository }))
  } catch (error) {
    if (!res.headersSent) send(reject(error, {}))
  }
})
server.listen(port, '127.0.0.1', () => console.log(`SnowLink local API on http://127.0.0.1:${port}`))
