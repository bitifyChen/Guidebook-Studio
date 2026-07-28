<script setup lang="ts">
import type { ThemeDefinition } from "@/themes/registry";

const props = defineProps<{ theme: ThemeDefinition }>();
</script>

<template>
  <div
    class="theme-preview"
    :class="theme.renderer"
    :style="{
      '--accent': theme.tokens.accent,
      '--ink': theme.tokens.ink,
      '--paper': theme.tokens.paper,
      '--surface': theme.tokens.surface,
      '--preview-image': `url(${theme.preview.image})`,
    }"
    aria-hidden="true"
  >
    <div class="preview-page cover-page">
      <div class="cover-image"></div>
      <div class="cover-copy">
        <i></i>
        <strong>ISLAND<br />NOTES</strong>
        <span>島嶼慢旅</span>
      </div>
    </div>
    <div class="preview-page content-page">
      <header><b>D1</b><span>海岸與老街</span></header>
      <div class="preview-timeline">
        <i></i>
        <p v-for="index in 4" :key="index">
          <b></b><span></span><small></small>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.theme-preview {
  display: grid;
  width: 100%;
  height: 154px;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  overflow: hidden;
  padding: 12px 30px;
  background: var(--surface);
}

.preview-page {
  position: relative;
  overflow: hidden;
  background: var(--paper);
  box-shadow: 0 4px 12px rgb(15 23 42 / 15%);
}

.cover-image {
  height: 70%;
  background-image: var(--preview-image);
  background-position: center;
  background-size: cover;
}

.cover-copy {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: grid;
  min-height: 38%;
  grid-template-columns: 1fr 1fr;
  align-items: end;
  gap: 4px;
  padding: 10px;
  color: var(--ink);
  background: var(--paper);
}

.cover-copy i {
  position: absolute;
  bottom: 7px;
  left: 10px;
  width: 22px;
  height: 3px;
  background: var(--accent);
}

.cover-copy strong,
.cover-copy span {
  font-size: 7px;
  font-weight: 900;
  line-height: 1.05;
}

.cover-copy span {
  align-self: center;
  text-align: right;
}

.content-page {
  padding: 12px 10px;
}

.content-page header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  color: var(--ink);
}

.content-page header b {
  font-size: 16px;
  font-weight: 900;
}

.content-page header span {
  font-size: 5px;
  font-weight: 800;
}

.preview-timeline {
  position: relative;
  display: grid;
  gap: 12px;
  margin-top: 12px;
  padding-left: 12px;
}

.preview-timeline > i {
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 4px;
  width: 1px;
  background: var(--ink);
}

.preview-timeline p {
  position: relative;
  display: grid;
  gap: 3px;
  margin: 0;
}

.preview-timeline p b {
  position: absolute;
  top: 1px;
  left: -12px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

.preview-timeline p span,
.preview-timeline p small {
  display: block;
  height: 3px;
  background: var(--ink);
}

.preview-timeline p small {
  width: 72%;
  height: 2px;
  opacity: 0.24;
}

.theme-preview.photo {
  background: #dce2ec;
}

.theme-preview.photo .cover-page {
  padding: 7px;
  background: var(--ink);
}

.theme-preview.photo .cover-image {
  height: 100%;
}

.theme-preview.photo .cover-copy {
  right: 7px;
  bottom: 7px;
  left: 7px;
  min-height: 42%;
  color: #fff;
  background: rgb(4 10 22 / 82%);
}

.theme-preview.photo .content-page {
  background: var(--surface);
}

.theme-preview.photo .preview-timeline > i {
  display: none;
}

.theme-preview.photo .preview-timeline {
  gap: 6px;
  padding-left: 0;
}

.theme-preview.photo .preview-timeline p {
  min-height: 19px;
  padding: 5px 5px 3px 10px;
  background: #fff;
  box-shadow: inset 3px 0 var(--accent);
}

.theme-preview.photo .preview-timeline p b {
  display: none;
}
</style>
