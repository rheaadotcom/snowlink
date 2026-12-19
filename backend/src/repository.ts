import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'
import type { SnapshotStorage } from '../../src/types/api.ts'
import type { SnapshotItem } from './snapshots.ts'
import { RequestError } from './http.ts'

export interface SnapshotRepository {
  readonly storage: SnapshotStorage
  put(item: SnapshotItem): Promise<void>
  get(id: string): Promise<unknown>
}

export function conflict() {
  return new RequestError(409, 'SNAPSHOT_CONFLICT', 'This identifier is already in use. Try saving again.')
}

function databaseError(error: unknown) {
  const name = error instanceof Error ? error.name : ''
  switch (name) {
    case 'ConditionalCheckFailedException':
      return conflict()
    case 'ThrottlingException':
    case 'RequestLimitExceeded':
    case 'ProvisionedThroughputExceededException':
      return new RequestError(429, 'STORAGE_BUSY', 'Simulation storage is busy. Wait a moment before retrying.')
    case 'AbortError':
    case 'TimeoutError':
      return new RequestError(504, 'STORAGE_TIMEOUT', 'Simulation storage did not respond in time.')
    case 'AccessDeniedException':
    case 'ResourceNotFoundException':
      return new RequestError(503, 'STORAGE_UNAVAILABLE', 'Simulation storage is unavailable.')
    default:
      return new RequestError(503, 'STORAGE_FAILURE', 'Simulation storage could not complete this request.')
  }
}

// The default credential chain uses the Lambda execution role. No explicit credentials,
// retry loops, table discovery or SDK payload logging.
let sharedClient: DynamoDBDocumentClient | undefined
function documentClient() {
  return sharedClient ??= DynamoDBDocumentClient.from(new DynamoDBClient({
    maxAttempts: 1,
    requestHandler: { connectionTimeout: 1500, requestTimeout: 5000 },
  }))
}

export function dynamoRepository(tableName: string | undefined, client?: DynamoDBDocumentClient): SnapshotRepository | undefined {
  const TableName = tableName?.trim()
  if (!TableName) return undefined

  return {
    storage: 'dynamodb',
    async put(item) {
      try {
        await (client ?? documentClient()).send(new PutCommand({
          TableName, Item: item, ConditionExpression: 'attribute_not_exists(id)',
        }), { abortSignal: AbortSignal.timeout(6000) })
      } catch (error) {
        throw databaseError(error)
      }
    },
    async get(id) {
      try {
        const { Item } = await (client ?? documentClient()).send(new GetCommand({
          TableName, Key: { id }, ConsistentRead: true,
        }), { abortSignal: AbortSignal.timeout(6000) })
        return Item
      } catch (error) {
        throw databaseError(error)
      }
    },
  }
}
