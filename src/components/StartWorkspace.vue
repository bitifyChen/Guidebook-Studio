<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  ArrowRight,
  BookOpen,
  FileJson,
  FolderOpen,
  Plus,
  Trash2,
} from "@lucide/vue";
import BookSettingsDialog from "./BookSettingsDialog.vue";
import ImportDialog from "./ImportDialog.vue";
import StudioDialog from "./StudioDialog.vue";
import { sampleGuidebook } from "@/data/sampleGuidebook";
import {
  applyGenerationSettings,
  generateStudioProject,
  getThemeLabel,
} from "@/generator/generateProject";
import { useStudioStore } from "@/stores/studio";
import { getThemeDefinition } from "@/themes/registry";
import type {
  GenerationSettings,
  ImportResult,
  NormalizedGuidebookData,
} from "@/types/studio";
import { parseGuidebookPayload } from "@/utils/importer";

const store = useStudioStore();
const importOpen = ref(false);
const settingsOpen = ref(false);

const getRecentThemeStyle = (themeId: string) => {
  const theme = getThemeDefinition(themeId);
  return {
    "--recent-accent": theme.tokens.accent,
    "--recent-ink": theme.tokens.ink,
  };
};
const pendingSource = ref<NormalizedGuidebookData | null>(null);
const deleteCandidate = ref<{ id: string; name: string } | null>(null);
const isGenerating = ref(false);
const error = ref("");

onMounted(() => void store.loadRecent());

const recent = computed(() => store.recentProjects.slice(0, 8));

