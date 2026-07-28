<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import { Check } from "@lucide/vue";
import StudioDialog from "./StudioDialog.vue";
import ThemePreview from "./ThemePreview.vue";
import type {
  GenerationSettings,
  NormalizedGuidebookData,
  ThemeId,
} from "@/types/studio";
import { themeDefinitions } from "@/themes/registry";

const props = defineProps<{
  open: boolean;
  source: NormalizedGuidebookData | null;
}>();
const emit = defineEmits<{
  close: [];
  generate: [settings: GenerationSettings];
}>();

const form = reactive<GenerationSettings>({
  title: "",
  subtitle: "",
  destination: "",
  startDate: "",
  endDate: "",
  cover: "",
  defaultDayStart: "09:00",
  themeId: "red-editorial",
});

watch(
  () => [props.open, props.source] as const,
  ([open, source]) => {
    if (!open || !source) return;
    Object.assign(form, {
      title: source.trip.title,
      subtitle: source.trip.subtitle,
      destination: source.trip.destination,
      startDate: source.trip.startDate,
      endDate: source.trip.endDate,
      cover: source.trip.cover,
      defaultDayStart: source.dayConfigs[0]?.start || "09:00",
      themeId: "red-editorial" as ThemeId,
    });
  },
  { immediate: true },
);

const canGenerate = computed(
  () => form.title.trim() && form.destination.trim(),
);
</script>

<template>
  <StudioDialog
    :open="open"
    title="旅遊書設定"
    description="確認旅程資訊與第一版排版風格，產生後仍可逐頁編輯。"
    width="920px"
    :closeable="true"
    @close="emit('close')"
  >
    <form
      class="settings-form"
      @submit.prevent="canGenerate && emit('generate', { ...form })"
    >
      <div v-if="source?.warnings.length" class="import-warnings">
        <strong>匯入資料提醒</strong>
        <ul>
          <li v-for="warning in source.warnings" :key="warning">
            {{ warning }}
          </li>
        </ul>
      </div>
      <div class="field-grid">
        <label class="field span-2"
          ><span>旅遊書名稱</span><input v-model="form.title" required
        /></label>
        <label class="field"
          ><span>目的地</span><input v-model="form.destination" required
        /></label>
        <label class="field"
          ><span>英文或副標題</span
          ><input v-model="form.subtitle" placeholder="選填"
        /></label>
        <label class="field"
          ><span>開始日期</span><input v-model="form.startDate" type="date"
        /></label>
        <label class="field"
          ><span>結束日期</span><input v-model="form.endDate" type="date"
        /></label>
        <label class="field"
          ><span>每日預設開始時間</span
          ><input v-model="form.defaultDayStart" type="time"
        /></label>
        <label class="field"
          ><span>封面圖片網址</span
          ><input
            v-model="form.cover"
            type="url"
            placeholder="選填，可稍後上傳圖片"
        /></label>
      </div>

      <fieldset>
        <legend>排版主題</legend>
        <div class="theme-grid">
          <button
            v-for="theme in themeDefinitions"
            :key="theme.id"
            class="theme-option"
            :class="{ active: form.themeId === theme.id }"
            type="button"
            @click="form.themeId = theme.id"
          >
            <ThemePreview :theme="theme" />
            <span class="theme-copy">
              <strong>{{ theme.label }}</strong>
              <small>{{ theme.description }}</small>
            </span>
            <Check
              v-if="form.themeId === theme.id"
              class="theme-check"
              :size="18"
            />
          </button>
        </div>
      </fieldset>
    </form>

    <template #footer>
      <button class="button secondary" type="button" @click="emit('close')">
        返回
      </button>
      <button
        class="button primary"
        type="button"
        :disabled="!canGenerate"
        @click="emit('generate', { ...form })"
      >
        產生旅遊書
      </button>
    </template>
  </StudioDialog>
</template>

<style scoped>
.settings-form {
  display: grid;
  gap: 26px;
}
.import-warnings {
  padding: 12px 14px;
  border-left: 3px solid #e7a32f;
  color: #66522c;
  background: #fff8e8;
  font-size: 11px;
}
.import-warnings strong {
  font-size: 12px;
}
.import-warnings ul {
  display: grid;
  gap: 3px;
  margin: 7px 0 0;
  padding-left: 18px;
}
.field-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.field {
  display: grid;
  gap: 7px;
}
.field.span-2 {
  grid-column: 1 / -1;
}
.field span,
legend {
  color: #525b68;
  font-size: 12px;
  font-weight: 760;
}
input {
  width: 100%;
  height: 42px;
  border: 1px solid #d1d6dd;
  border-radius: 6px;
  padding: 0 12px;
  color: #17202d;
  background: #f8f9fb;
  outline: none;
}
input:focus {
  border-color: #ef3f36;
  box-shadow: 0 0 0 3px rgb(239 63 54 / 10%);
}
fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
legend {
  margin-bottom: 10px;
}
.theme-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.theme-option {
  position: relative;
  display: grid;
  min-height: 230px;
  grid-template-rows: 154px auto;
  gap: 12px;
  border: 1px solid #d8dce2;
  border-radius: 7px;
  padding: 10px;
  text-align: left;
  background: #fff;
}
.theme-option:hover {
  border-color: #9ba3ae;
}
.theme-option.active {
  border-color: #ef3f36;
  box-shadow: 0 0 0 2px rgb(239 63 54 / 10%);
}
.theme-copy {
  display: grid;
  gap: 6px;
  padding: 0 4px 4px;
}
.theme-copy strong {
  font-size: 15px;
}
.theme-copy small {
  color: #707986;
  line-height: 1.5;
}
.theme-check {
  position: absolute;
  top: 10px;
  right: 10px;
  color: #ef3f36;
}
.button {
  min-height: 40px;
  border: 0;
  border-radius: 6px;
  padding: 0 18px;
  font-weight: 760;
}
.button.secondary {
  color: #394150;
  background: #e9ecf0;
}
.button.primary {
  color: #fff;
  background: #ef3f36;
}
.button:disabled {
  opacity: 0.45;
}

@media (max-width: 640px) {
  .field-grid,
  .theme-grid {
    grid-template-columns: 1fr;
  }
  .field.span-2 {
    grid-column: auto;
  }
}
</style>
