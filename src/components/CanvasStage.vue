<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from "vue";
import {
  ActiveSelection,
  Canvas,
  FabricImage,
  FabricObject,
  Line,
  Point,
  Rect,
  Textbox,
  type TPointerEventInfo,
  type TPointerEvent,
} from "fabric";
import {
  A4_HEIGHT,
  A4_WIDTH,
  type EditorSelection,
  type StudioPage,
} from "@/types/studio";
import { createId } from "@/utils/id";

const props = defineProps<{
  page: StudioPage;
  zoom: number;
  mobilePreview?: boolean;
}>();
const emit = defineEmits<{
  change: [objects: Record<string, unknown>[], thumbnail?: string];
  selectionChange: [selection: EditorSelection | null];
  historyChange: [state: { canUndo: boolean; canRedo: boolean }];
}>();

const canvasElement = ref<HTMLCanvasElement | null>(null);
const guideX = ref<number | null>(null);
const guideY = ref<number | null>(null);
const canvas = shallowRef<Canvas | null>(null);
const history = ref<string[]>([]);
const historyIndex = ref(-1);
const isLoading = ref(false);
const isRestoring = ref(false);
const isPanning = ref(false);
const spacePressed = ref(false);
let lastPointer = { x: 0, y: 0 };
let textCommitTimer: ReturnType<typeof setTimeout> | null = null;
let clipboard: FabricObject | null = null;

const customProperties = ["id", "name", "objectType", "assetUrl", "assetId"];
FabricObject.customProperties = customProperties;

const frameStyle = computed(() => ({
  width: `${A4_WIDTH * props.zoom}px`,
  height: `${A4_HEIGHT * props.zoom}px`,
}));
const scaledCanvasStyle = computed(() => ({
  transform: `scale(${props.zoom})`,
}));

const objectValue = <T,>(object: FabricObject, key: string, fallback: T): T => {
  const value = (object as unknown as Record<string, unknown>)[key];
  return (value ?? fallback) as T;
};

const getSelection = (): EditorSelection | null => {
  const active = canvas.value?.getActiveObject();
  if (!active) return null;
  return {
    id: objectValue(active, "id", ""),
    name: objectValue(active, "name", active.type || "物件"),
    type: active.type || "Object",
    objectType: objectValue(active, "objectType", active.type || "object"),
    left: Math.round(active.left || 0),
    top: Math.round(active.top || 0),
    width: Math.round(active.width || 0),
    height: Math.round(active.height || 0),
    scaleX: Number((active.scaleX || 1).toFixed(3)),
    scaleY: Number((active.scaleY || 1).toFixed(3)),
    angle: Math.round(active.angle || 0),
    fill: typeof active.fill === "string" ? active.fill : "#111827",
    stroke: typeof active.stroke === "string" ? active.stroke : "",
    opacity: active.opacity ?? 1,
    visible: active.visible !== false,
    locked: active.lockMovementX === true,
    text: objectValue(active, "text", ""),
    fontSize: objectValue(active, "fontSize", 24),
    fontWeight: objectValue(active, "fontWeight", 500),
    textAlign: objectValue(active, "textAlign", "left"),
  };
};

const notifySelection = () => emit("selectionChange", getSelection());

const serialize = () => {
  const value = canvas.value?.toObject(customProperties) as
    { objects?: Record<string, unknown>[] } | undefined;
  return value?.objects || [];
};

const emitHistory = () =>
  emit("historyChange", {
    canUndo: historyIndex.value > 0,
    canRedo:
      historyIndex.value >= 0 && historyIndex.value < history.value.length - 1,
  });

const pushHistory = (objects: Record<string, unknown>[]) => {
  const snapshot = JSON.stringify(objects);
  if (history.value[historyIndex.value] === snapshot) return;
  history.value = history.value.slice(0, historyIndex.value + 1);
  history.value.push(snapshot);
  if (history.value.length > 80) history.value.shift();
  historyIndex.value = history.value.length - 1;
  emitHistory();
};

const createThumbnail = () => {
  try {
    return canvas.value?.toDataURL({
      format: "jpeg",
      quality: 0.68,
      multiplier: 0.16,
    });
  } catch {
    return undefined;
  }
};

const commit = (recordHistory = true) => {
  if (isLoading.value || isRestoring.value || !canvas.value) return;
  const objects = serialize();
  if (recordHistory) pushHistory(objects);
  emit("change", objects, createThumbnail());
  notifySelection();
};

