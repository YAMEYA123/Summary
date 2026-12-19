<script setup lang="ts">
import { ref, computed, watch, onMounted } from "vue";
import Land from "./Land.vue";
import Photo from "./Photo.vue";
import { compose, layouts, stopsFor, type Trip } from "./route";
import {
  blank,
  save,
  load,
  store,
  read,
  backup,
  restore,
  temporary,
  analyze,
  rhythm,
  download,
} from "./storage";
const p = ref(blank()),
  view = ref("home"),
  index = ref(0),
  notice = ref("正在读取存档"),
  busy = ref(""),
  clock = ref(0),
  single = ref(-1),
  record = ref(false),
  quota = ref(""),
  stop = ref(""),
  cancel = ref(false);
const current = computed(() => p.value.trips[index.value]),
  timeline = computed(() =>
    compose(p.value.trips, p.value.length, p.value.style, p.value.beats),
  );
const row = computed(() => timeline.value.result[index.value]),
  count = computed(() => p.value.trips.reduce((a, t) => a + t.files.length, 0));
const scene = computed(() =>
  timeline.value.result.find(
    (s) => clock.value >= s.start && clock.value < s.end,
  ),
);
const shot = computed(() =>
  scene.value?.parts.filter((x) => x.at <= clock.value).at(-1),
);
const visited = computed(() => p.value.trips.filter((x) => x.seen).length);
const wall = computed(() =>
  timeline.value.result.flatMap((s) => s.parts[0].files.slice(0, 1)),
);
import { notes } from "./notes";
import { events, cue } from "./events";
import SystemMessage from "./SystemMessage.vue";
import GameHUD from "./GameHUD.vue";
import EndingScene from "./EndingScene.vue";
const phase = computed(() =>
  scene.value
    ? (clock.value - scene.value.start) / (scene.value.end - scene.value.start)
    : 0,
);
const message = computed(() =>
  scene.value ? cue(scene.value.t.id, phase.value, p.value.density ?? 1) : "",
);
const ending = computed(() => clock.value - timeline.value.total + 17);
const photos = computed(() => wall.value.map((a) => a.thumb));
const closing = ref(false);
function previewEnding() {
  play(-1, false, true);
}

const chapter = computed(() => {
  let s = scene.value;
  if (!s) return "";
  const places = stopsFor(s.t.id);
  return (
    places[
      Math.floor(((clock.value - s.start) / (s.end - s.start)) * places.length)
    ] || ""
  );
});
const subtitle = computed(() =>
  p.value.trips[0].name === "厦门" && p.value.trips[10].name === "澳门"
    ? "从厦门的海，到澳门的安可"
    : "从" + p.value.trips[0].name + "，到" + p.value.trips[10].name,
);
const phrase = computed(() => {
  const s = scene.value;
  if (!s) return "";
  const progress = (clock.value - s.start) / (s.end - s.start);
  if (progress < 0.2 || progress > 0.8) return s.t.line;
  if (chapter.value)
    return (
      (s.t.id === 8 ? "11 天三国游" : "菲律宾潜水线") + " · " + chapter.value
    );
  const tags = s.t.tags.split(/[、，]/).filter(Boolean);
  return tags[Math.floor(((progress - 0.2) / 0.6) * tags.length)] || s.t.line;
});
const num = (n: number) => String(n).padStart(2, "0");
let ready = false,
  timeout = 0;
