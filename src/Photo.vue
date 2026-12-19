<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import type { Asset } from "./route";
import { read } from "./storage";
const props = defineProps<{ file: Asset; voice: boolean }>();
const src = ref("");
let active = true;
onMounted(async () => {
  const f = await read(props.file.id);
  if (active && f) src.value = URL.createObjectURL(f);
});
onUnmounted(() => {
  active = false;
  if (src.value) URL.revokeObjectURL(src.value);
});
</script>
<template>
  <video
    v-if="file.video && src"
    :src="src"
    :poster="file.thumb"
    :muted="!voice"
    autoplay
    playsinline
    loop
    @error="src = ''"
  /><img v-else :src="src || file.thumb" :alt="file.name" />
</template>
