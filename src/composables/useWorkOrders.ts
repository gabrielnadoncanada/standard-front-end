import { liveQuery } from 'dexie'
import { onScopeDispose, ref } from 'vue'
import { db, type WorkOrder } from '@/db'

export function useWorkOrders() {
  const workOrders = ref<WorkOrder[]>([])
  const isLoading = ref(true)

  const subscription = liveQuery(() => db.workOrders.orderBy('id').reverse().toArray()).subscribe({
    next: (value) => {
      workOrders.value = value
      isLoading.value = false
    },
    error: () => {
      isLoading.value = false
    },
  })

  onScopeDispose(() => {
    subscription.unsubscribe()
  })

  return {
    workOrders,
    isLoading,
  }
}
