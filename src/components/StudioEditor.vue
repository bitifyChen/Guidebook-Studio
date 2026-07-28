<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import {
  ArrowLeft,
  Copy,
  Eye,
  FileDown,
  ImagePlus,
  Minus,
  MousePointer2,
  Plus,
  QrCode,
  Redo2,
  RotateCcw,
  Save,
  ScanLine,
  Slash,
  Square,
  Trash2,
  Type,
  Undo2,
} from "@lucide/vue";
import QRCode from "qrcode";
import CanvasStage from "./CanvasStage.vue";
import EditorSidebar from "./EditorSidebar.vue";
import ExportDialog from "./ExportDialog.vue";
import InspectorPanel from "./InspectorPanel.vue";
import StudioDialog from "./StudioDialog.vue";
import ThemePreview from "./ThemePreview.vue";
import {
  generateStudioProject,
  getThemeLabel,
} from "@/generator/generateProject";
import { useStudioStore } from "@/stores/studio";
import { themeDefinitions } from "@/themes/registry";
import type { EditorSelection, StudioPage, ThemeId } from "@/types/studio";
import { createId } from "@/utils/id";

interface CanvasStageApi {
  addText: () => void;
  addRectangle: () => void;
  addLine: () => void;
  addImage: (url: string, name?: string, assetId?: string) => Promise<void>;
  deleteSelection: () => void;
  copySelection: () => Promise<void>;
  pasteSelection: () => Promise<void>;
  undo: () => void;
  redo: () => void;
  updateSelection: (changes: Record<string, unknown>) => void;
  selectObject: (id: string) => void;
  toggleObjectVisibility: (id: string) => void;
  toggleObjectLock: (id: string) => void;
  moveLayer: (id: string, direction: "front" | "back" | "up" | "down") => void;
  resetPan: () => void;
  isTextEditing: () => boolean;
}

const store = useStudioStore();
const canvasStage = ref<CanvasStageApi | null>(null);
const mobileCanvasStage = ref<CanvasStageApi | null>(null);
const canvasWorkspace = ref<HTMLElement | null>(null);
const selection = ref<EditorSelection | null>(null);
const canUndo = ref(false);
const canRedo = ref(false);
const zoom = ref(0.58);
const exportOpen = ref(false);
const previewOpen = ref(false);
const imageDialogOpen = ref(false);
const qrDialogOpen = ref(false);
const themeDialogOpen = ref(false);
const pageDeleteCandidate = ref<StudioPage | null>(null);
const imageUrl = ref("");
const qrContent = ref("");
const dialogError = ref("");
const isRegenerating = ref(false);
const viewportWidth = ref(window.innerWidth);

const project = computed(() => store.project!);
const page = computed(() => store.selectedPage!);
const isMobile = computed(() => viewportWidth.value < 768);
const mobileZoom = computed(() =>
  Math.min(0.5, Math.max(0.35, (viewportWidth.value - 24) / 794)),
);
const saveLabel = computed(() => {
  if (store.isSaving) return "儲存中";
  if (!store.lastSavedAt) return "已在本機開啟";
  return `已儲存 ${new Intl.DateTimeFormat("zh-TW", { hour: "2-digit", minute: "2-digit" }).format(new Date(store.lastSavedAt))}`;
});

const updateViewport = () => {
  viewportWidth.value = window.innerWidth;
};
onMounted(() => {
  window.addEventListener("resize", updateViewport);
  window.addEventListener("keydown", onShortcut);
});
onBeforeUnmount(() => {
  window.removeEventListener("resize", updateViewport);
  window.removeEventListener("keydown", onShortcut);
});

const stage = () =>
  isMobile.value ? mobileCanvasStage.value : canvasStage.value;
const handleCanvasChange = (
  objects: Record<string, unknown>[],
  thumbnail?: string,
) => {
  if (!page.value) return;
  store.replacePageObjects(page.value.id, objects, thumbnail);
};

const updateSelection = (changes: Record<string, unknown>) =>
  stage()?.updateSelection(changes);
