import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { blurAreas } from "../lib/blur.mjs";

/** Black and white stripes, like the letters of a number plate. */
const stripes = async (width, height) => {
  const data = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) data.fill((i % width) % 4 < 2 ? 0 : 255, i * 3, i * 3 + 3);
  return sharp(data, { raw: { width, height, channels: 3 } });
};
const spread = async (picture, area) => {
  const [left, top, width, height] = area;
  const { channels } = await sharp(await sharp(picture).extract({ left, top, width, height }).png().toBuffer()).stats();
  return channels[0].stdev;
};

test("blur makes only the area unreadable", async () => {
  const photo = await (await stripes(200, 100)).png().toBuffer();
  const result = await blurAreas(photo, [[40, 20, 80, 40]], "png");
  assert.ok(await spread(photo, [40, 20, 80, 40]) > 100);
  assert.ok(await spread(result, [40, 20, 80, 40]) < 10, "the stripes are gone");
  const outside = { left: 0, top: 60, width: 200, height: 40 };
  assert.deepEqual(await sharp(result).extract(outside).raw().toBuffer(), await sharp(photo).extract(outside).raw().toBuffer());
});

test("blur works on the upright photo and removes private data", async () => {
  const photo = await (await stripes(200, 100)).withExif({ IFD0: { Make: "SecretPhone" } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const result = await blurAreas(photo, [[10, 120, 60, 60]], "jpeg");
  const meta = await sharp(result).metadata();
  assert.deepEqual([meta.width, meta.height, meta.exif, meta.orientation], [100, 200, undefined, undefined]);
  assert.ok(await spread(result, [12, 122, 56, 56]) < 15);
});

test("blur refuses an area outside the photo", async () => {
  const photo = await (await stripes(200, 100)).png().toBuffer();
  for (const area of [[150, 0, 60, 10], [-1, 0, 10, 10], [0, 0, 0, 10], [0, 0, NaN, 10]]) {
    await assert.rejects(blurAreas(photo, [area], "png"), /not inside the photo/);
  }
});
