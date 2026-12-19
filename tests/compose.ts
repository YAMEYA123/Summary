import assert from "node:assert/strict";
import { fresh, compose, select } from "../src/route.ts";
for (const size of [100, 300, 500]) {
  const trips = fresh();
  for (let i = 0; i < size; i++)
    trips[i % 11].files.push({
      id: String(i),
      date: i,
      name: "photo",
      thumb: "",
      hash: String(i % 30),
      quality: i % 53,
      star: i % 19 === 0,
      w: 1,
      h: 1,
      video: i % 7 === 0,
    });
  for (const length of [90, 150, 0]) {
    const result = compose(trips, length, 0);
    if (length) assert.ok(Math.abs(length - result.total) < 0.001);
    const ids = result.result.flatMap((s) =>
      s.parts.flatMap((z) => z.files.map((f) => f.id)),
    );
    assert.equal(new Set(ids).size, ids.length);
    if (!length) assert.equal(ids.length, size);
    for (const t of trips)
      for (const a of t.files) if (a.star) assert.ok(ids.includes(a.id));
    assert.deepEqual(compose(trips, length, 0), result);
  }
}
