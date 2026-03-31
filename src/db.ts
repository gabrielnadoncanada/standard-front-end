import Dexie, { type EntityTable } from 'dexie'

export interface WorkOrder {
  id?: number
  serverId?: number
  title: string
  priority: string
  dueDate: string
  _synced?: boolean
}

const db = new Dexie('WorkOrderDB') as Dexie & {
  workOrders: EntityTable<WorkOrder, 'id'>
}

db.version(3).stores({ workOrders: '++id' })
db.version(4)
  .stores({ workOrders: '++id,&serverId,_synced' })
  .upgrade(async (tx) => {
    await tx.table('workOrders').toCollection().modify((workOrder: WorkOrder) => {
      if (workOrder.serverId == null && workOrder._synced !== false && workOrder.id != null) {
        workOrder.serverId = workOrder.id
      }
    })
  })

export { db }