const updatePage = (changes: { name?: string; background?: string }) => {
  if (page.value) store.updatePage(page.value.id, changes);
};
const changeZoom = (delta: number) => {
  zoom.value = Math.min(
    1,
    Math.max(0.25, Number((zoom.value + delta).toFixed(2))),
  );
};

const onWorkspaceWheel = async (event: WheelEvent) => {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  const workspace = canvasWorkspace.value;
  if (!workspace) return;
  const previousZoom = zoom.value;
  const nextZoom = Math.min(
    1,
    Math.max(
      0.25,
      Number((previousZoom + (event.deltaY < 0 ? 0.05 : -0.05)).toFixed(2)),
    ),
  );
  if (nextZoom === previousZoom) return;
  const rect = workspace.getBoundingClientRect();
  const pointerX = event.clientX - rect.left;
  const pointerY = event.clientY - rect.top;
  const contentX = workspace.scrollLeft + pointerX;
  const contentY = workspace.scrollTop + pointerY;
  zoom.value = nextZoom;
  await nextTick();
  const ratio = nextZoom / previousZoom;
  workspace.scrollLeft = contentX * ratio - pointerX;
  workspace.scrollTop = contentY * ratio - pointerY;
};

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("無法讀取圖片檔案。"));
    reader.readAsDataURL(file);
  });

const addLocalImage = async (file?: File) => {
  if (!file) return;
  dialogError.value = "";
  try {
    const dataUrl = await readFileAsDataUrl(file);
    const assetId = createId("asset");
    await stage()?.addImage(dataUrl, file.name, assetId);
    store.addAsset({
      id: assetId,
      name: file.name,
      kind: "image",
      source: "local",
      url: dataUrl,
      mimeType: file.type || "image/jpeg",
    });
    imageDialogOpen.value = false;
  } catch (reason) {
    dialogError.value =
      reason instanceof Error ? reason.message : "圖片無法加入。";
  }
};

const addRemoteImage = async () => {
  if (!imageUrl.value.trim()) return;
  dialogError.value = "";
  try {
    const assetId = createId("asset");
    await stage()?.addImage(imageUrl.value.trim(), "網路圖片", assetId);
    store.addAsset({
      id: assetId,
      name: "網路圖片",
      kind: "image",
      source: "remote",
      url: imageUrl.value.trim(),
      mimeType: "image/*",
    });
    imageDialogOpen.value = false;
    imageUrl.value = "";
  } catch (reason) {
    dialogError.value =
      reason instanceof Error ? reason.message : "圖片無法加入。";
  }
};

const addQrCode = async () => {
  if (!qrContent.value.trim()) return;
  try {
    const dataUrl = await QRCode.toDataURL(qrContent.value.trim(), {
      width: 900,
      margin: 2,
      color: { dark: "#111827", light: "#ffffff" },
      errorCorrectionLevel: "M",
    });
    const assetId = createId("asset");
    await stage()?.addImage(dataUrl, "QR Code", assetId);
    store.addAsset({
      id: assetId,
      name: "QR Code",
      kind: "image",
      source: "local",
      url: dataUrl,
      mimeType: "image/png",
    });
    qrDialogOpen.value = false;
    qrContent.value = "";
  } catch {
    dialogError.value = "QR Code 內容無法建立。";
  }
};

const removePage = (id: string) => {
  pageDeleteCandidate.value =
    store.pages.find((entry) => entry.id === id) || null;
};
const confirmRemovePage = () => {
  if (!pageDeleteCandidate.value) return;
  store.removePage(pageDeleteCandidate.value.id);
  pageDeleteCandidate.value = null;
};

const closeProject = async () => {
  await store.persist();
  store.closeProject();
};

const regenerateTheme = async (themeId: ThemeId) => {
  if (themeId === project.value.themeId || isRegenerating.value) {
    themeDialogOpen.value = false;
    return;
  }
  isRegenerating.value = true;
  dialogError.value = "";
  try {
    const generated = await generateStudioProject(
      JSON.parse(JSON.stringify(project.value.source)),
      themeId,
    );
    generated.name = `${project.value.name}・${getThemeLabel(themeId)}`;
    themeDialogOpen.value = false;
    store.setProject(generated);
  } catch (reason) {
    dialogError.value =
      reason instanceof Error ? reason.message : "無法重新產生主題。";
  } finally {
    isRegenerating.value = false;
  }
};

