export const route = [
  [
    "1 月",
    "厦门",
    "新年第一飞，周末看海",
    "新年第一飞，周末就去厦门看海。",
    "回流票幸运儿",
    "sea",
  ],
  [
    "1 月",
    "西双版纳",
    "冬天也能钻进热带",
    "不用请假，也能从一月钻进热带。",
    "物理逃冬",
    "forest",
  ],
  [
    "3 月",
    "成都 / 毕棚沟",
    "凌晨落地、雪山、火锅和极限返程",
    "凌晨落地，雪山接火锅，返程才是极限运动。",
    "极限特种兵",
    "snow",
  ],
  [
    "4 月",
    "银川",
    "清明三天，西北旷野",
    "清明三天，西北的旷野比想象中松弛。",
    "时间压缩大师",
    "sand",
  ],
  [
    "4 月",
    "菲律宾",
    "薄荷岛、Oslob、墨宝、海龟与潜水",
    "从薄荷岛到 Oslob，再到墨宝。下水，找海龟！",
    "随机航线",
    "sea",
  ],
  [
    "7 月",
    "景德镇",
    "摆烂式周末，陶瓷与高铁",
    "高铁负责赶路，我负责摆烂和看陶瓷。",
    "说走就走",
    "city",
  ],
  [
    "9 月",
    "贵州安顺",
    "瀑布、飞行和周末冲刺",
    "打个飞的去看瀑布，周末冲刺成功。",
    "午夜提车人",
    "forest",
  ],
  [
    "9 月",
    "桂林阳朔",
    "山水、骑行和短途往返",
    "周末的山水，骑着车慢慢看。",
    "课文实景验证员",
    "forest",
  ],
  [
    "9 月底—10 月初",
    "荷德奥",
    "中秋国庆 11 天，阿姆斯特丹、科隆、慕尼黑、湖区、维也纳",
    "中秋国庆，11 天穿过荷兰、德国和奥地利。",
    "三国通关",
    "snow",
  ],
  [
    "10 月",
    "首尔",
    "单休看演唱会，还顺便完成跨境往返",
    "单休跨境看 con，忙碌且幸福。",
    "追星远征军",
    "night",
  ],
  [
    "11 月",
    "澳门",
    "JX 演唱会，票钱是最大支出",
    "JX 一开唱，澳门这趟最贵的就是门票。",
    "钱包献祭成功",
    "night",
  ],
];
export const stops = ["阿姆斯特丹", "科隆", "慕尼黑", "湖区", "维也纳"];
export function stopsFor(id: number) {
  return id === 4 ? ["薄荷岛", "Oslob", "墨宝"] : id === 8 ? stops : [];
}
export type Asset = {
  id: string;
  name: string;
  video: boolean;
  date: number;
  w: number;
  h: number;
  quality: number;
  hash: string;
  star: boolean;
  thumb: string;
  stop?: string;
};
export function fresh() {
  return route.map(([month, name, tags, line, badge, theme], id) => ({
    month,
    name,
    tags,
    line,
    badge,
    theme,
    id,
    files: [] as Asset[],
    seed: 0,
    lock: 0,
    seen: false,
  }));
}
export type Trip = ReturnType<typeof fresh>[number];
export const layouts = [
  "电影全屏",
  "双屏分镜",
  "漫画分镜",
  "拍立得",
  "记忆胶片",
  "回忆墙",
];
export function select(files: Asset[], limit: number, seed: number) {
  if (files.length <= limit) return files.slice();
  const keep = new Set(files.filter((x) => x.star));
  const sorted = files.slice().sort((a, b) => a.date - b.date);
  const hashes = new Set([...keep].map((x) => x.hash));
  // Sample across time windows, reserving a slot for each tagged stop.
  for (const stop of new Set(sorted.map((x) => x.stop).filter(Boolean))) {
    if (keep.size >= limit) break;
    if ([...keep].some((x) => x.stop === stop)) continue;
    const best = sorted
      .filter((x) => x.stop === stop)
      .sort((a, b) => b.quality - a.quality)[0];
    keep.add(best);
    hashes.add(best.hash);
  }
  const events = new Map<Asset, number>();
  let event = 0;
  sorted.forEach((f, i) => {
    if (i && f.date - sorted[i - 1].date > 90 * 60000) event++;
    events.set(f, event);
  });
  const seen = new Set([...keep].map((x) => events.get(x)));
  const n = limit - keep.size;
  for (let j = 0; j < n; j++) {
    const pool = sorted
      .slice(
        Math.floor((j * files.length) / n),
        Math.floor(((j + 1) * files.length) / n),
      )
      .filter((x) => !keep.has(x));
    const score = (x: Asset) =>
      x.quality +
      (seen.has(events.get(x)) ? 0 : 25) +
      (x.video ? 5 : 0) -
      (hashes.has(x.hash) ? 100 : 0) +
      Math.sin(seed * (1 + (x.date % 997)) + seed * x.quality) * 18;
    const best = pool.sort((a, b) => score(b) - score(a))[0];
    if (best) {
      keep.add(best);
      hashes.add(best.hash);
      seen.add(events.get(best));
    }
  }
  for (const f of files) if (keep.size < limit) keep.add(f);
  return files.filter((f) => keep.has(f));
}
export function frames(t: Trip, seconds: number, all: boolean, style: number) {
  const chosen = select(
    t.files,
    all ? Infinity : Math.max(3, Math.floor(seconds + 0.00001) - 2),
    t.seed,
  );
  const itinerary = stopsFor(t.id);
  if (itinerary.length && chosen.every((f) => f.stop))
    chosen.sort(
      (a, b) => itinerary.indexOf(a.stop!) - itinerary.indexOf(b.stop!),
    );
  const groups: Asset[][] = [];
  for (const f of chosen) {
    const last = groups.at(-1);
    if (
      !last ||
      last === groups[0] ||
      f === chosen.at(-1) ||
      last.length >= 4 ||
      f.video ||
      last[0].video ||
      f.stop !== last[0].stop
    )
      groups.push([f]);
    else last.push(f);
  }
  if (!groups.length) groups.push([]);
  return groups.map((files, i) => ({
    files,
    layout:
      files.length < 2
        ? 0
        : files.length === 2
          ? 1
          : 2 + ((i + t.id + t.seed + style) % 4),
  }));
}
export function compose(
  trips: Trip[],
  length: number,
  style: number,
  beats: number[] = [],
) {
  const weights = trips.map((t) =>
    t.lock
      ? 0
      : [5, 5, 7, 4, 10, 4, 5, 4, 15, 5, 6][t.id] / 5 +
        Math.sqrt(t.files.length) * 0.1 +
        t.files.filter((f) => f.star).length * 0.1,
  );
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const spare = Math.max(
    0,
    length - 25 - trips.reduce((a, t) => a + (t.lock || 5), 0),
  );
  let cursor = 8;
  const result = trips.map((t, i) => {
    let seconds = t.lock || 5 + (spare * weights[i]) / total;
    const shots = frames(t, seconds, !length, style);
    if (!t.lock) seconds = Math.max(seconds, shots.length * 1.2 + 1);
    if (!length)
      seconds = Math.max(
        t.lock || 6,
        shots.length * 2 + 2,
        t.id === 8 ? 15 : 0,
      );
    const start = cursor;
    cursor += seconds;
    const parts = shots.map((s, j) => {
      const at = start + 1 + ((seconds - 1) * j) / shots.length;
      const near = j
        ? beats.find(
            (b) =>
              Math.abs(b - at) <
              Math.min(0.16, (seconds - 1) / shots.length / 4),
          )
        : undefined;
      return { ...s, at: near ?? at };
    });
    return { start, end: cursor, parts, t };
  });
  return { result, total: cursor + 17 };
}
