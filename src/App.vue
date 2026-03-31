<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useOnline } from '@vueuse/core'
import WorkOrderShell from './components/WorkOrderShell.vue'
import { runBackgroundSync } from '@/services/workOrderService'

const online = useOnline()

watch(online, (isOnline) => {
  if (isOnline) {
    void runBackgroundSync()
  }
})

onMounted(() => {
  void runBackgroundSync()
})
</script>

<template>
  <WorkOrderShell />
</template>
