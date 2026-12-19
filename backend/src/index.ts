import type { HttpEvent } from './http.ts'
import { route } from './router.ts'

export async function handler(event: HttpEvent) {
  return route(event, {
    source: process.env.AWS_LAMBDA_FUNCTION_NAME ? 'aws-lambda' : 'local-api',
    allowedOrigins: process.env.ALLOWED_ORIGINS ?? '',
  })
}