const ensureObjectMetadata = () => {
  canvas.value?.getObjects().forEach((object) => {
    const values = object as unknown as Record<string, unknown>;
    if (!values.id) values.id = createId("object");
    if (!values.name) values.name = object.type || "物件";
    if (!values.objectType)
      values.objectType = object.type?.toLowerCase() || "object";
  });
};

const loadPage = async () => {
  if (!canvas.value) return;
  isLoading.value = true;
  canvas.value.discardActiveObject();
  canvas.value.clear();
  canvas.value.backgroundColor = props.page.background;
  canvas.value.setViewportTransform([1, 0, 0, 1, 0, 0]);
  await canvas.value.loadFromJSON({
    version: "7.4.0",
    objects: props.page.objects,
  });
  ensureObjectMetadata();
  canvas.value.requestRenderAll();
  const initial = serialize();
  history.value = [JSON.stringify(initial)];
  historyIndex.value = 0;
  isLoading.value = false;
  emit("change", initial, createThumbnail());
  emitHistory();
  emit("selectionChange", null);
};

const snapObject = (target: FabricObject) => {
  if (target.lockMovementX || target.lockMovementY) return;
  const threshold = 8;
  const bounds = target.getBoundingRect();
  const xPoints = [
    bounds.left,
    bounds.left + bounds.width / 2,
    bounds.left + bounds.width,
  ];
  const yPoints = [
    bounds.top,
    bounds.top + bounds.height / 2,
    bounds.top + bounds.height,
  ];
  const xTargets = [0, A4_WIDTH / 2, A4_WIDTH];
  const yTargets = [0, A4_HEIGHT / 2, A4_HEIGHT];
  guideX.value = null;
  guideY.value = null;

  for (const xTarget of xTargets) {
    const pointIndex = xPoints.findIndex(
      (point) => Math.abs(point - xTarget) < threshold,
    );
    if (pointIndex >= 0) {
      const offset = [0, bounds.width / 2, bounds.width][pointIndex];
      target.set("left", (target.left || 0) + xTarget - (bounds.left + offset));
      guideX.value = xTarget;
      break;
    }
  }
  for (const yTarget of yTargets) {
    const pointIndex = yPoints.findIndex(
      (point) => Math.abs(point - yTarget) < threshold,
    );
    if (pointIndex >= 0) {
      const offset = [0, bounds.height / 2, bounds.height][pointIndex];
      target.set("top", (target.top || 0) + yTarget - (bounds.top + offset));
      guideY.value = yTarget;
      break;
    }
  }
  target.setCoords();
};

const onTextChanged = () => {
  if (textCommitTimer) clearTimeout(textCommitTimer);
  textCommitTimer = setTimeout(() => commit(), 240);
};

const onKeyDown = (event: KeyboardEvent) => {
  if (
    event.code === "Space" &&
    !["INPUT", "TEXTAREA"].includes((event.target as HTMLElement).tagName)
  ) {
    spacePressed.value = true;
    event.preventDefault();
  }
};
const onKeyUp = (event: KeyboardEvent) => {
  if (event.code === "Space") spacePressed.value = false;
};

const onMouseDown = (event: TPointerEventInfo<TPointerEvent>) => {
  if (!(event.e instanceof MouseEvent)) return;
  if (!canvas.value || (!spacePressed.value && event.e.button !== 1)) return;
  isPanning.value = true;
  lastPointer = { x: event.e.clientX, y: event.e.clientY };
  canvas.value.selection = false;
  event.e.preventDefault();
};

const onMouseMove = (event: TPointerEventInfo<TPointerEvent>) => {
  if (!(event.e instanceof MouseEvent) || !isPanning.value || !canvas.value)
    return;
  const deltaX = (event.e.clientX - lastPointer.x) / props.zoom;
  const deltaY = (event.e.clientY - lastPointer.y) / props.zoom;
  canvas.value.relativePan(new Point(deltaX, deltaY));
  lastPointer = { x: event.e.clientX, y: event.e.clientY };
};

const onMouseUp = () => {
  if (!canvas.value) return;
  isPanning.value = false;
  canvas.value.selection = !props.mobilePreview;
  guideX.value = null;
  guideY.value = null;
};

