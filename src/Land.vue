<template><canvas ref="el" aria-hidden="true" /></template>
<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
const props = defineProps<{ theme: string }>(),
  el = ref<HTMLCanvasElement>();
let frame = 0,
  prev = -100;
onUnmounted(() => cancelAnimationFrame(frame));
onMounted(() => {
  const c = el.value!,
    g = c.getContext("2d")!,
    ink = "#201932",
    sin = Math.sin;
  const r = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  };
  function draw(time: number) {
    frame = requestAnimationFrame(draw);
    if (time - prev < 50) return;
    prev = time;
    const t = matchMedia("(prefers-reduced-motion:reduce)").matches
      ? 0
      : time / 1000;
    const W = Math.round((320 * c.clientWidth) / c.clientHeight) || 180;
    if (c.width !== W || c.height !== 320) {
      c.width = W;
      c.height = 320;
    }
    const theme = props.theme;
    const colors: Record<string, string[]> = {
      sea: ["#25468e", "#42acc5", "#ffe2aa", "#228aa6"],
      forest: ["#264058", "#5da495", "#ffe998", "#266d69"],
      snow: ["#425293", "#a0bbf1", "#fff3e0", "#626098"],
      night: ["#100e35", "#402775", "#e67797", "#31265d"],
      sand: ["#883857", "#f88452", "#ffdf91", "#be5f44"],
    };
    const [a, b, d, lake] = colors[theme] || [
      "#36296b",
      "#ca6295",
      "#ffcf8a",
      "#865584",
    ];
    const sky = g.createLinearGradient(0, 0, 0, 196);
    sky.addColorStop(0, a);
    sky.addColorStop(0.54, b);
    sky.addColorStop(0.91, d);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, 320);
    for (let i = 1; i < W / 2; i++) {
      let x = (i * 137) % W,
        y = (i * i * 13) % 115;
      r(x, y, 1, 1, "#fff7cd99");
      if (i % 13 === 0) {
        r(x - 1, y, 3, 1, d);
        r(x, y - 2, 1, 5, d);
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = ((i * 87 + t * 2) % (W + 65)) - 55,
        y = 76 + ((i * 17) % 66);
      for (let j = 0; j < 6; j++)
        r(x + j * 7, y - (j % 3) * 2, 14, 2 + (j % 3) * 2, "#ffdfc348");
    }
    const sun = W * 0.68;
    for (let j = -24; j < 24; j++) {
      let dx = Math.round(Math.sqrt(576 - j * j));
      if (j < 6 || j % 4) r(sun - dx, 145 + j, 2 * dx, 1, "#fff3b6");
    }
    for (let k = 0; k < 3; k++)
      for (let x = 0; x < W; x++) {
        const u = x + k * 74 + t * (k + 1),
          y =
            160 +
            k * 10 +
            12 * sin(u * 0.054) +
            5 * sin(u * 0.117) +
            2 * sin(u * 0.39);
        r(x, y, 1, 203 - y, [b, lake, "#382c59"][k]);
        if (theme === "snow" && y < 153)
          r(x, y, 1, 154 - y + sin(x) * 3, "#fff5e3");
        if ((theme === "night" || theme === "city") && k === 2 && x % 8 === 0) {
          const h = 8 + Math.floor(19 * (1 + sin(x * 7)));
          r(x, y - h, 8, h + 3, "#392851");
          for (let j = 3; j < h; j += 5) r(x + 2, y - j, 3, 2, d);
        }
      }
    r(0, 187, W, 60, lake);
    for (let i = 0; i < W * 2; i++)
      r(
        ((i * 53) % W) + sin(i + t) * 3,
        187 + ((i * 13) % 54),
        (i % 9) + 1,
        1,
        "#ffc0a85c",
      );
    for (let j = 0; j < 45; j++)
      r(sun - 5 + sin(t + j) * j * 0.45, j + 187, 5 + (j % 11), 1, d);
    for (let i = 0; i < 4; i++) {
      let x = W * 0.23 + i * 9 + sin(t * 0.5) * 9,
        y = 138 + (i % 3) * 4;
      r(x, y, 2, 1, ink);
      r(x + 2, y + 1, 2, 1, ink);
      r(x + 4, y, 2, 1, ink);
    }
    r(0, 226, W, 5, ink);
    for (let x = (-t * 16) % 30; x < W; x += 30) {
      r(x, 230, 6, 30, ink);
      for (let j = 0; j < 10; j++) {
        r(x + 6, 230 + j, 11 - j, 1, ink);
        r(x + 20 + j, 230 + j, 10 - j, 1, ink);
      }
    }
    const nose = W * 0.74 + Math.sin(t * 0.33) * W * 0.09;
    for (let x = nose - 54; x > -58; x -= 56) {
      r(x, 206, 55, 18, ink);
      r(x + 2, 204, 49, 3, ink);
      r(x + 5, 203, 18, 1, ink);
      r(x + 1, 207, 52, 15, "#ec563c");
      r(x + 1, 208, 52, 10, "#fff0ba");
      for (let i = 0; i < 6; i++) {
        r(x + 3 + i * 8, 209, 6, 7, ink);
        r(x + 4 + i * 8, 210, 4, 5, "#ffae48");
        r(x + 4 + i * 8, 210, 4, 2, "#ffdb75");
      }
      r(x + 51, 209, 4, 7, ink);
      r(x + 53, 219, 3, 2, "#ffed92");
      r(x + 6, 223, 7, 3, ink);
      r(x + 42, 223, 7, 3, ink);
    }
    for (let x = 0; x < W; x++) {
      let y = 242 + 4 * sin(x * 0.06 + t) + 2 * sin(x * 3 + t * 4);
      r(x, y, 1, 90, ink);
      if (x % 7 === 0) r(x, y - 2, 2, 2, "#bc607c");
    }
    for (let i = 0; i < W / 55; i++) {
      let x = ((i * 83 + 10000 * (W + 60) - t * 22) % (W + 60)) - 30;
      r(x, 181, 2, 69, ink);
      r(x - 4, 185, 11, 2, ink);
      r(x - 2, 183, 1, 4, ink);
    }
    r(0, 187, W, 1, ink);
  }
  frame = requestAnimationFrame(draw);
});
</script>
