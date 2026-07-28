<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Download, FileArchive, FileDown, FileJson, Image } from "@lucide/vue";
import StudioDialog from "./StudioDialog.vue";
import {
  downloadAllPagesZip,
  downloadCurrentPagePng,
  downloadProjectJson,
  downloadProjectPdf,
  type ExportDpi,
} from "@/services/exporter";
import type { StudioPage, StudioProject } from "@/types/studio";

const props = defineProps<{
  open: boolean;
  project: StudioProject;
  page: StudioPage;
}>();
const emit = defineEmits<{ close: [] }>();
const dpi = ref<ExportDpi>(144);
const progress = ref(0);
const working = ref("");
const error = ref("");

watch(
  () => props.open,
  (open) => {
    if (open) {
      progress.value = 0;
      working.value = "";
      error.value = "";
    }
  },
);
const resolutionLabel = computed(() =>
  dpi.value === 144 ? "1191 × 1685 px" : "2481 × 3509 px",
);

const run = async (label: string, action: () => Promise<void>) => {
  if (working.value) return;
  working.value = label;
  progress.value = 0;
  error.value = "";
  try {
    await action();
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : "輸出時發生錯誤。";
  } finally {
    working.value = "";
  }
};
</script>

<template>
  <StudioDialog
    :open="open"
    title="輸出旅遊書"
    description="逐頁渲染，可選擇適合螢幕或印刷的解析度。"
    width="680px"
    @close="!working && emit('close')"
  >
    <div class="export-layout">
      <fieldset>
        <legend>輸出解析度</legend>
        <div class="dpi-options">
          <button
            type="button"
            :class="{ active: dpi === 144 }"
            @click="dpi = 144"
          >
            <strong>螢幕 144 DPI</strong
            ><small>檔案較小，適合手機與線上分享</small>
          </button>
          <button
            type="button"
            :class="{ active: dpi === 300 }"
            @click="dpi = 300"
          >
            <strong>印刷 300 DPI</strong
            ><small>高解析輸出，處理時間與檔案較大</small>
          </button>
        </div>
        <p class="resolution">每頁 {{ resolutionLabel }} · A4 直式</p>
      </fieldset>

      <div class="export-actions">
        <button
          type="button"
          :disabled="Boolean(working)"
          @click="
            run('目前頁 PNG', () => downloadCurrentPagePng(project, page, dpi))
          "
        >
          <Image :size="20" /><span
            ><strong>目前頁 PNG</strong
            ><small>只下載正在編輯的頁面</small></span
          ><Download :size="17" />
        </button>
        <button
          type="button"
          :disabled="Boolean(working)"
          @click="
            run('全部頁面 PNG', () =>
              downloadAllPagesZip(project, dpi, (value) => (progress = value)),
            )
          "
        >
          <FileArchive :size="20" /><span
            ><strong>全部頁面 PNG</strong
            ><small
              >以 ZIP 包含 {{ project.document.pages.length }} 個檔案</small
            ></span
          ><Download :size="17" />
        </button>
        <button
          type="button"
          :disabled="Boolean(working)"
          @click="
            run('A4 PDF', () =>
              downloadProjectPdf(project, dpi, (value) => (progress = value)),
            )
          "
        >
          <FileDown :size="20" /><span
            ><strong>A4 PDF</strong><small>頁數與目前編輯器一致</small></span
          ><Download :size="17" />
        </button>
        <button
          type="button"
          :disabled="Boolean(working)"
          @click="downloadProjectJson(project)"
        >
          <FileJson :size="20" /><span
            ><strong>Studio JSON</strong
            ><small>包含版面與可攜式圖片資料</small></span
          ><Download :size="17" />
        </button>
      </div>

      <div v-if="working" class="progress-block" role="status">
        <div>
          <strong>正在輸出 {{ working }}</strong
          ><span>{{ progress || "準備中" }}{{ progress ? "%" : "" }}</span>
        </div>
        <progress :value="progress" max="100"></progress>
      </div>
      <p v-if="error" class="error-message" role="alert">{{ error }}</p>
    </div>
  </StudioDialog>
</template>

<style scoped>
.export-layout {
  display: grid;
  gap: 22px;
}
fieldset {
  margin: 0;
  padding: 0;
  border: 0;
}
legend {
  margin-bottom: 10px;
  color: #59626f;
  font-size: 11px;
  font-weight: 760;
}
.dpi-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.dpi-options button {
  display: grid;
  gap: 5px;
  border: 1px solid #d6dae0;
  border-radius: 6px;
  padding: 14px;
  text-align: left;
  background: #fff;
}
.dpi-options button.active {
  border-color: #ef3f36;
  box-shadow: 0 0 0 2px rgb(239 63 54 / 10%);
}
.dpi-options strong {
  font-size: 13px;
}
.dpi-options small {
  color: #727b87;
  line-height: 1.45;
}
.resolution {
  margin: 8px 0 0;
  color: #8a929d;
  font-size: 10px;
}
.export-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.export-actions > button {
  display: grid;
  min-height: 76px;
  grid-template-columns: 26px 1fr 18px;
  align-items: center;
  gap: 9px;
  border: 1px solid #d8dce2;
  border-radius: 6px;
  padding: 12px;
  text-align: left;
  color: #353f4d;
  background: #f8f9fa;
}
.export-actions > button:hover {
  border-color: #979faa;
  background: #fff;
}
.export-actions > button:disabled {
  opacity: 0.48;
}
.export-actions span {
  display: grid;
  gap: 3px;
}
.export-actions strong {
  font-size: 12px;
}
.export-actions small {
  color: #7b8490;
  font-size: 10px;
}
.progress-block {
  display: grid;
  gap: 8px;
  padding: 12px;
  background: #f1f3f5;
}
.progress-block div {
  display: flex;
  justify-content: space-between;
  color: #555f6c;
  font-size: 11px;
}
progress {
  width: 100%;
  height: 6px;
  accent-color: #ef3f36;
}
.error-message {
  margin: 0;
  color: #c8322e;
  font-size: 12px;
  line-height: 1.6;
}
@media (max-width: 560px) {
  .dpi-options,
  .export-actions {
    grid-template-columns: 1fr;
  }
}
</style>
