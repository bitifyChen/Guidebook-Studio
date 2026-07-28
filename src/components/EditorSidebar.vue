<script setup lang="ts">
import { computed, ref } from "vue";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  ImagePlus,
  Layers3,
  Lock,
  Files,
  Trash2,
  Unlock,
} from "@lucide/vue";
import type { StudioPage } from "@/types/studio";
import { getPageSummary } from "@/generator/generateProject";

const props = defineProps<{
  pages: StudioPage[];
  selectedPageId: string;
  selectedObjectId: string;
}>();
const emit = defineEmits<{
  selectPage: [id: string];
  addPage: [type: StudioPage["type"]];
  duplicatePage: [id: string];
  removePage: [id: string];
  movePage: [id: string, direction: -1 | 1];
  selectObject: [id: string];
  toggleVisibility: [id: string];
  toggleLock: [id: string];
}>();

const activeTab = ref<"pages" | "layers">("pages");
const selectedPage = computed(() =>
  props.pages.find((page) => page.id === props.selectedPageId),
);
const layers = computed(() =>
  [...(selectedPage.value?.objects || [])].reverse(),
);
const objectId = (object: Record<string, unknown>, index: number) =>
  String(object.id || `layer-${index}`);
const objectName = (object: Record<string, unknown>) =>
  String(object.name || object.type || "物件");
const isLocked = (object: Record<string, unknown>) =>
  object.lockMovementX === true;
</script>

<template>
  <aside class="editor-sidebar">
    <div class="sidebar-tabs">
      <button
        :class="{ active: activeTab === 'pages' }"
        type="button"
        @click="activeTab = 'pages'"
      >
        <Files :size="16" />頁面
      </button>
      <button
        :class="{ active: activeTab === 'layers' }"
        type="button"
        @click="activeTab = 'layers'"
      >
        <Layers3 :size="16" />圖層
      </button>
    </div>

    <div v-if="activeTab === 'pages'" class="sidebar-content studio-scrollbar">
      <div class="page-actions">
        <button
          type="button"
          title="新增空白頁"
          @click="emit('addPage', 'blank')"
        >
          <FilePlus2 :size="16" />空白頁
        </button>
        <button
          type="button"
          title="新增整頁圖片"
          @click="emit('addPage', 'image')"
        >
          <ImagePlus :size="16" />圖片頁
        </button>
      </div>
      <ol class="page-list">
        <li
          v-for="(page, index) in pages"
          :key="page.id"
          :class="{ active: page.id === selectedPageId }"
        >
          <button
            class="page-select"
            type="button"
            @click="emit('selectPage', page.id)"
          >
            <span class="page-number">{{ index + 1 }}</span>
            <span
              class="page-thumbnail"
              :style="{ background: page.background }"
            >
              <img v-if="page.thumbnail" :src="page.thumbnail" alt="" />
              <span v-else>{{
                page.type === "cover" ? "封面" : page.name.slice(0, 2)
              }}</span>
            </span>
            <strong>{{ getPageSummary(page) }}</strong>
          </button>
          <div v-if="page.id === selectedPageId" class="page-row-actions">
            <button
              type="button"
              title="上移頁面"
              :disabled="index === 0"
              @click="emit('movePage', page.id, -1)"
            >
              <ArrowUp :size="14" />
            </button>
            <button
              type="button"
              title="下移頁面"
              :disabled="index === pages.length - 1"
              @click="emit('movePage', page.id, 1)"
            >
              <ArrowDown :size="14" />
            </button>
            <button
              type="button"
              title="複製頁面"
              @click="emit('duplicatePage', page.id)"
            >
              <Copy :size="14" />
            </button>
            <button
              type="button"
              title="刪除頁面"
              :disabled="pages.length <= 1"
              @click="emit('removePage', page.id)"
            >
              <Trash2 :size="14" />
            </button>
          </div>
        </li>
      </ol>
    </div>

    <div v-else class="sidebar-content studio-scrollbar">
      <p v-if="!layers.length" class="empty-state">這一頁尚無物件。</p>
      <ul v-else class="layer-list">
        <li
          v-for="(object, index) in layers"
          :key="objectId(object, index)"
          :class="{ active: objectId(object, index) === selectedObjectId }"
        >
          <button
            class="layer-select"
            type="button"
            @click="emit('selectObject', objectId(object, index))"
          >
            <span class="layer-type">{{
              String(object.type || "Object").slice(0, 1)
            }}</span>
            <strong>{{ objectName(object) }}</strong>
          </button>
          <button
            type="button"
            :title="object.visible === false ? '顯示圖層' : '隱藏圖層'"
            @click="emit('toggleVisibility', objectId(object, index))"
          >
            <EyeOff v-if="object.visible === false" :size="14" /><Eye
              v-else
              :size="14"
            />
          </button>
          <button
            type="button"
            :title="isLocked(object) ? '解除鎖定' : '鎖定圖層'"
            @click="emit('toggleLock', objectId(object, index))"
          >
            <Lock v-if="isLocked(object)" :size="14" /><Unlock
              v-else
              :size="14"
            />
          </button>
        </li>
      </ul>
    </div>
  </aside>
