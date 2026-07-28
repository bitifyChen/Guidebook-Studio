<script setup lang="ts">
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Lock,
  Unlock,
} from "@lucide/vue";
import type { EditorSelection, StudioPage } from "@/types/studio";

const props = defineProps<{
  page: StudioPage;
  selection: EditorSelection | null;
}>();
const emit = defineEmits<{
  updateSelection: [changes: Record<string, unknown>];
  updatePage: [changes: { name?: string; background?: string }];
  moveLayer: [id: string, direction: "front" | "back" | "up" | "down"];
}>();

const numberValue = (event: Event) =>
  Number((event.target as HTMLInputElement).value);
const textValue = (event: Event) => (event.target as HTMLInputElement).value;
const setRenderedWidth = (event: Event) => {
  if (!props.selection?.width) return;
  emit("updateSelection", {
    scaleX: numberValue(event) / props.selection.width,
  });
};
const setRenderedHeight = (event: Event) => {
  if (!props.selection?.height) return;
  emit("updateSelection", {
    scaleY: numberValue(event) / props.selection.height,
  });
};
</script>

<template>
  <aside class="inspector studio-scrollbar">
    <section class="inspector-section">
      <h2>頁面</h2>
      <label
        ><span>名稱</span
        ><input
          :value="page.name"
          @change="emit('updatePage', { name: textValue($event) })"
      /></label>
      <label class="color-field"
        ><span>背景</span
        ><input
          type="color"
          :value="page.background"
          @input="emit('updatePage', { background: textValue($event) })"
        /><code>{{ page.background }}</code></label
      >
    </section>

    <template v-if="selection">
      <section class="inspector-section">
        <div class="section-title">
          <h2>{{ selection.name }}</h2>
          <span>{{ selection.type }}</span>
        </div>
        <div class="field-grid four">
          <label
            ><span>X</span
            ><input
              type="number"
              :value="selection.left"
              @change="emit('updateSelection', { left: numberValue($event) })"
          /></label>
          <label
            ><span>Y</span
            ><input
              type="number"
              :value="selection.top"
              @change="emit('updateSelection', { top: numberValue($event) })"
          /></label>
          <label
            ><span>寬</span
            ><input
              type="number"
              :value="Math.round(selection.width * selection.scaleX)"
              @change="setRenderedWidth"
          /></label>
          <label
            ><span>高</span
            ><input
              type="number"
              :value="Math.round(selection.height * selection.scaleY)"
              @change="setRenderedHeight"
          /></label>
        </div>
        <div class="field-grid two">
          <label
            ><span>旋轉</span
            ><input
              type="number"
              :value="selection.angle"
              @change="emit('updateSelection', { angle: numberValue($event) })"
          /></label>
          <label
            ><span>透明度</span
            ><input
              type="number"
              min="0"
              max="100"
              :value="Math.round(selection.opacity * 100)"
              @change="
                emit('updateSelection', { opacity: numberValue($event) / 100 })
              "
          /></label>
        </div>
      </section>

      <section
        v-if="selection.objectType === 'text' || selection.type === 'Textbox'"
        class="inspector-section"
      >
        <h2>文字</h2>
        <label
          ><span>內容</span
          ><textarea
            :value="selection.text"
            @change="emit('updateSelection', { text: textValue($event) })"
          ></textarea>
        </label>
        <div class="field-grid two">
          <label
            ><span>字級</span
            ><input
              type="number"
              min="6"
              :value="selection.fontSize"
              @change="
                emit('updateSelection', { fontSize: numberValue($event) })
              "
          /></label>
          <label
            ><span>字重</span
            ><select
              :value="selection.fontWeight"
              @change="
                emit('updateSelection', { fontWeight: textValue($event) })
              "
            >
              <option value="400">一般</option>
              <option value="600">中粗</option>
              <option value="700">粗體</option>
              <option value="900">特粗</option>
            </select></label
          >
        </div>
        <div class="alignment-row">
          <button
            type="button"
            title="靠左"
            :class="{ active: selection.textAlign === 'left' }"
            @click="emit('updateSelection', { textAlign: 'left' })"
          >
            <AlignLeft :size="17" />
          </button>
          <button
            type="button"
            title="置中"
            :class="{ active: selection.textAlign === 'center' }"
            @click="emit('updateSelection', { textAlign: 'center' })"
          >
            <AlignCenter :size="17" />
          </button>
          <button
            type="button"
            title="靠右"
            :class="{ active: selection.textAlign === 'right' }"
            @click="emit('updateSelection', { textAlign: 'right' })"
          >
            <AlignRight :size="17" />
          </button>
        </div>
      </section>

      <section class="inspector-section">
        <h2>外觀</h2>
        <label class="color-field"
          ><span>填色</span
          ><input
            type="color"
            :value="selection.fill"
            @input="emit('updateSelection', { fill: textValue($event) })"
          /><code>{{ selection.fill }}</code></label
        >
        <label class="color-field"
          ><span>線條</span
          ><input
            type="color"
            :value="selection.stroke || '#111827'"
            @input="emit('updateSelection', { stroke: textValue($event) })"
          /><code>{{ selection.stroke || "無" }}</code></label
        >
      </section>

      <section class="inspector-section">
        <h2>排列</h2>
        <div class="layer-actions">
          <button
            type="button"
            title="移至最上層"
            @click="emit('moveLayer', selection.id, 'front')"
          >
            <ChevronsUp :size="16" />最上層
          </button>
          <button
            type="button"
            title="上移一層"
            @click="emit('moveLayer', selection.id, 'up')"
          >
            <ArrowUp :size="16" />上移
          </button>
          <button
            type="button"
            title="下移一層"
            @click="emit('moveLayer', selection.id, 'down')"
          >
            <ArrowDown :size="16" />下移
          </button>
          <button
            type="button"
            title="移至最下層"
            @click="emit('moveLayer', selection.id, 'back')"
          >
            <ChevronsDown :size="16" />最下層
          </button>
        </div>
        <button
          class="lock-button"
          type="button"
          @click="
            emit('updateSelection', {
              lockMovementX: !selection.locked,
              lockMovementY: !selection.locked,
              lockScalingX: !selection.locked,
              lockScalingY: !selection.locked,
              lockRotation: !selection.locked,
            })
          "
        >
          <Unlock v-if="selection.locked" :size="16" />
          <Lock v-else :size="16" />
          {{ selection.locked ? "解除鎖定" : "鎖定物件" }}
        </button>
      </section>
    </template>
    <div v-else class="no-selection">
      <span></span>
      <p>選取畫布物件後，可在這裡調整內容與外觀。</p>
    </div>
  </aside>
