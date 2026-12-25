import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { parse } from "yaml";
import { publish } from "../lib/publish.mjs";
import { nameFrom, Store } from "../lib/store.mjs";
import { assertClean, widthsFor } from "../lib/pictures.mjs";
import { focusPosition } from "../page/focus.js";
import { createPhotoServer } from "../server.mjs";

let root, config, store;
const text = async (...parts) => readFile(path.join(root, ...parts), "utf8");
const complete = { alt: "A blue square", role: "result" };

before(async () => {
  root = await mkdtemp(path.join(tmpdir(), "photos-"));
  config = {
    originals: path.join(root, "originals"), records: path.join(root, "records"), work: path.join(root, "work"),
    widths: [480, 1280, 2560], roles: ["hero", "result", "detail"], bucket: "b", storage: null,
  };
  const folder = path.join(config.originals, "whale");
  await mkdir(folder, { recursive: true });
  // Stored sideways with a location, as phones do.
  await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#2060c0" } })
    .withExif({
      IFD0: { Make: "SecretPhone", Orientation: "6" },
      IFD2: { DateTimeOriginal: "2026:12:01 10:11:12" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "48/1 51/1 0/1" },
    })
    .withMetadata({ orientation: 6 })
    .jpeg().toFile(path.join(folder, "PXL_20261201_101112.jpg"));
  await sharp({ create: { width: 900, height: 600, channels: 3, background: "#c04020" } }).png().toFile(path.join(folder, "02-red-part.png"));
  await copyFile(path.join(folder, "02-red-part.png"), path.join(folder, "03-copy.png"));
  await writeFile(path.join(folder, "clip.mp4"), "x");
  await writeFile(path.join(folder, "broken.jpg"), "not a picture");
  store = new Store(config);
});
after(() => rm(root, { recursive: true, force: true }));

test("import turns the photo upright, makes sizes and removes private data", async () => {
  const original = await sharp(path.join(config.originals, "whale", "PXL_20261201_101112.jpg")).metadata();
  assert.ok(original.exif?.includes("SecretPhone"), "the test photo must start with private data");

  const { photos, problems } = await store.open("whale");
  assert.equal(photos.length, 2);
  const phone = photos.find((photo) => photo.width === 2000);
  assert.deepEqual([phone.width, phone.height, phone.widths, phone.taken], [2000, 3000, [480, 1280, 2000], "2026-12"]);
  assert.match(phone.name, /^photo-/, "a camera name holds the exact time and is not used");
  assert.deepEqual(problems.map(({ file }) => file), ["03-copy.png", "broken.jpg", "clip.mp4"]);

  for (const file of await readdir(path.join(config.work, "whale"))) {
    const bytes = await readFile(path.join(config.work, "whale", file));
    await assertClean(bytes);
    assert.ok(!bytes.includes("SecretPhone"));
  }
  assert.ok(!(await text("work", "whale.yaml")).includes("101112"));
});

test("a second import keeps what was written", async () => {
  const [photo] = (await store.open("whale")).photos;
  await store.change("whale", photo.hash, "save", { caption: "Kept" });
  assert.equal((await store.open("whale")).photos.find((p) => p.hash === photo.hash).caption, "Kept");
});

test("drafts stay out of the public records until they are complete and approved", async () => {
  const { photos } = await store.open("whale");
  const photo = photos.find(({ name }) => name === "red-part");
  await assert.rejects(store.change("whale", photo.hash, "approve", {}), /Describe the photo/);
  await assert.rejects(text("records", "whale.yaml"), { code: "ENOENT" });

  await store.change("whale", photo.hash, "approve", complete);
  const [record] = parse(await text("records", "whale.yaml"));
  assert.deepEqual([record.id, record.status, record.alt], ["whale/red-part", "approved", "A blue square"]);
  assert.ok(!(await text("work", "whale.yaml")).includes("red-part"));

  await store.change("whale", photo.hash, "back-to-draft");
  assert.deepEqual(parse(await text("records", "whale.yaml")), []);
  assert.equal((await store.open("whale")).photos.length, 2);
});

