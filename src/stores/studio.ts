import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { createBlankPage } from "@/generator/generateProject";
import {
  getStudioProject,
  listStudioProjects,
  removeStudioProject,
  saveStudioProject,
} from "@/services/persistence";
import type {
  FabricObjectJSON,
  StudioAsset,
  StudioPage,
  StudioProject,
} from "@/types/studio";
import { createId } from "@/utils/id";

let saveTimer: ReturnType<typeof setTimeout> | null = null;

const cloneProject = (value: StudioProject): StudioProject =>
  JSON.parse(JSON.stringify(value)) as StudioProject;

export const useStudioStore = defineStore("studio", () => {
  const project = ref<StudioProject | null>(null);
  const recentProjects = ref<StudioProject[]>([]);
  const selectedPageId = ref("");
  const isSaving = ref(false);
  const lastSavedAt = ref("");

  const pages = computed(() => project.value?.document.pages || []);
  const selectedPage = computed(
    () => pages.value.find((page) => page.id === selectedPageId.value) || null,
  );
  const selectedPageIndex = computed(() =>
    pages.value.findIndex((page) => page.id === selectedPageId.value),
  );

  const loadRecent = async () => {
    recentProjects.value = await listStudioProjects();
  };

  const persist = async () => {
    if (!project.value) return;
    isSaving.value = true;
    project.value.updatedAt = new Date().toISOString();
    await saveStudioProject(project.value);
    lastSavedAt.value = project.value.updatedAt;
    isSaving.value = false;
    await loadRecent();
  };

  const schedulePersist = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void persist(), 600);
  };

  const setProject = (value: StudioProject) => {
    project.value = cloneProject(value);
    selectedPageId.value = value.document.pages[0]?.id || "";
    schedulePersist();
  };

  const openProject = async (id: string) => {
    const value = await getStudioProject(id);
    if (!value) throw new Error("找不到這份本機專案。");
    project.value = value;
    selectedPageId.value = value.document.pages[0]?.id || "";
  };

  const closeProject = () => {
    project.value = null;
    selectedPageId.value = "";
  };

  const updateProjectName = (name: string) => {
    if (!project.value) return;
    project.value.name = name.trim() || "未命名旅遊書";
    schedulePersist();
  };

  const updatePage = (
    pageId: string,
    changes: Partial<
      Pick<StudioPage, "name" | "background" | "objects" | "thumbnail">
    >,
  ) => {
    const page = pages.value.find((entry) => entry.id === pageId);
    if (!page) return;
    Object.assign(page, changes);
    schedulePersist();
  };

  const addPage = (type: StudioPage["type"] = "blank") => {
    if (!project.value) return;
    const page = createBlankPage(
      project.value.themeId,
      type === "image" ? "整頁圖片" : "空白頁",
    );
    page.type = type;
    project.value.document.pages.push(page);
    selectedPageId.value = page.id;
    schedulePersist();
  };

  const duplicatePage = (pageId: string) => {
    if (!project.value) return;
    const index = pages.value.findIndex((page) => page.id === pageId);
    if (index < 0) return;
    const clone = structuredClone(pages.value[index]);
    clone.id = createId("page");
    clone.name = `${clone.name} 副本`;
    delete clone.thumbnail;
    project.value.document.pages.splice(index + 1, 0, clone);
    selectedPageId.value = clone.id;
    schedulePersist();
  };

  const removePage = (pageId: string) => {
    if (!project.value || pages.value.length <= 1) return;
    const index = pages.value.findIndex((page) => page.id === pageId);
    if (index < 0) return;
    project.value.document.pages.splice(index, 1);
    selectedPageId.value = pages.value[Math.max(0, index - 1)]?.id || "";
    schedulePersist();
  };

  const movePage = (pageId: string, direction: -1 | 1) => {
    if (!project.value) return;
    const index = pages.value.findIndex((page) => page.id === pageId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= pages.value.length) return;
    const [page] = project.value.document.pages.splice(index, 1);
    project.value.document.pages.splice(target, 0, page);
    schedulePersist();
  };

  const replacePageObjects = (
    pageId: string,
    objects: FabricObjectJSON[],
    thumbnail?: string,
  ) => updatePage(pageId, { objects, ...(thumbnail ? { thumbnail } : {}) });

  const addAsset = (asset: StudioAsset) => {
    if (!project.value) return;
    const index = project.value.assets.findIndex(
      (entry) => entry.id === asset.id,
    );
    if (index >= 0) project.value.assets[index] = asset;
    else project.value.assets.push(asset);
    schedulePersist();
  };

  const deleteProject = async (id: string) => {
    await removeStudioProject(id);
    if (project.value?.id === id) closeProject();
    await loadRecent();
  };

  return {
    project,
    recentProjects,
    selectedPageId,
    isSaving,
    lastSavedAt,
    pages,
    selectedPage,
    selectedPageIndex,
    loadRecent,
    persist,
    setProject,
    openProject,
    closeProject,
    updateProjectName,
    updatePage,
    addPage,
    duplicatePage,
    removePage,
    movePage,
    replacePageObjects,
    addAsset,
    deleteProject,
  };
});
