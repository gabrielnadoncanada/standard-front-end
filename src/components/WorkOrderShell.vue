<script setup lang="ts">
import { computed, ref } from "vue";
import { useOnline } from "@vueuse/core";
import { useForm, useField } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";
import { useWorkOrders } from "@/composables/useWorkOrders";
import { saveWorkOrder } from "@/services/workOrderService";

const isPanelOpen = ref(false);
const isSaving = ref(false);
const online = useOnline();
const { workOrders, isLoading } = useWorkOrders();

const connectivityLabel = computed(() =>
  online.value ? "● Online" : "○ Offline",
);

const schema = toTypedSchema(
  z.object({
    title: z.string().min(3, "Title must be at least 3 characters"),
    priority: z.enum(["low", "medium", "high"]),
    dueDate: z.string().min(1, "Due date is required"),
  }),
);

const { handleSubmit, resetForm } = useForm({ validationSchema: schema });
const { value: title, errorMessage: titleError } = useField<string>("title");
const { value: priority, errorMessage: priorityError } =
  useField<string>("priority");
const { value: dueDate, errorMessage: dueDateError } =
  useField<string>("dueDate");

const onSubmit = handleSubmit(async (values) => {
  isSaving.value = true;

  try {
    await saveWorkOrder(values);
    resetForm();
    isPanelOpen.value = false;
  } finally {
    isSaving.value = false;
  }
});
</script>

<template>
  <div class="wo-shell">
    <!-- Status bar -->
    <div class="status-bar">
      <span class="connectivity" :class="online ? 'online' : 'offline'">
        {{ connectivityLabel }}
      </span>
      <button class="btn-ghost" @click="isPanelOpen = true">
        + New Work Order
      </button>
    </div>

    <!-- Work order list -->
    <ul class="wo-list">
      <li v-if="isLoading" class="placeholder">Loading…</li>
      <li
        v-else
        v-for="wo in workOrders"
        :key="wo.id"
        class="wo-row"
        :class="wo.priority"
      >
        <span class="wo-title">{{ wo.title }}</span>
        <span class="wo-meta"
          >{{ wo.priority }} · {{ wo.dueDate?.slice(0, 10) }}</span
        >
        <span v-if="wo._synced === false" class="badge-pending"
          >pending sync</span
        >
      </li>
    </ul>

    <!-- Form panel -->
    <transition name="slide">
      <div v-if="isPanelOpen" class="panel">
        <h2 class="panel-title">New Work Order</h2>
        <form class="wo-form" @submit.prevent="onSubmit">
          <div class="field">
            <label>Title</label>
            <input v-model="title" placeholder="Inspect pump assembly" />
            <span class="error">{{ titleError }}</span>
          </div>

          <div class="field">
            <label>Priority</label>
            <select v-model="priority">
              <option value="">Select…</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <span class="error">{{ priorityError }}</span>
          </div>

          <div class="field">
            <label>Due date</label>
            <input v-model="dueDate" type="date" />
            <span class="error">{{ dueDateError }}</span>
          </div>

          <div class="actions">
            <button
              type="button"
              class="btn-ghost"
              @click="isPanelOpen = false"
            >
              Cancel
            </button>
            <button type="submit" class="btn-primary" :disabled="isSaving">
              {{ isSaving ? "Saving…" : "Save" }}
            </button>
          </div>
        </form>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.wo-shell {
  font-family: "IBM Plex Mono", monospace;
  max-width: 640px;
  margin: auto;
  padding: 1.5rem;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}
.connectivity {
  font-size: 0.75rem;
  letter-spacing: 0.08em;
}
.online {
  color: #22c55e;
}
.offline {
  color: #f59e0b;
}

.wo-list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.wo-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
}
.wo-row.high {
  border-left: 3px solid #ef4444;
}
.wo-row.medium {
  border-left: 3px solid #f59e0b;
}
.wo-row.low {
  border-left: 3px solid #22c55e;
}
.wo-title {
  flex: 1;
  font-size: 0.9rem;
}
.wo-meta {
  font-size: 0.75rem;
  color: #94a3b8;
}
.badge-pending {
  font-size: 0.65rem;
  padding: 0.15rem 0.4rem;
  background: #fef3c7;
  color: #92400e;
  border-radius: 999px;
}
.placeholder {
  color: #94a3b8;
  font-size: 0.85rem;
}

.panel {
  margin-top: 1.5rem;
  padding: 1.25rem;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
}
.panel-title {
  margin: 0 0 1rem;
  font-size: 1rem;
  font-weight: 600;
}
.wo-form {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: #475569;
}
input,
select {
  padding: 0.45rem 0.6rem;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  font-size: 0.875rem;
  font-family: inherit;
}
input:focus,
select:focus {
  outline: 2px solid #6366f1;
  border-color: transparent;
}
.error {
  font-size: 0.72rem;
  color: #ef4444;
  min-height: 1rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.25rem;
}
.btn-primary {
  padding: 0.45rem 1rem;
  background: #6366f1;
  color: #fff;
  border: none;
  border-radius: 5px;
  font-size: 0.85rem;
  cursor: pointer;
}
.btn-primary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-ghost {
  padding: 0.45rem 1rem;
  background: transparent;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  font-size: 0.85rem;
  cursor: pointer;
}

.slide-enter-active,
.slide-leave-active {
  transition:
    opacity 0.2s,
    transform 0.2s;
}
.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
