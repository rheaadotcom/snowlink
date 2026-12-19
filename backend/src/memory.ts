import { RequestError } from './http.ts'
import type { SnapshotRepository } from './repository.ts'
import type { SnapshotItem } from './snapshots.ts'

// Only the opt-in loopback adapter and tests import this store. Never a DynamoDB fallback.
export function memoryRepository(): SnapshotRepository {
  const items = new Map<string, SnapshotItem>()
  return {
    storage: 'memory',
    async put(item) {
      for (const [id, saved] of items) {
        if (saved.expiresAt <= Date.now() / 1000) items.delete(id)
      }
      if (items.has(item.id)) throw new RequestError(409, 'SNAPSHOT_CONFLICT', 'Try saving again.')
      if (items.size >= 100) throw new RequestError(503, 'STORAGE_FULL', 'Restart the local test server to clear storage.')
      items.set(item.id, structuredClone(item))
    },
    async get(id) {
      return structuredClone(items.get(id))
    },
  }
}
