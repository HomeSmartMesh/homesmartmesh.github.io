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
import { GooglePhotos } from "../lib/google.mjs";
import { publish, removePhoto } from "../lib/publish.mjs";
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

test("a removed photo leaves the list and the storage, but not while a page shows it", async () => {
  const folder = path.join(config.originals, "wrong");
  await mkdir(folder, { recursive: true });
  const make = (name, background) => sharp({ create: { width: 500, height: 300, channels: 3, background } }).png().toFile(path.join(folder, name));
  await make("01-mistake.png", "#111111");
  await copyFile(path.join(folder, "01-mistake.png"), path.join(folder, "02-same-mistake.png"));
  await make("03-shown.png", "#222222");
  await make("04-spare.png", "#333333");
  const names = async () => (await store.open("wrong")).photos.map(({ name }) => name);
  const hashes = Object.fromEntries((await store.open("wrong")).photos.map(({ name, hash }) => [name, hash]));

  // A website repository with one page that shows "shown", pushed by somebody else.
  const git = (cwd, ...args) => promisify(execFile)("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd });
  const [origin, repository] = [path.join(root, "origin"), path.join(root, "checkout")];
  await mkdir(path.join(origin, "data", "projects"), { recursive: true });
  await git(origin, "init", "-q", "-b", "main");
  const page = async (yaml) => {
    await writeFile(path.join(origin, "data", "projects", "wrong.yaml"), yaml);
    await git(origin, "add", ".");
    await git(origin, "commit", "-q", "-m", "x");
  };
  await page("title: spare parts\n");
  await git(root, "clone", "-q", origin, repository);
  await page("title: spare parts\nsections:\n  - photos: [shown]\n");

  // Stands in for the storage and for the live website.
  const files = new Set();
  let live = "", refuseDelete = false, during = null;
  const server = createServer(async (request, response) => {
    const { pathname, searchParams } = new URL(request.url, "http://x");
    request.resume();
    if (pathname.startsWith("/site/")) return response.end(live);
    const key = pathname.slice("/b/".length);
    if (request.method === "PUT") files.add(key);
    if (request.method === "PUT") await during?.();
    if (request.method === "DELETE" && refuseDelete) return response.writeHead(500).end();
    if (request.method === "DELETE") files.delete(key);
    response.end(searchParams.has("prefix") ? [...files].filter((file) => file.startsWith(searchParams.get("prefix"))).map((file) => `<Key>${file}</Key>`).join("") : "");
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  const base = `http://127.0.0.1:${server.address().port}`;
  const online = { ...config, repository, site: `${base}/site`, storage: { endpoint: base, accessKeyId: "k", secretAccessKey: "s" } };
  const remove = (name) => removePhoto(online, store, "wrong", hashes[name]);
  try {
    // A draft goes with its exact copy, and stays away. A photo of the same name in the folder is not replaced.
    await mkdir(path.join(folder, "removed"));
    await writeFile(path.join(folder, "removed", "01-mistake.png"), "older");
    await removePhoto(config, store, "wrong", hashes.mistake);
    assert.deepEqual(await names(), ["shown", "spare"]);
    assert.deepEqual((await readdir(path.join(folder, "removed"))).sort(), ["01-mistake-2.png", "01-mistake.png", "02-same-mistake.png"]);
    assert.equal(await readFile(path.join(folder, "removed", "01-mistake.png"), "utf8"), "older");
    await assert.rejects(remove("mistake"), /no longer exists/);

    // The same photo can be picked again.
    const bytes = await readFile(path.join(folder, "removed", "01-mistake-2.png"));
    assert.equal((await store.addOriginal("wrong", "again.png", bytes)).isNew, true);
    assert.deepEqual(await names(), ["shown", "spare", "again"]);
    await remove("mistake");

    for (const name of ["shown", "spare"]) await store.change("wrong", hashes[name], "approve", complete);
    await publish(online, store, "wrong");
    assert.equal(files.size, 4);
    files.add(`public/wrong/${hashes.spare}-r90-300.webp`); // From before a turn.
    await assert.rejects(remove("shown"), /still shows this photo, see data\/projects\/wrong.yaml/);
    live = `<img src="${hashes.spare}-480.webp">`;
    await assert.rejects(remove("spare"), /the live page of wrong/);
    await assert.rejects(removePhoto({ ...online, repository: root }, store, "wrong", hashes.spare), /could not be checked/);
    live = "";
    refuseDelete = true;
    await assert.rejects(remove("spare"), /could not delete/);
    assert.deepEqual([files.size, await names()], [5, ["shown", "spare"]], "a refusal changes nothing");
    refuseDelete = false;
    await remove("spare");
    assert.deepEqual([...files].map((file) => file.split("/")[2].slice(0, 16)), [hashes.shown, hashes.shown]);
    assert.deepEqual(await names(), ["shown"]);
    assert.ok(!(await text("records", "wrong.yaml")).includes("spare"));

    // Removed while its upload runs: nothing of it stays public.
    await make("05-late.png", "#444444");
    const late = (await store.open("wrong")).photos.find(({ name }) => name === "late");
    await store.change("wrong", late.hash, "approve", complete);
    during = async () => { during = null; await removePhoto(online, store, "wrong", late.hash); };
    assert.deepEqual(await publish(online, store, "wrong"), { published: 0 });
    assert.equal(files.size, 2);
  } finally {
    server.close();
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

/** Stands in for Google: sign-in tokens, picker sessions and photo downloads. */
async function fakeGoogle({ disabled = false } = {}) {
  const seen = { tokens: [], deleted: [], downloads: [], polls: 0, refresh: "ok" };
  const picture = (color) => sharp({ create: { width: 700, height: 500, channels: 3, background: color } }).jpeg().toBuffer();
  const files = { a: await picture("#aa0000"), b: await picture("#00aa00") };
  const server = createServer(async (request, response) => {
    const { pathname, searchParams } = new URL(request.url, "http://x");
    let body = "";
    for await (const chunk of request) body += chunk;
    const send = (value, status = 200) => response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(value));
    if (pathname === "/token") {
      const fields = Object.fromEntries(new URLSearchParams(body));
      seen.tokens.push(fields);
      if (fields.grant_type === "refresh_token" && seen.refresh !== "ok") return send({ error: "invalid_grant" }, 400);
      return send({ access_token: "access", expires_in: 3600, ...(fields.code && { refresh_token: "lasting" }) });
    }
    if (request.headers.authorization !== "Bearer access") return send({ error: { message: "no access" } }, 401);
    if (disabled) return send({ error: { message: "Google Photos Picker API has not been used in project 1 before or it is disabled." } }, 403);
    const session = { id: "s1", pickerUri: "https://photos.example/pick", pollingConfig: { pollInterval: "0.02s", timeoutIn: "5s" } };
    if (pathname === "/v1/sessions") return send(session);
    if (request.method === "DELETE") return seen.deleted.push(pathname), send({});
    if (pathname === "/v1/sessions/s1") return send(seen.polls++ < 1 ? session : { id: "s1", mediaItemsSet: true });
    if (pathname === "/v1/mediaItems") {
      const item = (type, name, mimeType, filename) =>
        ({ type, mediaFile: { baseUrl: `http://127.0.0.1:${server.address().port}/file/${name}`, mimeType, filename } });
      return send(searchParams.get("pageToken")
        ? { mediaItems: [item("PHOTO", "b", "image/heic", "../b:2.HEIC"), item("VIDEO", "v", "video/mp4", "v.mp4")] }
        : { mediaItems: [item("PHOTO", "a", "image/jpeg", "PXL_1.jpg"), item("PHOTO", "a", "image/jpeg", "again.jpg")], nextPageToken: "2" });
    }
    const [, name, size] = pathname.match(/^\/file\/(\w)=(.+)$/);
    seen.downloads.push(size);
    response.writeHead(200, { "content-type": "image/jpeg" }).end(files[name]);
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { seen, server, google: { clientId: "id", clientSecret: "hush", signIn: "https://sign-in.example/", token: `${base}/token`, picker: `${base}/v1` } };
}
const ended = async (photos) => {
  while (["signing-in", "picking", "saving"].includes(photos.status().state)) await new Promise((resume) => setTimeout(resume, 10));
  return photos.status();
};

test("photos picked at Google land in the project folder once", async () => {
  const { seen, server, google } = await fakeGoogle();
  const work = path.join(root, "google-work");
  await mkdir(path.join(config.originals, "picked"));
  const settings = { ...config, work, google };
  const page = createPhotoServer(settings);
  await new Promise((ready) => page.listen(0, "127.0.0.1", ready));
  const base = `http://127.0.0.1:${page.address().port}`;
  const post = (address) => fetch(base + address, { method: "POST", headers: { origin: base }, body: "{}" }).then((response) => response.json());
  const status = async () => (await fetch(`${base}/api/pick`)).json();
  try {
    const signIn = new URL((await post("/api/projects/picked/pick")).url);
    assert.equal(signIn.searchParams.get("redirect_uri"), `${base}/google/callback`);
    assert.ok(!signIn.href.includes("hush"));
    const back = (state) => fetch(`${base}/google/callback?${new URLSearchParams({ code: "c", state })}`, { redirect: "manual" });
    assert.equal((await back("wrong")).status, 400);
    assert.equal(seen.tokens.length, 0);
    const answer = await back(signIn.searchParams.get("state"));
    assert.deepEqual([answer.status, answer.headers.get("location")], [302, "https://photos.example/pick/autoclose"]);
    assert.equal(seen.tokens[0].client_secret, "hush");
    assert.ok(seen.tokens[0].code_verifier.length >= 43);

    let pick;
    while ((pick = await status()).state !== "done") await new Promise((resume) => setTimeout(resume, 10));
    assert.deepEqual([pick.saved.length, pick.known, pick.skipped.map(({ file }) => file)], [2, 1, ["v.mp4"]]);
    assert.ok(!JSON.stringify(pick).match(/access|lasting|hush/));
    assert.deepEqual(seen.downloads, ["d", "d", "w16383-h16383"]);
    assert.deepEqual((await readdir(path.join(config.originals, "picked"))).sort(), ["PXL_1.jpg", "b-2.jpg"]);
    assert.deepEqual(seen.deleted, ["/v1/sessions/s1"]);
    assert.equal((await (await fetch(`${base}/api/projects/picked`)).json()).photos.length, 2);

    // After a restart the sign-in is still there, and the same photos are not added again.
    const later = new GooglePhotos(settings, new Store(settings));
    assert.equal((await later.start("picked", base)).url, "https://photos.example/pick/autoclose");
    const second = await ended(later);
    assert.deepEqual([second.state, second.saved.length, second.known], ["done", 0, 3]);

    // A sign-in that Google withdrew leads to signing in again.
    seen.refresh = "withdrawn";
    const last = new GooglePhotos(settings, new Store(settings));
    assert.equal((await last.start("picked", base)).state, "signing-in");
    await last.cancel();
    assert.equal(last.status().state, "cancelled");
    await assert.rejects(last.finishSignIn(new URLSearchParams({ state: "x", code: "c" })), /no longer open/);
  } finally {
    page.close();
    server.close();
  }
});

test("a pick at Google that can't work says why", async () => {
  const { server, google } = await fakeGoogle({ disabled: true });
  const settings = { ...config, work: path.join(root, "google-work-2"), google };
  try {
    await assert.rejects(new GooglePhotos(config, store).start("whale", "x"), /not set up/);
    const photos = new GooglePhotos(settings, store);
    const state = async () => new URL((await photos.start("whale", "x")).url).searchParams.get("state");
    await assert.rejects(photos.finishSignIn(new URLSearchParams({ state: await state(), error: "access_denied" })), /nothing was added/);
    assert.equal(photos.status().state, "failed");
    await assert.rejects(photos.finishSignIn(new URLSearchParams({ state: await state(), code: "c" })), /not switched on/);
    await assert.rejects(photos.start("..", "x"), /Unknown project/);
  } finally {
    server.close();
  }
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