test("wrong values are refused", async () => {
  const [a, b] = (await store.open("whale")).photos;
  await assert.rejects(store.change("whale", a.hash, "save", { name: "../x" }), /small letters/);
  await assert.rejects(store.change("whale", a.hash, "save", { name: b.name }), /already named/);
  await assert.rejects(store.change("whale", a.hash, "save", { focus: [2, 0] }), /inside the photo/);
  await assert.rejects(store.open(".."), /Unknown project/);
});

test("only approved photos are uploaded, and only once", async () => {
  const uploads = [];
  const bucket = createServer((request, response) => {
    uploads.push([request.method, request.url, request.headers.authorization?.slice(0, 16)]);
    request.resume().on("end", () => response.end());
  });
  await new Promise((ready) => bucket.listen(0, "127.0.0.1", ready));
  const online = { ...config, storage: { endpoint: `http://127.0.0.1:${bucket.address().port}`, accessKeyId: "k", secretAccessKey: "s" } };
  try {
    await assert.rejects(publish(config, store, "whale"), /not set up/);
    assert.deepEqual(await publish(online, store, "whale"), { published: 0 });
    const photo = (await store.open("whale")).photos.find(({ name }) => name === "red-part");
    await store.change("whale", photo.hash, "approve", complete);
    assert.deepEqual(await publish(online, store, "whale"), { published: 1 });
    assert.deepEqual(await publish(online, store, "whale"), { published: 0 });
    assert.deepEqual(uploads, [480, 900].map((w) => ["PUT", `/b/public/whale/${photo.hash}-${w}.webp`, "AWS4-HMAC-SHA256"]));
    await assert.rejects(store.change("whale", photo.hash, "back-to-draft"), /already public/);
    await assert.rejects(store.change("whale", photo.hash, "save", { name: "other" }), /can't change/);
  } finally {
    bucket.close();
  }
});

test("the server answers only its own page", async () => {
  const server = createPhotoServer(config);
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (origin) => fetch(`${base}/api/projects/whale/publish`, { method: "POST", headers: { origin } });
  try {
    assert.equal((await fetch(base)).status, 200);
    const run = async () => (await (await fetch(`${base}/api/run`)).json()).run;
    assert.ok(await run());
    assert.equal(await run(), await run(), "it changes only with a restart");
    assert.equal((await fetch(`${base}/pictures/whale/..%2f..%2frecords`)).status, 404);
    assert.equal((await post("https://evil.example")).status, 403);
    assert.equal((await post(base)).status, 400);
  } finally {
    server.close();
  }
});

test("a turn makes new pictures, moves the focus point and leaves the original alone", async () => {
  const folder = path.join(config.originals, "turn");
  await mkdir(folder, { recursive: true });
  const file = path.join(folder, "corner.png");
  // Red on the left, blue on the right. Turned clockwise, red is on top.
  const half = (background) => ({ create: { width: 300, height: 400, channels: 3, background } });
  await sharp({ create: { width: 600, height: 400, channels: 3, background: "#0000ff" } })
    .composite([{ input: half("#ff0000"), left: 0, top: 0 }]).png().toFile(file);
  const original = await readFile(file);

  const [photo] = (await store.open("turn")).photos;
  await store.change("turn", photo.hash, "save", { focus: [0.1, 0.3], caption: "Kept" });
  const turned = await store.rotate("turn", photo.hash, 90);
  assert.deepEqual([turned.width, turned.height, turned.rotate, turned.focus, turned.caption], [400, 600, 90, [0.7, 0.1], "Kept"]);
  assert.deepEqual(turned.widths, [400]);
  const { data, info } = await sharp(await readFile(store.pictureFile("turn", turned, 400))).raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => data[(y * info.width + x) * info.channels] > 128 ? "red" : "blue";
  assert.deepEqual([info.height, at(200, 50), at(200, 550)], [600, "red", "blue"]);
  assert.deepEqual(await readFile(file), original);

  await rm(path.join(config.work, "turn"), { recursive: true });
  const [again] = (await store.open("turn")).photos;
  assert.equal(again.rotate, 90);
  await readFile(store.pictureFile("turn", again, 400)); // Made again, turned.

  await store.change("turn", photo.hash, "approve", complete);
  await store.markPublished("turn", { hash: photo.hash, rotate: 90 });
  const back = await store.rotate("turn", photo.hash, 270);
  assert.deepEqual([back.status, back.rotate, back.width, back.focus], ["changed", undefined, 600, [0.1, 0.3]]);
  await store.markPublished("turn", { hash: photo.hash, rotate: 90 });
  assert.equal((await store.approved("turn"))[0].status, "changed", "an upload of the old turn doesn't count");
  await assert.rejects(store.rotate("turn", photo.hash, 45), /90, 180 or 270/);
});

test("two processes don't overwrite each other's changes", async () => {
  const other = new Store(config);
  const photos = (await store.open("whale")).photos.filter(({ status }) => status === "draft");
  const [photo] = photos;
  await Promise.all([
    store.change("whale", photo.hash, "save", { caption: "One" }),
    other.change("whale", photo.hash, "save", { alt: "Two" }),
    store.change("whale", photo.hash, "save", { focus: [0.2, 0.2] }),
  ]);
  const saved = (await other.open("whale")).photos.find(({ hash }) => hash === photo.hash);
  assert.deepEqual([saved.caption, saved.alt, saved.focus], ["One", "Two", [0.2, 0.2]]);
});

test("the command line changes drafts only and can't approve", async () => {
  const cli = fileURLToPath(new URL("../cli.mjs", import.meta.url));
  const file = path.join(root, "settings.json");
  await writeFile(file, JSON.stringify(config));
  const run = (...args) =>
    promisify(execFile)(process.execPath, [cli, ...args], { env: { ...process.env, PHOTOS_CONFIG: file } }).then(
      ({ stdout }) => stdout, ({ stderr }) => stderr);

  const { photos } = JSON.parse(await run("list", "whale", "--json"));
  const id = `whale/${photos.find(({ status }) => status === "draft").name}`;
  assert.match(await run("set", id, "--caption", "From the CLI", "--focus", "0.3,0.7", "--name", "sideways"), /whale\/sideways/);
  const shown = JSON.parse(await run("show", "whale/sideways"));
  assert.deepEqual([shown.caption, shown.focus], ["From the CLI", [0.3, 0.7]]);
  await readFile(shown.pictures[0]);
  assert.match(await run("set", "whale/sideways", "--focus", "0.3"), /inside the photo/);
  assert.match(await run("rotate", "whale/sideways", "90"), /3000x2000/);
  assert.match(await run("approve", "whale/sideways"), /Only the author/);
  assert.match(await run("set", "whale/red-part", "--caption", "x"), /"published"/);
});

test("small rules", () => {
  assert.deepEqual(widthsFor(4000, [480, 1280, 2560]), [480, 1280, 2560]);
  assert.deepEqual(widthsFor(1280, [480, 1280, 2560]), [480, 1280]);
  assert.deepEqual(widthsFor(300, [480, 1280, 2560]), [300]);
  assert.equal(nameFrom("26-owl-on-the-whale.jpg", "abcdef12"), "owl-on-the-whale");
  assert.equal(nameFrom("IMG_1234.HEIC", "abcdef12"), "photo-abcdef");
  assert.equal(nameFrom("20261201_101112.jpg", "abcdef12"), "photo-abcdef");
  assert.equal(focusPosition([0.5, 0.5], 1.5, 1), "50.0% 50.0%");
  assert.equal(focusPosition([0, 0.9], 1.5, 1), "0.0% 50.0%");
  assert.equal(focusPosition([0.5, 0.9], 0.5, 1), "50.0% 100.0%");
});
