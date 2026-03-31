import { db, type WorkOrder } from '@/db'

const REQUEST_TIMEOUT_MS = 4000

interface ServerWorkOrder {
  id: number
  title: string
  priority: string
  dueDate: string
}

let syncInFlight: Promise<void> | null = null
let refreshInFlight: Promise<void> | null = null

function assertOk(res: Response): Response {
  if (!res.ok) {
    throw new Error(`Request failed with status ${res.status}`)
  }

  return res
}

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Browser is offline')
  }

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    })
  } finally {
    window.clearTimeout(timeoutId)
  }
}

function toLocalWorkOrder(workOrder: ServerWorkOrder): Omit<WorkOrder, 'id'> {
  return {
    serverId: workOrder.id,
    title: workOrder.title,
    priority: workOrder.priority,
    dueDate: workOrder.dueDate,
    _synced: true,
  }
}

async function upsertServerWorkOrder(workOrder: ServerWorkOrder): Promise<void> {
  const existing = await db.workOrders.where('serverId').equals(workOrder.id).first()
  const nextValue = toLocalWorkOrder(workOrder)

  if (existing?.id != null) {
    await db.workOrders.update(existing.id, nextValue)
    return
  }

  await db.workOrders.add(nextValue)
}

export async function refreshWorkOrders(): Promise<void> {
  if (refreshInFlight) {
    return refreshInFlight
  }

  refreshInFlight = (async () => {
    try {
      const res = assertOk(await fetchWithTimeout('/api/work-orders'))
      const remoteWorkOrders: ServerWorkOrder[] = await res.json()

      await db.transaction('rw', db.workOrders, async () => {
        for (const workOrder of remoteWorkOrders) {
          await upsertServerWorkOrder(workOrder)
        }
      })
    } finally {
      refreshInFlight = null
    }
  })()

  return refreshInFlight
}

export async function saveWorkOrder(
  payload: Omit<WorkOrder, 'id' | 'serverId' | '_synced'>,
): Promise<WorkOrder> {
  const id = await db.workOrders.add({
    ...payload,
    _synced: false,
  })

  void syncPending()

  return {
    id,
    ...payload,
    _synced: false,
  }
}

export async function syncPending(): Promise<void> {
  if (syncInFlight) {
    return syncInFlight
  }

  syncInFlight = (async () => {
    const pending = await db.workOrders
      .filter((workOrder) => workOrder._synced === false)
      .sortBy('id')

    for (const workOrder of pending) {
      if (workOrder.id == null) {
        continue
      }

      try {
        const res = assertOk(await fetchWithTimeout('/api/work-orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: workOrder.title,
            priority: workOrder.priority,
            dueDate: workOrder.dueDate,
          }),
        }))
        const saved: ServerWorkOrder = await res.json()

        await db.workOrders.update(workOrder.id, {
          serverId: saved.id,
          title: saved.title,
          priority: saved.priority,
          dueDate: saved.dueDate,
          _synced: true,
        })
      } catch {
        break
      }
    }

    syncInFlight = null
  })()

  return syncInFlight
}

export async function runBackgroundSync(): Promise<void> {
  await syncPending()
  await refreshWorkOrders()
}