function onShortcut(event: KeyboardEvent) {
  const target = event.target as HTMLElement;
  const inField = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
  const modifier = event.ctrlKey || event.metaKey;
  if (modifier && event.key.toLowerCase() === "s") {
    event.preventDefault();
    void store.persist();
    return;
  }
  if (modifier && ["+", "="].includes(event.key)) {
    event.preventDefault();
    changeZoom(0.05);
    return;
  }
  if (modifier && event.key === "-") {
    event.preventDefault();
    changeZoom(-0.05);
    return;
  }
  if (modifier && event.key === "0") {
    event.preventDefault();
    zoom.value = 0.58;
    canvasStage.value?.resetPan();
    return;
  }
  if (inField || stage()?.isTextEditing()) return;
  if (modifier && event.key.toLowerCase() === "z") {
    event.preventDefault();
    if (event.shiftKey) stage()?.redo();
    else stage()?.undo();
  } else if (modifier && event.key.toLowerCase() === "y") {
    event.preventDefault();
    stage()?.redo();
  } else if (modifier && event.key.toLowerCase() === "c") {
    event.preventDefault();
    void stage()?.copySelection();
  } else if (modifier && event.key.toLowerCase() === "v") {
    event.preventDefault();
    void stage()?.pasteSelection();
  } else if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    stage()?.deleteSelection();
  }
}
</script>

