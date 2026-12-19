<script setup lang="ts">
defineProps<{ elapsed: number; photos: string[]; year: string }>();
</script>
<template>
  <section class="finale">
    <div class="mosaic" v-if="elapsed < 5">
      <img
        v-for="(src, i) in photos"
        :key="i"
        :src="src"
        :style="{ animationDelay: i * 0.08 + 's' }"
      />
    </div>
    <div class="box" v-if="elapsed < 5">
      <b>★　{{ year }}　GAME CLEAR　★</b>
      <h2>年度通关</h2>
      <p>11 次出发　·　称号「人形登机牌」</p>
      <div class="marks">
        睡眠质量 <b>F</b>　行动力 <b>SSS</b>　快乐 <b>MAX</b>
      </div>
      <p>最强技能　来都来了</p>
    </div>
    <div class="box" v-else-if="elapsed < 7">
      <b>✓ 存档成功</b>
      <p>现在可以好好休息了。</p>
    </div>
    <template v-else-if="elapsed < 8"><div class="blackout" /></template>
    <div class="alert" v-else-if="elapsed < 9.5">⚠ 检测到异常操作</div>
    <div class="ticket" v-else-if="elapsed < 16">
      <div class="head">✈　周末特价航班 <span>模拟查询</span></div>
      <h2>南京　→　不限</h2>
      <p>下个周末　 /　价格从低到高</p>
      <div class="reply" v-if="elapsed >= 11.6">……你又在干什么？</div>
      <div class="choice" v-if="elapsed >= 13.5">▶ 出发　　换个地方出发</div>
    </div>
    <div v-else class="flight">
      <div>✈</div>
      正在读取玩家存档……
    </div>
  </section>
</template>
<style scoped>
.finale,
.blackout,
.mosaic {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: #100c2488;
}
.mosaic {
  grid-template-columns: repeat(3, 1fr);
  grid-auto-rows: 25%;
  opacity: 0.52;
  overflow: hidden;
}
.mosaic img {
  object-fit: cover;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  animation: rise 0.4s both;
}
.box,
.alert,
.ticket {
  position: relative;
  text-align: center;
  padding: 24px 12px;
  width: min(89%, 410px);
  border: 3px solid #ffd875;
  background: #211931;
  box-shadow: 6px 6px #130b23;
  animation: rise 0.2s both;
}
.box h2 {
  font-size: clamp(32px, 6vh, 52px);
  margin: 10px;
}
.marks {
  font-size: 13px;
  padding: 12px 0;
  border-block: 2px dashed #534560;
}
.blackout {
  background: #090714;
}
.alert {
  border-color: #ff7357;
  font-size: 20px;
  font-weight: 900;
  color: #ff947d;
}
.ticket {
  background: #fff1cc;
  color: #211932;
  border: 0;
  padding: 0 0 16px;
  min-height: min(270px, 90vh);
}
.head {
  background: #ffb83d;
  text-align: left;
  padding: 12px;
  font-weight: 800;
}
.head span {
  float: right;
  font-size: 12px;
}
.ticket p {
  padding-bottom: 14px;
  border-bottom: 2px dashed #a59274;
}
.reply {
  font-weight: 900;
  font-size: 21px;
  animation: rise 0.2s both;
}
.choice {
  margin: 12px 12px 0;
  background: #281e3b;
  color: #ffdb78;
  padding: 10px;
}
.flight {
  text-align: center;
  font-weight: bold;
}
.flight div {
  font-size: 58px;
  animation: fly 1s linear both;
}
@keyframes fly {
  from {
    transform: translate(-55vw, 22vh) rotate(-20deg);
  }
  to {
    transform: translate(55vw, -30vh) rotate(-20deg);
  }
}
</style>
