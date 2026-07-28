<script setup lang="ts">
import { X as XIcon } from "@lucide/vue";

withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    description?: string;
    width?: string;
    closeable?: boolean;
  }>(),
  { description: "", width: "640px", closeable: true },
);

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <Teleport to="body">
    <Transition name="dialog-fade">
      <div
        v-if="open"
        class="dialog-backdrop"
        role="presentation"
        @mousedown.self="closeable && emit('close')"
      >
        <section
          class="dialog-panel"
          :style="{ '--dialog-width': width }"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
        >
          <header class="dialog-header">
            <div>
              <h2>{{ title }}</h2>
              <p v-if="description">{{ description }}</p>
            </div>
            <button
              v-if="closeable"
              class="icon-button"
              type="button"
              title="關閉"
              @click="emit('close')"
            >
              <XIcon :size="19" />
            </button>
          </header>
          <div class="dialog-body studio-scrollbar"><slot /></div>
          <footer v-if="$slots.footer" class="dialog-footer">
            <slot name="footer" />
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgb(13 17 23 / 62%);
}

.dialog-panel {
  display: flex;
  width: min(var(--dialog-width), calc(100vw - 32px));
  max-height: min(820px, calc(100dvh - 32px));
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #d8dce2;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 22px 70px rgb(15 23 42 / 28%);
}

.dialog-header {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding: 22px 24px 18px;
  border-bottom: 1px solid #e5e7eb;
}

.dialog-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 850;
}

.dialog-header p {
  margin: 5px 0 0;
  color: #6b7280;
  font-size: 13px;
}

.dialog-body {
  min-height: 0;
  overflow: auto;
  padding: 22px 24px;
}

.dialog-footer {
  display: flex;
  flex: 0 0 auto;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid #e5e7eb;
  background: #fafafa;
}

.icon-button {
  display: grid;
  width: 36px;
  height: 36px;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: 6px;
  color: #536071;
  background: #f1f3f6;
}

.icon-button:hover {
  background: #e6e9ee;
}

.dialog-fade-enter-active,
.dialog-fade-leave-active {
  transition: opacity 160ms ease;
}
.dialog-fade-enter-active .dialog-panel,
.dialog-fade-leave-active .dialog-panel {
  transition: transform 160ms ease;
}
.dialog-fade-enter-from,
.dialog-fade-leave-to {
  opacity: 0;
}
.dialog-fade-enter-from .dialog-panel,
.dialog-fade-leave-to .dialog-panel {
  transform: translateY(10px);
}

@media (max-width: 640px) {
  .dialog-backdrop {
    align-items: end;
    padding: 0;
  }
  .dialog-panel {
    width: 100%;
    max-height: 92dvh;
    border-width: 1px 0 0;
    border-radius: 8px 8px 0 0;
  }
}
</style>