async function persist() {
  try {
    await save(p.value);
    notice.value = temporary()
      ? "部分文件仅本次可用，请备份"
      : "已存至此浏览器";
  } catch {
    notice.value = "未能保存，请导出备份";
  }
}
onMounted(async () => {
  try {
    p.value = { ...blank(), ...(await load()) };
    notice.value = "本地存档";
  } catch {
    notice.value = "仅本次可用，请及时备份";
  }
  ready = true;
  const q = await navigator.storage?.estimate?.().catch(() => null);
  if (q?.quota)
    quota.value =
      "浏览器估算剩余 " + ((q.quota - (q.usage || 0)) / 1e9).toFixed(1) + " GB";
});
watch(
  p,
  () => {
    if (ready) {
      clearTimeout(timeout);
      timeout = window.setTimeout(persist, 200);
    }
  },
  { deep: true },
);
watch(index, () => (stop.value = ""));
function edit(i: number) {
  index.value = i;
  view.value = "edit";
}
async function legacy() {
  if (!confirm("将旧版同一浏览器中的素材追加到对应关卡？")) return;
  await task("读取旧版", async () => {
    const db = await new Promise<IDBDatabase>((ok, no) => {
      const req = indexedDB.open("travelRail26");
      req.onupgradeneeded = () => req.transaction?.abort();
      req.onerror = () => no("没有找到同来源的旧存档");
      req.onsuccess = () => ok(req.result);
    });
    const old = await new Promise<{ trips: { files: File[] }[] }>((ok, no) => {
      const req = db.transaction("data").objectStore("data").get(1);
      req.onsuccess = () => ok(req.result);
      req.onerror = no;
    });
    db.close();
    if (!old?.trips) throw Error("旧项目为空");
    for (const [i, t] of old.trips.entries())
      for (const f of t.files) p.value.trips[i].files.push(await analyze(f));
  });
}
const history: string[] = [];
function snapshot() {
  history.push(JSON.stringify(p.value));
  if (history.length > 4) history.shift();
}
function undo() {
  if (history.length) p.value = JSON.parse(history.pop()!);
  else alert("还没有可撤销的编排");
}
function shuffle(all = false) {
  snapshot();
  for (const t of all ? p.value.trips : [current.value]) if (!t.lock) t.seed++;
}
function move<T>(list: T[], i: number, j: number) {
  if (j < 0 || j >= list.length) return;
  snapshot();
  list.splice(j, 0, list.splice(i, 1)[0]);
}
function shift(i: number) {
  let j = index.value + i;
  if (j < 0 || j > 10) return;
  move(p.value.trips, index.value, j);
  index.value = j;
}
async function task(label: string, fn: () => Promise<void>) {
  busy.value = label;
  cancel.value = false;
  try {
    await fn();
  } catch (e) {
    alert("操作未完成。" + String(e));
  } finally {
    busy.value = "";
  }
}
function pick(e: Event) {
  let input = e.target as HTMLInputElement;
  const files = Array.from(input.files || []);
  input.value = "";
  return files;
}
async function add(e: Event, dir = false) {
  const files = pick(e),
    t = current.value;
  if (!files.length) return;
  await task("读取素材", async () => {
    const bad: string[] = [];
    for (const [j, f] of files.entries()) {
      if (cancel.value) break;
      let target = t;
      if (dir) {
        const i =
          Number(f.webkitRelativePath.split("/").at(-2)?.match(/^\d+/)?.[0]) -
          1;
        if (!p.value.trips[i]) {
          bad.push(f.name);
          continue;
        }
        target = p.value.trips[i];
      }
      busy.value = "本地分析 " + (j + 1) + " / " + files.length;
      try {
        const a = await analyze(f);
        target.files.push({
          ...a,
          stop: stopsFor(target.id).includes(stop.value) ? stop.value : "",
        });
      } catch {
        bad.push(f.name);
      }
    }
    await persist();
    if (bad.length)
      alert(
        "未导入 " +
          bad.length +
          " 份，请检查目录编号或媒体格式。" +
          bad.slice(0, 4).join("、"),
      );
  });
}
let music = new Audio(),
  audio: AudioContext | undefined,
  frame = 0,
  back = "home";