const formatUpdatedAt = (value: string) =>
  new Intl.DateTimeFormat("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

const handleImported = (result: ImportResult) => {
  importOpen.value = false;
  error.value = "";
  if (result.project) {
    store.setProject(result.project);
    return;
  }
  pendingSource.value = JSON.parse(
    JSON.stringify(result.source),
  ) as NormalizedGuidebookData;
  settingsOpen.value = true;
};

const startSample = () => {
  const result = parseGuidebookPayload(sampleGuidebook);
  pendingSource.value = JSON.parse(
    JSON.stringify(result.source),
  ) as NormalizedGuidebookData;
  settingsOpen.value = true;
};

const generate = async (settings: GenerationSettings) => {
  if (!pendingSource.value || isGenerating.value) return;
  isGenerating.value = true;
  error.value = "";
  try {
    const source = applyGenerationSettings(pendingSource.value, settings);
    const project = await generateStudioProject(source, settings.themeId);
    settingsOpen.value = false;
    store.setProject(project);
  } catch (reason) {
    error.value =
      reason instanceof Error ? reason.message : "產生旅遊書時發生錯誤。";
  } finally {
    isGenerating.value = false;
  }
};

const openProject = async (id: string) => {
  try {
    await store.openProject(id);
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : "無法開啟專案。";
  }
};

const confirmDelete = async () => {
  if (!deleteCandidate.value) return;
  await store.deleteProject(deleteCandidate.value.id);
  deleteCandidate.value = null;
};
</script>

<template>
  <main class="workspace-shell">
    <header class="workspace-header">
      <a class="brand" href="./" aria-label="Guidebook Studio 首頁">
        <span class="brand-mark"><BookOpen :size="20" /></span>
        <span><strong>Guidebook</strong><small>Studio</small></span>
      </a>
      <p>本機旅遊書工作區</p>
    </header>

    <section class="start-grid">
      <div class="creation-panel">
        <div class="section-heading">
          <span class="eyebrow">建立旅遊書</span>
          <h1>從行程資料開始排版</h1>
          <p>匯入 JSON 後產生 A4 旅遊書，再逐頁調整文字、圖片與版面。</p>
        </div>
        <div class="creation-actions">
          <button
            class="create-button primary"
            type="button"
            @click="importOpen = true"
          >
            <span><FileJson :size="22" /></span>
            <strong>貼上或上傳 JSON</strong>
            <small>Guidebook 行程或 Studio 專案</small>
            <ArrowRight class="arrow" :size="19" />
          </button>
          <button class="create-button" type="button" @click="startSample">
            <span><Plus :size="22" /></span>
            <strong>使用範例建立</strong>
            <small>先體驗完整編輯與輸出流程</small>
            <ArrowRight class="arrow" :size="19" />
          </button>
        </div>
        <p v-if="error" class="error-message" role="alert">{{ error }}</p>
      </div>

      <section class="recent-panel">
        <div class="recent-header">
          <div>
            <span class="eyebrow">本機保存</span>
            <h2>最近專案</h2>
          </div>
          <FolderOpen :size="20" />
        </div>
        <div v-if="recent.length" class="recent-list studio-scrollbar">
          <article
            v-for="project in recent"
            :key="project.id"
            class="recent-item"
          >
            <button
              class="recent-open"
              type="button"
              @click="openProject(project.id)"
            >
              <span
                class="recent-thumb"
                :class="getThemeDefinition(project.themeId).renderer"
                :style="getRecentThemeStyle(project.themeId)"
              >
                <img
                  v-if="project.document.pages[0]?.thumbnail"
                  :src="project.document.pages[0].thumbnail"
                  alt=""
                />
                <BookOpen v-else :size="24" />
              </span>
              <span class="recent-copy">
                <strong>{{ project.name }}</strong>
                <small
                  >{{ project.document.pages.length }} 頁 ·
                  {{ getThemeLabel(project.themeId) }}</small
                >
                <time>{{ formatUpdatedAt(project.updatedAt) }}</time>
              </span>
            </button>
            <button
              class="delete-button"
              type="button"
              title="刪除本機專案"
              @click="deleteCandidate = { id: project.id, name: project.name }"
            >
              <Trash2 :size="17" />
            </button>
          </article>
        </div>
        <div v-else class="empty-recent">
          <FolderOpen :size="34" />
          <strong>尚無本機專案</strong>
          <p>建立後會自動保存於這個瀏覽器。</p>
        </div>
      </section>
    </section>

    <footer class="workspace-footer">
      <span>資料與圖片只保存在目前瀏覽器</span>
      <span>UTF-8 · 繁體中文 · A4 直式</span>
    </footer>

    <ImportDialog
      :open="importOpen"
      @close="importOpen = false"
      @imported="handleImported"
    />
    <BookSettingsDialog
      :open="settingsOpen"
      :source="pendingSource"
      @close="settingsOpen = false"
      @generate="generate"
    />
    <StudioDialog
      :open="Boolean(deleteCandidate)"
      title="刪除本機專案"
      :description="
        deleteCandidate ? `「${deleteCandidate.name}」會從這個瀏覽器移除。` : ''
      "
      width="440px"
      @close="deleteCandidate = null"
    >
      <p class="delete-copy">
        此操作無法復原。若仍需要專案內容，請先匯出 Studio JSON。
      </p>
      <template #footer>
        <button
          class="footer-button"
          type="button"
          @click="deleteCandidate = null"
        >
          取消
        </button>
        <button
          class="footer-button danger"
          type="button"
          @click="confirmDelete"
        >
          刪除專案
        </button>
      </template>
    </StudioDialog>

    <div v-if="isGenerating" class="generating" role="status">
      <span class="spinner"></span>
      <strong>正在建立旅遊書</strong>
      <small>正在載入字型、圖片與計算分頁</small>
    </div>
  </main>
</template>

<style scoped>
.workspace-shell {
  min-height: 100dvh;
  overflow: auto;
  color: #161b24;
  background: #e8eaed;
}
.workspace-header {
  display: flex;
  height: 76px;
  align-items: center;
  justify-content: space-between;
  padding: 0 clamp(24px, 5vw, 72px);
  border-bottom: 1px solid #cfd3d9;
  background: #f7f8f9;
}
.workspace-header p {
  margin: 0;
  color: #66707d;
  font-size: 12px;
  font-weight: 700;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: inherit;
  text-decoration: none;
}
.brand-mark {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  color: #fff;
  background: #111827;
}
.brand > span:last-child {
  display: flex;
  align-items: baseline;
  gap: 5px;
}
.brand strong {
  font-size: 17px;
  font-weight: 900;
}
.brand small {
  color: #ef3f36;
  font-size: 12px;
  font-weight: 850;
  text-transform: uppercase;
}
.start-grid {
  display: grid;
  min-height: calc(100dvh - 120px);
  grid-template-columns: minmax(0, 1.2fr) minmax(340px, 0.8fr);
}
.creation-panel {
  display: flex;
  min-height: 620px;
  flex-direction: column;
  justify-content: center;
  padding: clamp(40px, 7vw, 110px);
  border-right: 1px solid #cfd3d9;
  background: #f5f6f7;
}
.section-heading {
  max-width: 640px;
}
.eyebrow {
  display: block;
  margin-bottom: 10px;
  color: #e33a32;
  font-size: 11px;
  font-weight: 900;
  text-transform: uppercase;
}
h1 {
  max-width: 580px;
  margin: 0;
  font-size: clamp(36px, 5vw, 68px);
  font-weight: 900;
  line-height: 1.08;
}
.section-heading p {
  max-width: 520px;
  margin: 20px 0 0;
  color: #606a77;
  font-size: 15px;
  line-height: 1.8;
}
.creation-actions {
  display: grid;
  max-width: 660px;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 40px;
}
.create-button {
  position: relative;
  display: grid;
  min-height: 145px;
  grid-template-columns: 42px 1fr;
  align-content: center;
  align-items: center;
  gap: 4px 10px;
  border: 1px solid #d2d6dc;
  border-radius: 7px;
  padding: 22px;
  text-align: left;
  color: #1b2230;
  background: #fff;
}
.create-button > span {
  display: grid;
  width: 40px;
  height: 40px;
  grid-row: span 2;
  place-items: center;
  color: #e23b34;
  background: #fff0ef;
}
.create-button strong {
  font-size: 15px;
}
.create-button small {
  color: #737c88;
}
.create-button .arrow {
  position: absolute;
  right: 18px;
  bottom: 18px;
}
.create-button:hover {
  border-color: #969da8;
  transform: translateY(-1px);
  box-shadow: 0 9px 26px rgb(24 31 42 / 8%);
}
.create-button.primary {
  color: #fff;
  border-color: #171e29;
  background: #171e29;
}
.create-button.primary > span {
  color: #fff;
  background: #ef3f36;
}
.create-button.primary small {
  color: #aeb7c4;
}
.recent-panel {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: clamp(30px, 4vw, 64px);
  background: #e8eaed;
}
.recent-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 22px;
  border-bottom: 1px solid #cbd0d6;
}
.recent-header h2 {
  margin: 0;
  font-size: 22px;
}
.recent-list {
  display: grid;
  max-height: 610px;
  overflow: auto;
}
.recent-item {
  display: grid;
  grid-template-columns: 1fr 36px;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid #ccd1d7;
}
.recent-open {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 14px;
  border: 0;
  padding: 16px 0;
  text-align: left;
  background: transparent;
}
.recent-thumb {
  display: grid;
  width: 58px;
  height: 76px;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  color: var(--recent-accent, #ef3f36);
  background: #fff;
  box-shadow: 0 3px 9px rgb(20 27 38 / 10%);
}
.recent-thumb.photo {
  background: var(--recent-ink, #172235);
}
.recent-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.recent-copy {
  display: grid;
  min-width: 0;
  gap: 3px;
}
.recent-copy strong {
  overflow: hidden;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.recent-copy small,
.recent-copy time {
  color: #757e8a;
  font-size: 11px;
}
.delete-button {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 0;
  border-radius: 5px;
  color: #77818e;
  background: transparent;
}
.delete-button:hover {
  color: #c82d29;
  background: #f6dcda;
}
.empty-recent {
  display: grid;
  flex: 1;
  place-items: center;
  align-content: center;
  gap: 8px;
  color: #77808b;
  text-align: center;
}
.empty-recent strong {
  color: #454e5a;
}
.empty-recent p {
  margin: 0;
  font-size: 12px;
}
.workspace-footer {
  display: flex;
  min-height: 44px;
  align-items: center;
  justify-content: space-between;
  padding: 0 clamp(24px, 5vw, 72px);
  border-top: 1px solid #cfd3d9;
  color: #727b87;
  background: #f7f8f9;
  font-size: 10px;
}
.error-message {
  color: #c8322e;
  font-size: 13px;
}
.delete-copy {
  margin: 0;
  color: #565f6c;
  line-height: 1.7;
}
.footer-button {
  min-height: 40px;
  border: 0;
  border-radius: 6px;
  padding: 0 18px;
  color: #343c49;
  background: #e8ebef;
  font-weight: 760;
}
.footer-button.danger {
  color: #fff;
  background: #d9342f;
}
.generating {
  position: fixed;
  inset: 0;
  z-index: 140;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  color: #fff;
  background: rgb(13 17 23 / 84%);
}
.generating small {
  color: #bdc4ce;
}
.spinner {
  width: 34px;
  height: 34px;
  margin-bottom: 8px;
  border: 3px solid rgb(255 255 255 / 20%);
  border-top-color: #ef3f36;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 900px) {
  .start-grid {
    grid-template-columns: 1fr;
  }
  .creation-panel {
    min-height: auto;
    border-right: 0;
    border-bottom: 1px solid #cfd3d9;
    padding: 54px 28px;
  }
  .recent-panel {
    min-height: 380px;
    padding: 34px 28px;
  }
}
@media (max-width: 580px) {
  .workspace-header {
    height: 64px;
    padding: 0 18px;
  }
  .workspace-header p {
    display: none;
  }
  .creation-actions {
    grid-template-columns: 1fr;
  }
  .creation-panel {
    padding: 40px 18px;
  }
  h1 {
    font-size: 38px;
  }
  .recent-panel {
    padding: 30px 18px;
  }
  .workspace-footer {
    display: none;
  }
}
</style>