</template>

<style scoped>
.inspector {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  border-left: 1px solid #cfd3da;
  background: #f7f8f9;
}
.inspector-section {
  display: grid;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid #dfe2e6;
}
h2 {
  margin: 0;
  color: #333c49;
  font-size: 12px;
  font-weight: 850;
}
.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.section-title span {
  color: #939aa4;
  font-size: 9px;
  text-transform: uppercase;
}
label {
  display: grid;
  gap: 6px;
}
label > span {
  color: #737d89;
  font-size: 10px;
  font-weight: 700;
}
input,
select,
textarea {
  width: 100%;
  min-width: 0;
  border: 1px solid #d5d9df;
  border-radius: 5px;
  color: #27313e;
  background: #fff;
  outline: none;
}
input,
select {
  height: 34px;
  padding: 0 8px;
  font-size: 11px;
}
textarea {
  min-height: 82px;
  resize: vertical;
  padding: 8px;
  font-size: 11px;
  line-height: 1.55;
}
input:focus,
select:focus,
textarea:focus {
  border-color: #ef3f36;
}
.field-grid {
  display: grid;
  gap: 8px;
}
.field-grid.four {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.field-grid.two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.color-field {
  grid-template-columns: 40px minmax(0, 1fr) 64px;
  align-items: center;
}
.color-field > span {
  grid-column: 1;
}
.color-field input {
  width: 36px;
  height: 30px;
  padding: 3px;
}
.color-field code {
  overflow: hidden;
  color: #6e7784;
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.alignment-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}
.alignment-row button {
  display: grid;
  height: 32px;
  place-items: center;
  border: 1px solid #d5d9df;
  border-radius: 4px;
  color: #66717f;
  background: #fff;
}
.alignment-row button.active {
  color: #e63831;
  border-color: #ef3f36;
  background: #fff2f1;
}
.layer-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}
.layer-actions button,
.lock-button {
  display: flex;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid #d5d9df;
  border-radius: 5px;
  color: #505b68;
  background: #fff;
  font-size: 10px;
  font-weight: 700;
}
.lock-button {
  width: 100%;
}
.no-selection {
  display: grid;
  place-items: center;
  gap: 12px;
  padding: 46px 24px;
  color: #8a929e;
  text-align: center;
}
.no-selection span {
  width: 58px;
  height: 74px;
  border: 1px dashed #b7bdc6;
  background: #fff;
}
.no-selection p {
  max-width: 180px;
  margin: 0;
  font-size: 11px;
  line-height: 1.7;
}
</style>