onMounted(async () => {
  if (!canvasElement.value) return;
  const instance = new Canvas(canvasElement.value, {
    width: A4_WIDTH,
    height: A4_HEIGHT,
    backgroundColor: props.page.background,
    preserveObjectStacking: true,
    selection: !props.mobilePreview,
    skipTargetFind: Boolean(props.mobilePreview),
    renderOnAddRemove: true,
  });
  canvas.value = instance;
  instance.on("selection:created", notifySelection);
  instance.on("selection:updated", notifySelection);
  instance.on("selection:cleared", notifySelection);
  instance.on("object:modified", () => commit());
  instance.on("object:moving", ({ target }) => target && snapObject(target));
  instance.on("text:changed", onTextChanged);
  instance.on("mouse:down", onMouseDown);
  instance.on("mouse:move", onMouseMove);
  instance.on("mouse:up", onMouseUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  await loadPage();
});

watch(
  () => props.page.id,
  async () => {
    await nextTick();
    await loadPage();
  },
);
watch(
  () => props.page.background,
  (value) => {
    if (!canvas.value || isLoading.value) return;
    canvas.value.backgroundColor = value;
    canvas.value.requestRenderAll();
  },
);

onBeforeUnmount(() => {
  if (textCommitTimer) clearTimeout(textCommitTimer);
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("keyup", onKeyUp);
  canvas.value?.dispose();
});

const addAndSelect = (object: FabricObject) => {
  if (!canvas.value) return;
  const values = object as unknown as Record<string, unknown>;
  values.id ||= createId("object");
  canvas.value.add(object);
  canvas.value.setActiveObject(object);
  canvas.value.requestRenderAll();
  commit();
};

const addText = () =>
  addAndSelect(
    new Textbox("雙擊編輯文字", {
      left: 247,
      top: 500,
      width: 300,
      fontFamily: "Noto Sans TC Variable",
      fontSize: 30,
      fontWeight: 700,
      fill: "#111827",
      splitByGrapheme: true,
      name: "文字",
      objectType: "text",
      id: createId("object"),
    }),
  );

const addRectangle = () =>
  addAndSelect(
    new Rect({
      left: 267,
      top: 490,
      width: 260,
      height: 140,
      fill: "#e8ebef",
      stroke: "#111827",
      strokeWidth: 1,
      name: "矩形",
      objectType: "shape",
      id: createId("object"),
    }),
  );

const addLine = () =>
  addAndSelect(
    new Line([0, 0, 280, 0], {
      left: 257,
      top: 560,
      stroke: "#111827",
      strokeWidth: 3,
      name: "線條",
      objectType: "shape",
      id: createId("object"),
    }),
  );

const addImage = async (url: string, name = "照片", assetId = "") => {
  try {
    const image = await FabricImage.fromURL(url, {
      crossOrigin: url.startsWith("data:") ? undefined : "anonymous",
    });
    const maxWidth = 430;
    const maxHeight = 520;
    const scale = Math.min(
      maxWidth / (image.width || maxWidth),
      maxHeight / (image.height || maxHeight),
      1,
    );
    image.set({
      left: (A4_WIDTH - (image.width || maxWidth) * scale) / 2,
      top: (A4_HEIGHT - (image.height || maxHeight) * scale) / 2,
      scaleX: scale,
      scaleY: scale,
      name,
      objectType: "image",
      assetUrl: url,
      assetId,
      id: createId("object"),
    });
    addAndSelect(image);
  } catch {
    throw new Error("圖片無法讀取，請改用本機圖片或允許跨網域載入的網址。");
  }
};

const deleteSelection = () => {
  const instance = canvas.value;
  const active = instance?.getActiveObject();
  if (!instance || !active) return;
  if (active instanceof ActiveSelection)
    active.getObjects().forEach((object) => instance.remove(object));
  else instance.remove(active);
  instance.discardActiveObject();
  instance.requestRenderAll();
  commit();
};

const copySelection = async () => {
  const active = canvas.value?.getActiveObject();
  if (!active) return;
  clipboard = await active.clone(customProperties);
};

const pasteSelection = async () => {
  if (!clipboard || !canvas.value) return;
  const cloned = await clipboard.clone(customProperties);
  cloned.set({
    left: (cloned.left || 0) + 20,
    top: (cloned.top || 0) + 20,
    evented: true,
  });
  (cloned as unknown as Record<string, unknown>).id = createId("object");
  if (cloned instanceof ActiveSelection) {
    const objects = cloned.removeAll();
    objects.forEach((object) => {
      (object as unknown as Record<string, unknown>).id = createId("object");
      canvas.value?.add(object);
    });
    const selection = new ActiveSelection(objects, { canvas: canvas.value });
    canvas.value.setActiveObject(selection);
  } else {
    canvas.value.add(cloned);
    canvas.value.setActiveObject(cloned);
  }
  canvas.value.requestRenderAll();
  commit();
};

const restoreSnapshot = async (index: number) => {
  if (!canvas.value || index < 0 || index >= history.value.length) return;
  isRestoring.value = true;
  canvas.value.discardActiveObject();
  canvas.value.clear();
  canvas.value.backgroundColor = props.page.background;
  await canvas.value.loadFromJSON({
    version: "7.4.0",
    objects: JSON.parse(history.value[index]),
  });
  ensureObjectMetadata();
  canvas.value.requestRenderAll();
  historyIndex.value = index;
  isRestoring.value = false;
  emit("change", serialize(), createThumbnail());
  emit("selectionChange", null);
  emitHistory();
};

const undo = () => restoreSnapshot(historyIndex.value - 1);
const redo = () => restoreSnapshot(historyIndex.value + 1);

const updateSelection = (changes: Record<string, unknown>) => {
  const active = canvas.value?.getActiveObject();
  if (!active || !canvas.value) return;
  active.set(changes);
  active.setCoords();
  canvas.value.requestRenderAll();
  commit();
};

const selectObject = (id: string) => {
  const object = canvas.value
    ?.getObjects()
    .find((item) => objectValue(item, "id", "") === id);
  if (!object || !canvas.value) return;
  object.visible = true;
  canvas.value.setActiveObject(object);
  canvas.value.requestRenderAll();
  notifySelection();
};

const toggleObjectVisibility = (id: string) => {
  const object = canvas.value
    ?.getObjects()
    .find((item) => objectValue(item, "id", "") === id);
  if (!object || !canvas.value) return;
  object.visible = !object.visible;
  if (!object.visible) canvas.value.discardActiveObject();
  canvas.value.requestRenderAll();
  commit();
};

const toggleObjectLock = (id: string) => {
  const object = canvas.value
    ?.getObjects()
    .find((item) => objectValue(item, "id", "") === id);
  if (!object) return;
  const locked = !object.lockMovementX;
  object.set({
    lockMovementX: locked,
    lockMovementY: locked,
    lockScalingX: locked,
    lockScalingY: locked,
    lockRotation: locked,
  });
  commit();
};

const moveLayer = (id: string, direction: "front" | "back" | "up" | "down") => {
  const instance = canvas.value;
  const object = instance
    ?.getObjects()
    .find((item) => objectValue(item, "id", "") === id);
  if (!instance || !object) return;
  if (direction === "front") instance.bringObjectToFront(object);
  if (direction === "back") instance.sendObjectToBack(object);
  if (direction === "up") instance.bringObjectForward(object);
  if (direction === "down") instance.sendObjectBackwards(object);
  instance.requestRenderAll();
  commit();
};

const resetPan = () => {
  canvas.value?.setViewportTransform([1, 0, 0, 1, 0, 0]);
  canvas.value?.requestRenderAll();
};

const isTextEditing = () => {
  const active = canvas.value?.getActiveObject();
  return active instanceof Textbox && active.isEditing;
};

defineExpose({
  addText,
  addRectangle,
  addLine,
  addImage,
  deleteSelection,
  copySelection,
  pasteSelection,
  undo,
  redo,
  updateSelection,
  selectObject,
  toggleObjectVisibility,
  toggleObjectLock,
  moveLayer,
  resetPan,
  isTextEditing,
});
</script>

<template>
  <div class="canvas-frame" :style="frameStyle">
    <div class="canvas-scaled" :style="scaledCanvasStyle">
      <canvas ref="canvasElement"></canvas>
      <div
        v-if="guideX !== null"
        class="snap-guide vertical"
        :style="{ left: `${guideX}px` }"
      ></div>
      <div
        v-if="guideY !== null"
        class="snap-guide horizontal"
        :style="{ top: `${guideY}px` }"
      ></div>
    </div>
  </div>
</template>

<style scoped>
.canvas-frame {
  position: relative;
  flex: 0 0 auto;
  box-shadow: 0 10px 34px rgb(12 18 28 / 18%);
}
.canvas-scaled {
  position: absolute;
  inset: 0 auto auto 0;
  width: 794px;
  height: 1123px;
  transform-origin: top left;
  background: #fff;
}
.snap-guide {
  position: absolute;
  z-index: 10;
  pointer-events: none;
  background: #1e74f0;
}
.snap-guide.vertical {
  top: 0;
  bottom: 0;
  width: 1px;
}
.snap-guide.horizontal {
  right: 0;
  left: 0;
  height: 1px;
}
:deep(.canvas-container) {
  width: 794px !important;
  height: 1123px !important;
}
</style>