</template>

<style scoped>
.editor-sidebar {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  border-right: 1px solid #cfd3da;
  background: #f5f6f7;
}
.sidebar-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 8px;
  border-bottom: 1px solid #d8dce2;
}
.sidebar-tabs button {
  display: flex;
  min-height: 36px;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 0;
  border-radius: 5px;
  color: #687280;
  background: transparent;
  font-size: 12px;
  font-weight: 750;
}
.sidebar-tabs button.active {
  color: #1d2633;
  background: #fff;
  box-shadow: 0 1px 4px rgb(15 23 42 / 8%);
}
.sidebar-content {
  min-height: 0;
  overflow: auto;
  padding: 10px;
}
.page-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin-bottom: 10px;
}
.page-actions button {
  display: flex;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 1px solid #d4d8de;
  border-radius: 5px;
  color: #444e5c;
  background: #fff;
  font-size: 11px;
  font-weight: 720;
}
.page-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.page-list li {
  position: relative;
  padding: 6px;
  border: 1px solid transparent;
  border-radius: 6px;
}
.page-list li.active {
  border-color: #ef3f36;
  background: #fff;
}
.page-select {
  display: grid;
  width: 100%;
  grid-template-columns: 18px 56px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  border: 0;
  padding: 0;
  text-align: left;
  background: transparent;
}
.page-number {
  color: #89919c;
  font-size: 10px;
  text-align: center;
}
.page-thumbnail {
  display: grid;
  width: 56px;
  aspect-ratio: 794 / 1123;
  place-items: center;
  overflow: hidden;
  border: 1px solid #d5d9de;
  color: #8b929d;
  background: #fff;
  font-size: 10px;
}
.page-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.page-select strong {
  overflow: hidden;
  color: #384251;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.page-row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 2px;
  margin-top: 5px;
  padding-left: 82px;
}
.page-row-actions button,
.layer-list > li > button:not(.layer-select) {
  display: grid;
  width: 26px;
  height: 26px;
  place-items: center;
  border: 0;
  border-radius: 4px;
  color: #717b88;
  background: transparent;
}
.page-row-actions button:hover,
.layer-list > li > button:hover {
  background: #eaedf1;
}
.page-row-actions button:disabled {
  opacity: 0.3;
}
.layer-list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.layer-list li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 26px 26px;
  align-items: center;
  gap: 2px;
  border-radius: 5px;
  padding: 3px;
}
.layer-list li.active {
  background: #e4e7eb;
}
.layer-select {
  display: grid;
  min-width: 0;
  grid-template-columns: 26px minmax(0, 1fr);
  align-items: center;
  gap: 7px;
  border: 0;
  padding: 3px;
  text-align: left;
  background: transparent;
}
.layer-type {
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  color: #6c7582;
  background: #fff;
  font-size: 9px;
  font-weight: 900;
}
.layer-select strong {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.empty-state {
  margin: 20px 8px;
  color: #818a96;
  font-size: 11px;
  text-align: center;
}
</style>