<template>
  <div v-if="!isMobile" class="studio-editor">
    <header class="editor-toolbar">
      <div class="toolbar-brand">
        <button type="button" title="返回專案列表" @click="closeProject">
          <ArrowLeft :size="18" />
        </button>
        <div class="brand-mark">GS</div>
        <input
          :value="project.name"
          aria-label="專案名稱"
          @change="
            store.updateProjectName(($event.target as HTMLInputElement).value)
          "
        />
        <span class="save-state"><Save :size="13" />{{ saveLabel }}</span>
      </div>

      <div class="toolbar-tools studio-scrollbar">
        <div class="tool-group">
          <button type="button" title="選取工具">
            <MousePointer2 :size="18" /><span>選取</span>
          </button>
          <button
            type="button"
            title="新增文字"
            @click="canvasStage?.addText()"
          >
            <Type :size="18" /><span>文字</span>
          </button>
          <button
            type="button"
            title="新增圖片"
            @click="imageDialogOpen = true"
          >
            <ImagePlus :size="18" /><span>圖片</span>
          </button>
          <button
            type="button"
            title="新增矩形"
            @click="canvasStage?.addRectangle()"
          >
            <Square :size="18" /><span>矩形</span>
          </button>
          <button
            type="button"
            title="新增線條"
            @click="canvasStage?.addLine()"
          >
            <Slash :size="18" /><span>線條</span>
          </button>
          <button
            type="button"
            title="新增 QR Code"
            @click="qrDialogOpen = true"
          >
            <QrCode :size="18" /><span>QR</span>
          </button>
        </div>
        <div class="tool-group compact">
          <button
            type="button"
            title="復原 Ctrl+Z"
            :disabled="!canUndo"
            @click="canvasStage?.undo()"
          >
            <Undo2 :size="18" />
          </button>
          <button
            type="button"
            title="重做 Ctrl+Shift+Z"
            :disabled="!canRedo"
            @click="canvasStage?.redo()"
          >
            <Redo2 :size="18" />
          </button>
          <button
            type="button"
            title="複製 Ctrl+C"
            @click="canvasStage?.copySelection()"
          >
            <Copy :size="18" />
          </button>
          <button
            type="button"
            title="刪除 Delete"
            @click="canvasStage?.deleteSelection()"
          >
            <Trash2 :size="18" />
          </button>
        </div>
      </div>

      <div class="toolbar-actions">
        <button
          class="theme-button"
          type="button"
          @click="themeDialogOpen = true"
        >
          <ScanLine :size="17" />{{ getThemeLabel(project.themeId) }}
        </button>
        <button type="button" title="預覽" @click="previewOpen = true">
          <Eye :size="18" />
        </button>
        <button class="export-button" type="button" @click="exportOpen = true">
          <FileDown :size="18" />輸出
        </button>
      </div>
    </header>

    <div class="editor-grid">
      <EditorSidebar
        :pages="store.pages"
        :selected-page-id="store.selectedPageId"
        :selected-object-id="selection?.id || ''"
        @select-page="store.selectedPageId = $event"
        @add-page="store.addPage($event)"
        @duplicate-page="store.duplicatePage($event)"
        @remove-page="removePage"
        @move-page="store.movePage"
        @select-object="canvasStage?.selectObject($event)"
        @toggle-visibility="canvasStage?.toggleObjectVisibility($event)"
        @toggle-lock="canvasStage?.toggleObjectLock($event)"
      />

      <main
        ref="canvasWorkspace"
        class="canvas-workspace studio-scrollbar"
        @wheel="onWorkspaceWheel"
      >
        <div class="canvas-centering">
          <CanvasStage
            v-if="page"
            ref="canvasStage"
            :key="page.id"
            :page="page"
            :zoom="zoom"
            @change="handleCanvasChange"
            @selection-change="selection = $event"
            @history-change="
              ({ canUndo: undo, canRedo: redo }) => {
                canUndo = undo;
                canRedo = redo;
              }
            "
          />
        </div>
        <div
          class="zoom-control"
          title="Ctrl 或 Command + 滾輪縮放；按住空白鍵拖曳畫布"
        >
          <button type="button" title="縮小" @click="changeZoom(-0.05)">
            <Minus :size="15" />
          </button>
          <span>{{ Math.round(zoom * 100) }}%</span>
          <button type="button" title="放大" @click="changeZoom(0.05)">
            <Plus :size="15" />
          </button>
          <button
            type="button"
            title="重設平移"
            @click="canvasStage?.resetPan()"
          >
            <RotateCcw :size="14" />
          </button>
        </div>
      </main>

      <InspectorPanel
        v-if="page"
        :page="page"
        :selection="selection"
        @update-selection="updateSelection"
        @update-page="updatePage"
        @move-layer="canvasStage?.moveLayer"
      />
    </div>
  </div>

  <div v-else class="mobile-editor">
    <header class="mobile-header">
      <button type="button" title="返回專案列表" @click="closeProject">
        <ArrowLeft :size="19" />
      </button>
      <div>
        <strong>{{ project.name }}</strong
        ><small
          >第 {{ store.selectedPageIndex + 1 }} 頁，共
          {{ store.pages.length }} 頁</small
        >
      </div>
      <button type="button" title="輸出" @click="exportOpen = true">
        <FileDown :size="19" />
      </button>
    </header>
    <main class="mobile-preview studio-scrollbar">
      <CanvasStage
        v-if="page"
        ref="mobileCanvasStage"
        :key="page.id"
        :page="page"
        :zoom="mobileZoom"
        mobile-preview
        @change="handleCanvasChange"
      />
    </main>
    <footer class="mobile-pager">
      <button
        type="button"
        :disabled="store.selectedPageIndex <= 0"
        @click="
          store.selectedPageId = store.pages[store.selectedPageIndex - 1].id
        "
      >
        上一頁
      </button>
      <select v-model="store.selectedPageId" aria-label="選擇頁面">
        <option
          v-for="(entry, index) in store.pages"
          :key="entry.id"
          :value="entry.id"
        >
          {{ index + 1 }} · {{ entry.name }}
        </option>
      </select>
      <button
        type="button"
        :disabled="store.selectedPageIndex >= store.pages.length - 1"
        @click="
          store.selectedPageId = store.pages[store.selectedPageIndex + 1].id
        "
      >
        下一頁
      </button>
    </footer>
  </div>

  <ExportDialog
    v-if="page"
    :open="exportOpen"
    :project="project"
    :page="page"
    @close="exportOpen = false"
  />

  <StudioDialog
    :open="imageDialogOpen"
    title="加入圖片"
    description="本機圖片會保存在這份專案中；網路圖片需要允許跨網域讀取。"
    width="540px"
    @close="imageDialogOpen = false"
  >
    <div class="asset-dialog">
      <label class="file-button"
        ><ImagePlus :size="19" /><strong>選擇本機圖片</strong
        ><small>JPG、PNG 或 WebP</small
        ><input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="
            addLocalImage(($event.target as HTMLInputElement).files?.[0])
          "
      /></label>
      <span class="asset-divider">或</span>
      <label class="asset-url"
        ><span>圖片網址</span>
        <div>
          <input
            v-model="imageUrl"
            type="url"
            placeholder="https://..."
          /><button type="button" @click="addRemoteImage">加入</button>
        </div></label
      >
      <p v-if="dialogError" class="dialog-error">{{ dialogError }}</p>
    </div>
  </StudioDialog>

  <StudioDialog
    :open="qrDialogOpen"
    title="加入 QR Code"
    description="輸入地圖、網站或任何要開啟的連結。"
    width="480px"
    @close="qrDialogOpen = false"
  >
    <label class="qr-field"
      ><span>連結或文字</span
      ><textarea
        v-model="qrContent"
        placeholder="https://maps.google.com/..."
      ></textarea>
    </label>
    <p v-if="dialogError" class="dialog-error">{{ dialogError }}</p>
    <template #footer
      ><button
        class="dialog-secondary"
        type="button"
        @click="qrDialogOpen = false"
      >
        取消</button
      ><button
        class="dialog-primary"
        type="button"
        :disabled="!qrContent.trim()"
        @click="addQrCode"
      >
        建立 QR Code
      </button></template
    >
  </StudioDialog>

  <StudioDialog
    :open="themeDialogOpen"
    title="建立另一種排版"
    description="切換主題會以原始行程重新產生新草稿，不會覆蓋目前的手動編輯。"
    width="900px"
    @close="themeDialogOpen = false"
  >
    <div class="theme-dialog-options">
      <button
        v-for="theme in themeDefinitions"
        :key="theme.id"
        type="button"
        :disabled="theme.id === project.themeId || isRegenerating"
        @click="regenerateTheme(theme.id)"
      >
        <ThemePreview :theme="theme" />
        <strong>{{ theme.label }}</strong>
        <small>{{ theme.description }}</small>
        <em v-if="theme.id === project.themeId">目前使用</em>
      </button>
    </div>
    <p v-if="dialogError" class="dialog-error">{{ dialogError }}</p>
  </StudioDialog>

  <StudioDialog
    :open="Boolean(pageDeleteCandidate)"
    title="刪除頁面"
    :description="
      pageDeleteCandidate ? `確定刪除「${pageDeleteCandidate.name}」？` : ''
    "
    width="420px"
    @close="pageDeleteCandidate = null"
  >
    <p class="delete-warning">
      頁面中的文字、圖片與版面會一併移除，此操作可從專案 JSON 備份還原。
    </p>
    <template #footer
      ><button
        class="dialog-secondary"
        type="button"
        @click="pageDeleteCandidate = null"
      >
        取消</button
      ><button class="dialog-danger" type="button" @click="confirmRemovePage">
        刪除頁面
      </button></template
    >
  </StudioDialog>

  <StudioDialog
    :open="previewOpen"
    title="頁面預覽"
    :description="page ? page.name : ''"
    width="740px"
    @close="previewOpen = false"
  >
    <div v-if="page" class="desktop-preview">
      <CanvasStage
        :page="page"
        :zoom="0.72"
        mobile-preview
        @change="handleCanvasChange"
      />
    </div>
  </StudioDialog>
