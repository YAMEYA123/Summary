import { get, set, setMany, del } from "idb-keyval";
import { Zip, ZipPassThrough, strToU8, strFromU8 } from "fflate";
import exifr from "exifr";
import { fresh, type Trip } from "./route";
export const blank = () => ({
  trips: fresh(),
  music: "",
  musicName: "",
  beats: [] as number[],
  style: 1,
  density: 1,
  length: 150,
  sound: true,
  voice: false,
  player: "周末冒险家",
  year: "2026",
});
export type Project = ReturnType<typeof blank>;
export const load = () => get<Project>("quest-v1");
export const save = (p: Project) =>
  set("quest-v1", JSON.parse(JSON.stringify(p)));
const cache = new Map<string, File>();
export async function store(f: File, id = crypto.randomUUID() as string) {
  try {
    await set("file:" + id, f);
  } catch {
    cache.set(id, f);
  }
  return id;
}
export function temporary() {
  return cache.size > 0;
}
export function remove(id: string) {
  cache.delete(id);
  return del("file:" + id);
}
export async function read(id: string) {
  return (
    cache.get(id) || (await get<File>("file:" + id).catch(() => undefined))
  );
}
export async function analyze(f: File) {
  const video = f.type.startsWith("video") || /\.(mov|mp4|webm)$/i.test(f.name);
  const m = video ? document.createElement("video") : new Image();
  const url = URL.createObjectURL(f);
  try {
    await new Promise<void>((ok, no) => {
      const timeout = setTimeout(no, 12000);
      m.onload = m.onloadeddata = () => {
        clearTimeout(timeout);
        ok();
      };
      m.onerror = () => {
        clearTimeout(timeout);
        no();
      };
      if (m instanceof HTMLVideoElement) {
        m.muted = true;
        m.playsInline = true;
      }
      m.src = url;
    });
    const w = m instanceof HTMLVideoElement ? m.videoWidth : m.naturalWidth,
      h = m instanceof HTMLVideoElement ? m.videoHeight : m.naturalHeight;
    if (!w || !h) throw Error("无法解码");
    const c = document.createElement("canvas"),
      g = c.getContext("2d")!;
    c.width = 240;
    c.height = Math.min(440, Math.round((h / w) * 240));
    g.drawImage(m, 0, 0, c.width, c.height);
    const thumb = c.toDataURL("image/jpeg", 0.72);
    c.width = c.height = 12;
    g.drawImage(m, 0, 0, 12, 12);
    const pixels = g.getImageData(0, 0, 12, 12).data;
    const tone = Array.from(
      { length: 144 },
      (_, i) => (pixels[4 * i] + 2 * pixels[4 * i + 1] + pixels[4 * i + 2]) / 4,
    );
    const avg = tone.reduce((a, b) => a + b) / 144;
    const quality =
      tone.reduce((a, b, i) => a + Math.abs(b - tone[i ? i - 1 : 0]), 0) / 144 -
      Math.abs(126 - avg) / 5;
    const hash = tone.map((v) => (v > avg ? "1" : "0")).join("");
    const meta = video
      ? null
      : await exifr.parse(f, ["DateTimeOriginal"]).catch(() => null);
    return {
      id: await store(f),
      name: f.name,
      video,
      w,
      h,
      thumb,
      date: meta?.DateTimeOriginal?.getTime?.() || f.lastModified,
      quality,
      hash,
      star: false,
    };
  } finally {
    URL.revokeObjectURL(url);
    m.removeAttribute("src");
    if (m instanceof HTMLVideoElement) m.load();
  }
}
export async function rhythm(f: File) {
  const ctx = new AudioContext();
  try {
    const buf = await ctx.decodeAudioData(await f.arrayBuffer()),
      x = buf.getChannelData(0),
      step = Math.floor(buf.sampleRate * 0.04);
    let prev = 0,
      last = -1;
    const beats: number[] = [];
    for (let i = 0; i < x.length; i += step) {
      let energy = 0;
      for (let j = i; j < Math.min(i + step, x.length); j += 8)
        energy += Math.abs(x[j]);
      if (
        energy > prev * 1.35 &&
        energy > 1 &&
        i / buf.sampleRate - last > 0.22
      ) {
        last = i / buf.sampleRate;
        beats.push(last);
      }
      prev = 0.5 * prev + 0.5 * energy;
    }
    return beats;
  } finally {
    await ctx.close();
  }
}
function ids(p: Project) {
  return [
    ...new Set(
      [p.music, ...p.trips.flatMap((t) => t.files.map((x) => x.id))].filter(
        Boolean,
      ),
    ),
  ];
}
export function download(b: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export async function backup(p: Project, full: boolean) {
  const json = strToU8(JSON.stringify(p));
  if (!full) return download(new Blob([json]), "旅行存档.json");
  let size = json.length;
  for (const id of ids(p)) size += (await read(id))?.size || 0;
  if (size > 1900000000) throw Error("超过 1.9 GB，请保存原文件和 JSON 存档");
  const chunks: BlobPart[] = [];
  const zip = new Zip((err, data, final) => {
    if (err) throw err;
    chunks.push(data);
    if (final)
      download(new Blob(chunks, { type: "application/zip" }), "旅行存档.zip");
  });
  const meta = new ZipPassThrough("project.json");
  zip.add(meta);
  meta.push(json, true);
  for (const id of ids(p)) {
    const f = await read(id);
    if (!f) throw Error("缺少素材");
    const entry = new ZipPassThrough(id);
    zip.add(entry);
    for (let i = 0; i < f.size; i += 1048576)
      entry.push(new Uint8Array(await f.slice(i, i + 1048576).arrayBuffer()));
    entry.push(new Uint8Array(), true);
  }
  zip.end();
}
// Only accept our uncompressed archive format, slicing files without inflating the archive.
export async function restore(f: File) {
  let p: Project;
  const files = new Map<string, Blob>();
  if (f.name.endsWith(".json")) p = JSON.parse(await f.text());
  else {
    const end = new DataView(await f.slice(-22).arrayBuffer());
    if (end.getUint32(0, true) !== 0x06054b50) throw Error("备份损坏");
    let pos = end.getUint32(16, true);
    for (let j = 0; j < end.getUint16(10, true); j++) {
      const d = new DataView(await f.slice(pos, pos + 46).arrayBuffer());
      if (d.getUint32(0, true) !== 0x02014b50 || d.getUint16(10, true) !== 0)
        throw Error("请使用原始备份");
      const n = d.getUint16(28, true),
        size = d.getUint32(20, true),
        start = d.getUint32(42, true) + 30 + n;
      const name = await f.slice(pos + 46, pos + 46 + n).text();
      pos += 46 + n + d.getUint16(30, true) + d.getUint16(32, true);
      if (!size || start + size > f.size) throw Error("备份不完整");
      files.set(name, f.slice(start, start + size));
    }
    p = JSON.parse(await files.get("project.json")!.text());
  }
  if (
    p.trips.length !== 11 ||
    !p.trips.every(
      (t) =>
        Array.isArray(t.files) &&
        t.files.every((a) => /^data:image\/jpeg;base64,/.test(a.thumb)),
    )
  )
    throw Error("无效项目");
  const writes: [string, File][] = [];
  for (const id of ids(p)) {
    const b = files.get(id);
    if (b) {
      const name =
        p.music === id
          ? p.musicName
          : p.trips.flatMap((t) => t.files).find((x) => x.id === id)!.name;
      const next = crypto.randomUUID();
      const ext = name.split(".").pop()!.toLowerCase();
      const types: Record<string, string> = {
        mov: "video/quicktime",
        mp4: "video/mp4",
        webm: "video/webm",
        mp3: "audio/mpeg",
        jpg: "image/jpeg",
        png: "image/png",
      };
      writes.push([
        "file:" + next,
        new File([b], name, { type: types[ext] || "" }),
      ]);
      if (p.music === id) p.music = next;
      for (const t of p.trips)
        for (const a of t.files) if (a.id === id) a.id = next;
    } else if (!(await read(id))) throw Error("素材不在本机，请导入完整备份");
  }
  if (writes.length) await setMany(writes);
  return p;
}
