<script setup lang="ts">
import { computed } from "vue";
import StartWorkspace from "@/components/StartWorkspace.vue";
import StudioEditor from "@/components/StudioEditor.vue";
import { useStudioStore } from "@/stores/studio";

const store = useStudioStore();
const hasProject = computed(() => Boolean(store.project));
</script>

<template>
  <StudioEditor v-if="hasProject" />
  <StartWorkspace v-else />
</template>