</template>

<style scoped>
.studio-editor {
  display: grid;
  width: 100vw;
  height: 100dvh;
  grid-template-rows: 58px minmax(0, 1fr);
  overflow: hidden;
  background: #dfe2e6;
}
.editor-toolbar {
  display: grid;
  z-index: 20;
  grid-template-columns: minmax(250px, 1fr) auto minmax(220px, 1fr);
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  border-bottom: 1px solid #cdd2d9;
  background: #fafbfc;
  box-shadow: 0 2px 10px rgb(20 27 39 / 7%);
}
.toolbar-brand,
.toolbar-actions,
.toolbar-tools,
.tool-group {
  display: flex;
  min-width: 0;
  align-items: center;
}
.toolbar-brand {
  gap: 8px;
}
.toolbar-brand > button,
.toolbar-actions > button:not(.export-button),
.tool-group button {
  display: grid;
  min-width: 36px;
  height: 38px;
  place-items: center;
  border: 0;
  border-radius: 5px;
  color: #586372;
  background: transparent;
}
.toolbar-brand > button:hover,
.toolbar-actions > button:hover,
.tool-group button:hover {
  color: #202936;
  background: #e9ecf0;
}
.brand-mark {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  color: #fff;
  background: #18202b;
  font-size: 10px;
  font-weight: 900;
}
.toolbar-brand input {
  min-width: 70px;
  max-width: 190px;
  height: 32px;
  border: 1px solid transparent;
  border-radius: 4px;
  padding: 0 7px;
  color: #26303d;
  background: transparent;
  font-size: 12px;
  font-weight: 800;
  outline: none;
}
.toolbar-brand input:focus {
  border-color: #cfd4db;
  background: #fff;
}
.save-state {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #9299a3;
  font-size: 9px;
  white-space: nowrap;
}
.toolbar-tools {
  justify-content: center;
  gap: 8px;
  overflow-x: auto;
}
.tool-group {
  gap: 1px;
  border: 1px solid #d9dde2;
  border-radius: 6px;
  padding: 2px;
  background: #f4f5f7;
}
.tool-group button {
  display: flex;
  min-width: 48px;
  flex-direction: column;
  gap: 1px;
  font-size: 8px;
}
.tool-group.compact button {
  min-width: 34px;
}
.tool-group.compact button:disabled {
  opacity: 0.3;
}
.toolbar-actions {
  justify-content: flex-end;
  gap: 5px;
}
.toolbar-actions .theme-button {
  display: flex !important;
  width: auto !important;
  gap: 6px;
  padding: 0 9px;
  font-size: 10px;
  font-weight: 750;
  white-space: nowrap;
}
.export-button {
  display: flex;
  height: 38px;
  align-items: center;
  gap: 6px;
  border: 0;
  border-radius: 5px;
  padding: 0 13px;
  color: #fff;
  background: #ef3f36;
  font-size: 11px;
  font-weight: 800;
}
.editor-grid {
  display: grid;
  min-height: 0;
  grid-template-columns: 228px minmax(0, 1fr) 252px;
}
.canvas-workspace {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  background-color: #dfe2e6;
  background-image: radial-gradient(#bbc0c8 0.7px, transparent 0.7px);
  background-size: 14px 14px;
}
.canvas-centering {
  display: flex;
  min-width: max-content;
  min-height: max-content;
  justify-content: center;
  padding: 44px 80px 88px;
}
.zoom-control {
  position: sticky;
  z-index: 10;
  bottom: 14px;
  left: calc(50% - 88px);
  display: flex;
  width: 176px;
  height: 36px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid #bbc1c9;
  border-radius: 6px;
  color: #e9edf2;
  background: #202834;
  box-shadow: 0 6px 20px rgb(15 23 42 / 20%);
}
.zoom-control button {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 4px;
  color: inherit;
  background: transparent;
}
.zoom-control button:hover {
  background: #384251;
}
.zoom-control span {
  width: 48px;
  font-size: 10px;
  text-align: center;
}
.mobile-editor {
  display: grid;
  width: 100vw;
  height: 100dvh;
  grid-template-rows: 58px minmax(0, 1fr) 58px;
  overflow: hidden;
  background: #dfe2e6;
}
.mobile-header {
  display: grid;
  z-index: 5;
  grid-template-columns: 40px minmax(0, 1fr) 40px;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border-bottom: 1px solid #d4d8de;
  background: #fbfcfd;
}
.mobile-header button {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 0;
  border-radius: 5px;
  color: #44505e;
  background: #eef0f3;
}
.mobile-header div {
  display: grid;
  min-width: 0;
  gap: 1px;
  text-align: center;
}
.mobile-header strong {
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mobile-header small {
  color: #848c97;
  font-size: 9px;
}
.mobile-preview {
  display: flex;
  overflow: auto;
  justify-content: center;
  padding: 12px 0 24px;
}
.mobile-pager {
  display: grid;
  z-index: 5;
  grid-template-columns: 70px minmax(0, 1fr) 70px;
  gap: 6px;
  padding: 8px 10px;
  border-top: 1px solid #cfd4da;
  background: #f8f9fa;
}
.mobile-pager button,
.mobile-pager select {
  min-width: 0;
  height: 40px;
  border: 1px solid #d2d7dd;
  border-radius: 5px;
  color: #465160;
  background: #fff;
  font-size: 10px;
  font-weight: 700;
}
.mobile-pager button:disabled {
  opacity: 0.35;
}
.asset-dialog {
  display: grid;
  gap: 16px;
}
.file-button {
  display: grid;
  min-height: 110px;
  place-items: center;
  align-content: center;
  gap: 5px;
  border: 1px dashed #aeb6c0;
  border-radius: 6px;
  color: #35404e;
  background: #f7f8fa;
  cursor: pointer;
}
.file-button small {
  color: #818995;
}
.file-button input {
  display: none;
}
.asset-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #8a929d;
  font-size: 10px;
}
.asset-divider::before,
.asset-divider::after {
  height: 1px;
  flex: 1;
  content: "";
  background: #e0e3e7;
}
.asset-url {
  display: grid;
  gap: 7px;
  color: #59636f;
  font-size: 11px;
  font-weight: 750;
}
.asset-url div {
  display: grid;
  grid-template-columns: 1fr 70px;
}
.asset-url input {
  height: 40px;
  border: 1px solid #d1d6dd;
  border-radius: 5px 0 0 5px;
  padding: 0 10px;
  outline: none;
}
.asset-url button {
  border: 0;
  border-radius: 0 5px 5px 0;
  color: #fff;
  background: #202936;
  font-weight: 750;
}
.qr-field {
  display: grid;
  gap: 8px;
  color: #59636f;
  font-size: 11px;
  font-weight: 750;
}
.qr-field textarea {
  min-height: 120px;
  resize: vertical;
  border: 1px solid #d1d6dd;
  border-radius: 6px;
  padding: 12px;
  line-height: 1.6;
  outline: none;
}
.theme-dialog-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.theme-dialog-options button {
  position: relative;
  display: grid;
  min-height: 232px;
  grid-template-rows: 154px auto auto;
  gap: 7px;
  border: 1px solid #d6dae0;
  border-radius: 6px;
  padding: 10px;
  text-align: left;
  background: #fff;
}
.theme-dialog-options button:disabled {
  opacity: 0.56;
}
.theme-dialog-options strong {
  padding: 0 4px;
  font-size: 13px;
}
.theme-dialog-options small {
  padding: 0 4px 4px;
  color: #777f8b;
  line-height: 1.45;
}
.theme-dialog-options em {
  position: absolute;
  top: 18px;
  right: 18px;
  padding: 4px 7px;
  color: #df3831;
  background: #fff;
  font-size: 9px;
  font-style: normal;
}
.dialog-secondary,
.dialog-primary,
.dialog-danger {
  min-height: 40px;
  border: 0;
  border-radius: 6px;
  padding: 0 16px;
  font-weight: 760;
}
.dialog-secondary {
  color: #394351;
  background: #e8ebef;
}
.dialog-primary {
  color: #fff;
  background: #ef3f36;
}
.dialog-danger {
  color: #fff;
  background: #d7332e;
}
.dialog-primary:disabled {
  opacity: 0.4;
}
.dialog-error {
  margin: 10px 0 0;
  color: #c8322e;
  font-size: 11px;
}
.delete-warning {
  margin: 0;
  color: #5b6470;
  font-size: 13px;
  line-height: 1.7;
}
.desktop-preview {
  display: flex;
  justify-content: center;
  padding: 6px 0 20px;
}

@media (max-width: 1120px) {
  .save-state {
    display: none;
  }
  .toolbar-brand input {
    max-width: 120px;
  }
  .toolbar-actions .theme-button {
    display: none !important;
  }
  .editor-grid {
    grid-template-columns: 205px minmax(0, 1fr) 230px;
  }
}
</style>
