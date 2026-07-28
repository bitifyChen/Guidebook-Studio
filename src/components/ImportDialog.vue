<script setup lang="ts">
import { ref, watch } from "vue";
import { Check, Copy, FileJson, Sparkles, Upload } from "@lucide/vue";
import StudioDialog from "./StudioDialog.vue";
import { parseGuidebookJson } from "@/utils/importer";
import { readJsonFile } from "@/utils/utf8";
import type { ImportResult } from "@/types/studio";
import { guidebookAiPrompt, guidebookJsonExample } from "@/data/importPrompt";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; imported: [result: ImportResult] }>();

const content = ref("");
const error = ref("");
const fileInput = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const promptCopied = ref(false);

watch(
  () => props.open,
  (open) => {
    if (open) error.value = "";
  },
);

const importContent = () => {
  try {
    const result = parseGuidebookJson(content.value);
    error.value = "";
    emit("imported", result);
  } catch (reason) {
    error.value =
      reason instanceof Error ? reason.message : "無法讀取這份 JSON。";
  }
};

const loadFile = async (file?: File) => {
  if (!file) return;
  try {
    content.value = await readJsonFile(file);
    error.value = "";
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : "無法讀取檔案。";
  }
};

const onDrop = async (event: DragEvent) => {
  isDragging.value = false;
  await loadFile(event.dataTransfer?.files[0]);
};

const copyPrompt = async () => {
  try {
    await navigator.clipboard.writeText(guidebookAiPrompt);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = guidebookAiPrompt;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
  promptCopied.value = true;
  window.setTimeout(() => (promptCopied.value = false), 1800);
};
</script>

<template>
  <StudioDialog
    :open="open"
    title="匯入行程 JSON"
    description="依照指定欄位排列旅程內容，或開啟先前匯出的 Studio 專案。"
    width="820px"
    @close="emit('close')"
  >
    <div class="import-layout">
      <div class="import-options">
        <button
          class="drop-zone"
          :class="{ dragging: isDragging }"
          type="button"
          @click="fileInput?.click()"
          @dragenter.prevent="isDragging = true"
          @dragover.prevent
          @dragleave.prevent="isDragging = false"
          @drop.prevent="onDrop"
        >
          <Upload :size="20" />
          <span>選擇 JSON 檔案</span>
          <small>也可以將檔案拖曳到這裡</small>
        </button>
        <button class="prompt-button" type="button" @click="copyPrompt">
          <Sparkles :size="20" />
          <span>{{ promptCopied ? "AI 指令已複製" : "複製 AI 整理指令" }}</span>
          <small>帶到 ChatGPT 或 Gemini 討論行程</small>
          <Check v-if="promptCopied" :size="17" />
          <Copy v-else :size="17" />
        </button>
      </div>
      <input
        ref="fileInput"
        class="sr-only"
        type="file"
        accept="application/json,.json"
        @change="loadFile(($event.target as HTMLInputElement).files?.[0])"
      />

      <details class="format-guide">
        <summary>JSON 欄位排列方式</summary>
        <div>
          <code>trip</code><span>旅程名稱、目的地、日期與封面</span>
          <code>dayConfigs</code><span>每天的標題、日期與開始時間</span>
          <code>itinerary</code><span>依 day、order 排列的景點與交通項目</span>
        </div>
        <p>
          景點至少需要 day、order、type、location；時間與圖片欄位可稍後補齊。
        </p>
        <pre>{{ guidebookJsonExample }}</pre>
      </details>

      <div class="separator"><span>貼上整理完成的內容</span></div>

      <label class="json-field">
        <span><FileJson :size="16" /> JSON 內容</span>
        <textarea
          v-model="content"
          spellcheck="false"
          placeholder='例如：{ "trip": { ... }, "itinerary": [ ... ] }'
        />
      </label>
      <p v-if="error" class="error-message" role="alert">{{ error }}</p>
    </div>

    <template #footer>
      <button class="button secondary" type="button" @click="emit('close')">
        取消
      </button>
      <button
        class="button primary"
        type="button"
        :disabled="!content.trim()"
        @click="importContent"
      >
        讀取資料
      </button>
    </template>
  </StudioDialog>
</template>

<style scoped>
.import-layout {
  display: grid;
  gap: 18px;
}
.import-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.drop-zone {
  display: grid;
  min-height: 112px;
  place-items: center;
  align-content: center;
  gap: 6px;
  border: 1px dashed #aeb5c0;
  border-radius: 6px;
  color: #303744;
  background: #f7f8fa;
}
.prompt-button {
  position: relative;
  display: grid;
  min-height: 112px;
  place-items: center;
  align-content: center;
  gap: 6px;
  border: 1px solid #222c3a;
  border-radius: 6px;
  color: #fff;
  background: #17202d;
}
.prompt-button:hover {
  background: #222d3d;
}
.prompt-button > span {
  font-weight: 760;
}
.prompt-button small {
  color: #aeb7c4;
}
.prompt-button > svg:last-child {
  position: absolute;
  top: 12px;
  right: 12px;
  color: #ef635c;
}
.format-guide {
  border: 1px solid #d9dde3;
  border-radius: 6px;
  background: #f8f9fa;
}
.format-guide summary {
  padding: 11px 13px;
  color: #485260;
  font-size: 12px;
  font-weight: 760;
  cursor: pointer;
}
.format-guide > div {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 6px 10px;
  padding: 0 13px 10px;
  color: #687280;
  font-size: 11px;
}
.format-guide code {
  color: #d93630;
  font-weight: 760;
}
.format-guide p {
  margin: 0;
  padding: 9px 13px;
  border-top: 1px solid #e2e5e9;
  color: #77808c;
  font-size: 10px;
}
.format-guide pre {
  max-height: 180px;
  margin: 0;
  overflow: auto;
  padding: 12px 13px;
  border-top: 1px solid #e2e5e9;
  color: #dbe3ed;
  background: #17202d;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10px;
  line-height: 1.55;
  white-space: pre;
}
.drop-zone:hover,
.drop-zone.dragging {
  border-color: #ef3f36;
  color: #d92f28;
  background: #fff6f5;
}
.drop-zone span {
  font-weight: 760;
}
.drop-zone small {
  color: #7b8491;
}
.separator {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #9097a2;
  font-size: 12px;
}
.separator::before,
.separator::after {
  height: 1px;
  flex: 1;
  content: "";
  background: #e2e5e9;
}
.json-field {
  display: grid;
  gap: 8px;
}
.json-field > span {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 750;
}
textarea {
  width: 100%;
  min-height: 210px;
  resize: vertical;
  border: 1px solid #cfd4dc;
  border-radius: 6px;
  padding: 14px;
  color: #dbe5f4;
  background: #111720;
  font:
    12px/1.65 ui-monospace,
    SFMono-Regular,
    Consolas,
    monospace;
  outline: none;
}
textarea:focus {
  border-color: #ef3f36;
  box-shadow: 0 0 0 3px rgb(239 63 54 / 12%);
}
.error-message {
  margin: 0;
  color: #c9322d;
  font-size: 13px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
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
  .import-options {
    grid-template-columns: 1fr;
  }
}
</style>