async function song(e: Event) {
  const [f] = pick(e);
  if (!f) return;
  await task("分析音乐节奏", async () => {
    const beats = await rhythm(f);
    p.value.music = await store(f);
    p.value.musicName = f.name;
    p.value.beats = beats;
  });
}
async function prepare() {
  music.pause();
  if (music.src) URL.revokeObjectURL(music.src);
  music.removeAttribute("src");
  if (p.value.music) {
    const f = await read(p.value.music);
    if (f) {
      music.src = URL.createObjectURL(f);
      music.loop = true;
      music.volume = 0.5;
    }
  }
}
watch(() => p.value.music, prepare);
function ding(n: number) {
  if (!p.value.sound || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain();
  o.type = "triangle";
  o.frequency.value = n;
  o.connect(g);
  g.connect(audio.destination);
  g.gain.value = 0.09;
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.4);
  o.start();
  o.stop(audio.currentTime + 0.41);
}
function exit() {
  cancelAnimationFrame(frame);
  music.pause();
  view.value = back;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  persist();
}
function play(i = -1, rec = false, endOnly = false) {
  if (
    rec &&
    !confirm("请先开启系统录屏。确定后倒数 3 秒，片尾停留。点击画面退出。")
  )
    return;
  back = view.value;
  record.value = rec;
  single.value = i;
  if (rec) document.documentElement.requestFullscreen?.().catch(() => {});
  try {
    audio ??= new AudioContext();
    audio.resume();
  } catch {}
  closing.value = endOnly;
  const offset = endOnly
    ? timeline.value.total - 17
    : i >= 0
      ? timeline.value.result[i].start
      : rec
        ? -3
        : 0;
  const begin = performance.now();
  clock.value = offset;
  view.value = "play";
  let finishStep = 0,
    last = -1,
    started = false;
  function run(now: number) {
    clock.value = offset + Math.max(0, now - begin) / 1000;
    if (clock.value >= 0 && !started) {
      started = true;
      if (music.src) {
        music.currentTime = Number.isFinite(music.duration)
          ? Math.max(0, offset) % music.duration
          : 0;
        music.play().catch(() => {});
      }
      ding(392);
    }
    if (i >= 0 && clock.value >= timeline.value.result[i].end) {
      p.value.trips[i].seen = true;
      exit();
      return;
    }
    const s = scene.value;
    if (s && s.t.id !== last) {
      last = s.t.id;
      ding(660);
    }
    if (i < 0 && !closing.value)
      for (const item of timeline.value.result)
        if (clock.value >= item.end) item.t.seen = true;
    if (ending.value >= 0) {
      const step = [0, 5, 7, 8, 9.5, 11.6, 13.5, 16].filter(
        (n) => ending.value >= n,
      ).length;
      if (step !== finishStep) {
        finishStep = step;
        if (step >= 3) music.pause();
        if (step !== 3) ding([0, 880, 660, 0, 190, 580, 330, 740, 990][step]);
      }
    }
    if (clock.value >= timeline.value.total) {
      music.pause();

      if (!rec) exit();
      return;
    }
    frame = requestAnimationFrame(run);
  }
  frame = requestAnimationFrame(run);
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && view.value === "play") exit();
});
function exportList() {
  download(
    new Blob([
      timeline.value.result
        .map((s) =>
          [
            s.t.month,
            s.t.name,
            s.t.line,
            ...s.parts.map(
              (z) =>
                z.at.toFixed(2) +
                "s " +
                layouts[z.layout] +
                " " +
                z.files.map((f) => f.name).join(" / "),
            ),
          ].join("\n"),
        )
        .join("\n\n"),
    ]),
    "年度分镜.txt",
  );
}
function recover(e: Event) {
  const [f] = pick(e);
  if (f && confirm("用备份替换当前项目？"))
    task("恢复中", async () => {
      const next = await restore(f);
      snapshot();
      p.value = { ...blank(), ...next };
      index.value = 0;
    });
}
</script>
<template>
  <main :class="view">
    <Land :theme="scene && view === 'play' ? scene.t.theme : 'sunset'" />
    <template v-if="view === 'home'">
      <header>
        <b>♥ ♥ ♥</b><span>{{ p.year }}　/　{{ p.player }}</span>
      </header>
      <section class="cover">
        <b>✦　T R A V E L　Q U E S T　✦</b>
        <h1>周末出逃记</h1>
        <strong>{{ subtitle }}</strong>
        <p>11 次出发　·　系统仍在尝试理解你</p>
      </section>
      <nav>
        <button class="gold" @click="play()">
          ▶　年度放映　{{ Math.round(timeline.total) }}s
        </button>
        <div>
          <button @click="view = 'map'">旅行地图</button
          ><button @click="edit(index)">编辑旅程</button
          ><button @click="play(-1, true)">● 录屏模式</button>
        </div>
      </nav>
    </template>
    <section v-else-if="view === 'map'" class="panel">
      <header>
        <button @click="view = 'home'">← 首页</button
        ><b>记忆碎片　{{ visited }} / 11</b>
      </header>
      <h2>出逃路线</h2>
      <p>11 关 · {{ notes.length }} 篇旅行笔记 · 系统耐心有限</p>
      <details class="journal">
        <summary>翻阅我的小红书笔记</summary>
        <template v-for="t in p.trips" :key="t.id"
          ><a
            v-if="notes[t.id]"
            :href="notes[t.id].url"
            target="_blank"
            rel="noopener noreferrer"
            >{{ notes[t.id].title }} ↗</a
          ></template
        >
      </details>
      <div class="path">
        <button
          v-for="(t, i) in p.trips"
          :key="t.id"
          @click="play(i)"
          :class="{ lit: t.seen }"
        >
          <small>{{ t.seen ? "★" : "LV." + num(i + 1) }}　{{ t.month }}</small
          >{{ t.name }}<small>{{ events[t.id][0] }}</small>
        </button>
      </div>
      <button class="gold" @click="play()">从头放映</button>
    </section>
    <section v-else-if="view === 'edit'" class="panel">
      <header>
        <button @click="view = 'home'">← 首页</button
        ><small>{{ notice }}</small>
      </header>
      <h2>
        旅行存档
        <small>{{ count }} 份素材 · {{ Math.round(timeline.total) }} 秒</small>
      </h2>
      <div class="flex">
        <select v-model="index" aria-label="选择关卡">
          <option v-for="(t, i) in p.trips" :value="i">
            {{ num(i + 1) }} · {{ t.name }}
          </option></select
        ><button @click="shift(-1)">前移</button
        ><button @click="shift(1)">后移</button>
      </div>
      <div class="fields">
        <label>月份<input v-model="current.month" /></label
        ><label>目的地<input v-model="current.name" /></label>
      </div>
      <label>旅行关键词<input v-model="current.tags" /></label>
      <a
        v-if="notes[current.id]"
        class="source"
        :href="notes[current.id].url"
        target="_blank"
        rel="noopener noreferrer"
        >{{ notes[current.id].title }} ↗</a
      >
      <label>画面字幕<input v-model="current.line" /></label>
      <div class="fields">
        <label>成就<input v-model="current.badge" /></label
        ><label
          >场景<select v-model="current.theme">
            <option
              v-for="(v, k) in {
                sea: '海岛',
                snow: '雪山',
                sand: '旷野',
                city: '城镇',
                forest: '山林',
                night: '夜场',
              }"
              :value="k"
            >
              {{ v }}
            </option>
          </select></label
        >
      </div>
      <label v-if="stopsFor(current.id).length"
        >本批素材停靠点<select v-model="stop">
          <option value="">整段旅程</option>
          <option v-for="s in stopsFor(current.id)">{{ s }}</option>
        </select></label
      >
      <div class="flex">
        <label class="btn"
          >＋ 本站素材<input
            hidden
            type="file"
            accept="image/*,video/*,.mov"
            multiple
            @change="add($event)" /></label
        ><button @click="play(index)">▶ 预览本站</button
        ><button @click="current.files.sort((a, b) => a.date - b.date)">
          按日期排
        </button>
      </div>
      <p>
        Live 图请先导出视频。点星号保留高光，箭头调整顺序。{{
          row.parts.flatMap((x) => x.files).length
        }}
        / {{ current.files.length }} 份入片。
      </p>
      <div class="strip">
        <figure v-for="(a, j) in current.files" :key="a.id">
          <img loading="lazy" :src="a.thumb" :alt="a.name" /><small>{{
            a.stop || a.name
          }}</small>
          <div>
            <button @click="a.star = !a.star">
              {{ a.star ? "★" : "☆" }}</button><button
              @click="move(current.files, j, j - 1)"
            >
              ←</button
            ><button @click="move(current.files, j, j + 1)">→</button
            ><button
              @click="
                snapshot();
                current.files.splice(j, 1);
              "
            >
              ×
            </button>
          </div>
        </figure>
      </div>
      <div class="flex">
        <button @click="shuffle()" :disabled="!!current.lock">换一版</button
        ><button @click="current.lock = current.lock ? 0 : row.end - row.start">
          {{ current.lock ? "解锁本站" : "锁定时长和编排" }}</button
        ><button @click="undo">撤销编排</button>
      </div>
      <h3>年度放映</h3>
      <div class="flex">
        <label
          >吐槽密度
          <select v-model="p.density">
            <option :value="0">低 · 只抖包袱</option>
            <option :value="1">中 · 有来有回</option>
            <option :value="2">高 · 全程碎碎念</option>
          </select></label
        ><button @click="previewEnding">试看结尾</button>
      </div>
      <div class="flex">
        <select v-model="p.length" aria-label="时长">
          <option :value="90">极速 90 秒</option>
          <option :value="150">年度 150 秒</option>
          <option :value="0">完整回忆</option></select
        ><select v-model="p.style" aria-label="风格">
          <option :value="0">治愈冒险</option>
          <option :value="1">欢乐闯关</option>
          <option :value="2">电影感</option></select
        ><button @click="shuffle(true)">全部重排</button>
      </div>
      <p v-if="p.length && Math.abs(timeline.total - p.length) > 1">
        保留高光和最短镜头时长，实际约 {{ Math.round(timeline.total) }} 秒。
      </p>
      <div class="flex">
        <label class="btn"
          >♫ 选音乐<input
            hidden
            type="file"
            accept="audio/*"
            @change="song" /></label
        ><button
          v-if="p.music"
          @click="
            p.music = '';
            p.beats = [];
          "
        >
          {{ p.musicName }} ×</button
        ><label><input type="checkbox" v-model="p.sound" />音效</label
        ><label><input type="checkbox" v-model="p.voice" />视频原声</label>
      </div>
      <button class="gold" @click="play()">▶　预览年度冒险</button>
      <details>
        <summary>玩家、导入与备份</summary>
        <div class="fields">
          <label>玩家<input v-model="p.player" /></label
          ><label>年份<input v-model="p.year" /></label>
        </div>
        <p>
          {{ quota }}。整年导入请选择包含 01 至 11
          编号子文件夹的目录。素材复制到浏览器，请保留原件。
        </p>
        <div class="flex">
          <label class="btn"
            >整年导入<input
              hidden
              type="file"
              webkitdirectory
              multiple
              @change="add($event, true)" /></label
          ><button @click="legacy">导入旧版素材</button
          ><button @click="exportList">导出分镜</button
          ><button @click="task('保存', () => backup(p, false))">
            存档 JSON</button
          ><button @click="task('打包', () => backup(p, true))">完整 ZIP</button
          ><label class="btn"
            >恢复备份<input
              hidden
              type="file"
              accept=".json,.zip"
              @change="recover"
          /></label>
        </div>
        <p>
          JSON 依赖本机原素材，ZIP 跨设备使用，限 1.9 GB。恢复前请备份当前项目。
        </p>
      </details>
    </section>
    <section v-else class="show" :class="'style' + p.style" @click="exit">
      <section v-if="clock < 8" class="cover boot">
        <h1 v-if="clock < 0">{{ Math.ceil(-clock) }}</h1>
        <template v-else-if="clock < 2"
          ><b>TRAVEL QUEST / {{ p.year }}</b>
          <h2>正在读取玩家存档……</h2></template
        >
        <template v-else-if="clock < 4"
          ><b>⚠ 检测到异常行为</b>
          <h2>一年出发 11 次</h2>
          <strong>动机分析失败。</strong></template
        >
        <template v-else
          ><b>PLAYER 01　/　{{ p.player }}</b>
          <h1>周末出逃记</h1>
          <strong>职业：游客　副业：上班</strong>
          <p>行动力 SSS　睡眠需求存疑　技能「来都来了」</p></template
        >
      </section>
      <template v-else-if="scene">
        <div
          v-if="shot?.files.length"
          :key="shot.at"
          class="grid"
          :class="[
            'l' + shot.layout,
            'n' + shot.files.length,
            { wide: shot.files[0].w > shot.files[0].h },
          ]"
        >
          <figure v-for="a in shot.files" :key="a.id">
            <Photo :file="a" :voice="p.voice" />
          </figure>
        </div>
        <header>
          <b
            >LV. {{ num(timeline.result.indexOf(scene) + 1) }}　{{
              scene.t.month
            }}</b
          ><span>◆ {{ num(timeline.result.indexOf(scene) + 1) }} / 11</span>
        </header>
        <div class="progress">
          <i v-for="s in timeline.result" :class="{ lit: s.start <= clock }" />
        </div>
        <div class="stamp" v-if="!shot?.files.length" :key="phrase">
          <small
            >✦　{{ scene.t.month }}　/　{{
              num(timeline.result.indexOf(scene) + 1)
            }}　✦</small
          >
          <h2>{{ scene.t.name }}</h2>
          <strong>{{ phrase }}</strong>
        </div>
        <GameHUD :id="scene.t.id" :phase="phase" />
        <SystemMessage
          :id="scene.t.id"
          :phase="phase"
          :density="p.density ?? 1"
        />
        <section v-if="!message" class="caption" :key="scene.t.id">
          <b>{{
            phase > 0.92 ? "★ " + scene.t.badge : events[scene.t.id][0]
          }}</b>
          <template v-if="shot?.files.length"
            ><h2>{{ scene.t.name }}</h2>
            <strong>{{ shot.files[0]?.stop || scene.t.line }}</strong></template
          >
          <p v-else>
            {{
              chapter ||
              (phase > 0.92
                ? "通关！"
                : "LV. " + num(timeline.result.indexOf(scene) + 1))
            }}
          </p>
        </section>
      </template>
      <EndingScene v-else :elapsed="ending" :photos="photos" :year="p.year" />
    </section>
    <aside v-if="busy">
      {{ busy }}
      <button v-if="busy.startsWith('本地')" @click="cancel = true">
        停止
      </button>
    </aside>
  </main>
</template>
