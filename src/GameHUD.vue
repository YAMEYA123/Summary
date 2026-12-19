<script setup lang="ts">
defineProps<{ id: number; phase: number }>();
</script>
<template>
  <div class="hud">
    <span
      >体力
      <i
        :style="{
          width:
            (id === 2 && phase > 0.4 && phase < 0.73 ? 0 : id === 6 ? 30 : 80) +
            '%',
        }"
    /></span>
    <span
      >钱包
      <i
        :style="{
          width: ([8, 10].includes(id) && phase > 0.3 ? 7 : 65) + '%',
        }"
    /></span>
    <span>快乐 <i :style="{ width: phase > 0.4 ? '100%' : '70%' }" /></span>
  </div>
</template>
<style scoped>
.hud {
  position: absolute;
  top: 12%;
  left: 6%;
  display: flex;
  gap: 14px;
  z-index: 3;
  color: white;
  font: bold 11px monospace;
  text-shadow: 0 1px 3px #210c20;
}
span {
  width: 48px;
  background: linear-gradient(transparent 74%, #251d3b 74%);
}
i {
  display: block;
  height: 4px;
  margin-top: 3px;
  background: #ff8271;
  transition: width 0.5s;
}
span + span i {
  background: #ffda6a;
}
span:last-child i {
  background: #80edc2;
}
@media (max-height: 520px) {
  .hud {
    display: none;
  }
}
</style>
