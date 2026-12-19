<script setup lang="ts">
import { computed } from "vue";
import { cue } from "./events";
const props = defineProps<{ id: number; phase: number; density: number }>();
const text = computed(() => cue(props.id, props.phase, props.density));
</script>
<template>
  <div class="radio" :key="text" v-if="text">
    <b
      >▣　{{
        id === 4
          ? "航线故障"
          : id === 10
            ? "支出示意"
            : id === 5
              ? "攻略进度"
              : "系统频道"
      }}　<span>•••</span></b
    >
    <div v-if="id === 10 || id === 5" class="track">
      <div :class="{ burst: id === 10 }"></div>
    </div>
    <div class="words">{{ text }}</div>
  </div>
</template>
<style scoped>
.radio {
  position: absolute;
  z-index: 6;
  width: min(89%, 460px);
  bottom: 6%;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 16px;
  border: 2px solid #ffe7ae;
  box-shadow:
    0 0 0 4px #211933,
    0 6px 0 4px #120c24;
  background: #211934f5;
  animation: rise 0.15s both;
}
b {
  display: block;
  font: 700 12px monospace;
  color: #ffcc64;
  letter-spacing: 2px;
  margin-bottom: 6px;
}
span {
  float: right;
}
.words {
  font-weight: bold;
  line-height: 1.55;
  font-size: clamp(15px, 4vw, 18px);
  animation: print 0.32s steps(16) both;
}
.track {
  height: 6px;
  background: #514365;
  margin: 8px 0;
}
.track div {
  background: #64efbb;
  height: 100%;
  width: 12%;
}
.track .burst {
  background: #ff745c;
  width: 113%;
  animation: overflow 0.4s both;
}
@keyframes overflow {
  from {
    width: 5%;
  }
}
@keyframes print {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0);
  }
}
@media (max-height: 520px) {
  .radio {
    bottom: 3%;
    padding: 6px 10px;
  }
  .words {
    font-size: 13px;
  }
}
</style>
