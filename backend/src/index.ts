import type { HttpEvent } from './http.ts'
import { dynamoRepository } from './repository.ts'
import { route } from './router.ts'

export async function handler(event: HttpEvent) {
  return route(event, {
    source: process.env.AWS_LAMBDA_FUNCTION_NAME ? 'aws-lambda' : 'local-api',
    repository: dynamoRepository(process.env.SNOWLINK_TABLE_NAME),
    allowedOrigins: process.env.ALLOWED_ORIGINS ?? '',
  })
}
