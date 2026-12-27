import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse, stringify } from "yaml";
import { pictureName } from "../page/picture-name.js";
import { hashOf, makeSizes } from "./pictures.mjs";

const PICTURES = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff", ".heic", ".heif"]);
const EDITABLE = ["name", "alt", "caption", "role", "focus", "note"];
// "changed" is public, with a turn that is not uploaded yet.
const IN_RECORDS = ["approved", "changed", "published"];
const PUBLIC = ["changed", "published"];
/** Folder beside a project's originals for the ones taken off the list. */
export const REMOVED = "removed";

/**
 * A photo is in exactly one file:
 * - work/<project>.yaml while it is a draft or left out (private)
 * - data/photos/<project>.yaml once approved (committed, read by the website)
 */
export class Store {
  #config;
  #queue = Promise.resolve();

  constructor(config) {
    this.#config = config;
  }

  async projects() {
    const entries = await readdir(this.#config.originals, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory() && /^[a-z0-9][a-z0-9-]*$/.test(entry.name))
      .map((entry) => entry.name)
      .sort();
  }

  /** Reads the project's folder, prepares new photos and returns all of them. */
  open(project) {
    return this.#oneAtATime(() => this.#open(project));
  }

  /** Changes one photo. `action` is save, approve, leave-out or back-to-draft. */
  change(project, hash, action, fields = {}) {
    return this.#oneAtATime(() => this.#change(project, hash, action, fields));
  }

  /** Turns a photo clockwise by 90, 180 or 270 degrees. The original stays as it is. */
  rotate(project, hash, degrees) {
    return this.#oneAtATime(() => this.#rotate(project, hash, degrees));
  }

  /**
   * Takes a photo off the project for good. Its original moves to the folder "removed", so it is not found again, and
   * moving it back brings it back. `takeDown` runs first for a photo that was approved. If it fails, nothing changes here.
   */
  remove(project, hash, takeDown) {
    return this.#oneAtATime(() => this.#remove(project, hash, takeDown));
  }

  /** Saves a new original, unless the folder already has exactly this photo. Never replaces a file. */
  addOriginal(project, name, bytes) {
    return this.#oneAtATime(async () => {
      await this.#assertProject(project);
      const hash = hashOf(bytes);
      const folder = path.join(this.#config.originals, project);
      const entries = await readdir(folder, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile() || !PICTURES.has(path.extname(entry.name).toLowerCase())) continue;
        const { size } = await stat(path.join(folder, entry.name));
        if (size === bytes.length && hashOf(await readFile(path.join(folder, entry.name))) === hash) return { hash, isNew: false };
      }
      // Read the same way on every system: Windows would take "b:" in a name for a drive.
      const { name: stem, ext } = path.posix.parse(name);
      const safe = stem.replace(/[^\p{L}\p{N} _-]+/gu, "-").replace(/^[ -]+|[ -]+$/g, "").slice(0, 100) || "photo";
      const taken = new Set(entries.map((entry) => entry.name.toLowerCase()));
      let file = safe + ext;
      for (let n = 2; taken.has(file.toLowerCase()); n++) file = `${safe}-${n}${ext}`;
      await writeFile(path.join(folder, file), bytes, { flag: "wx" });
      return { hash, isNew: true };
    });
  }

  /** Skips a photo that was turned during its upload; it stays waiting. Returns false if it was removed meanwhile. */
  markPublished(project, { hash, rotate }) {
    return this.#oneAtATime(async () => {
      const approved = await this.#read(project, this.#recordsFile(project));
      const photo = approved.find((candidate) => candidate.hash === hash);
      if (photo && photo.rotate === rotate) photo.status = "published";
      await this.#write(this.#recordsFile(project), approved);
      return Boolean(photo);
    });
  }

  approved(project) {
    return this.#read(project, this.#recordsFile(project));
  }

  pictureFolder(project) {
    return path.join(this.#config.work, project);
  }

  pictureFile(project, photo, width) {
    return path.join(this.pictureFolder(project), pictureName(photo, width));
  }

  async #open(project) {
    await this.#assertProject(project);
    const drafts = await this.#read(project, this.#draftsFile(project));
    const approved = await this.#read(project, this.#recordsFile(project));
    const known = new Map([...drafts, ...approved].map((photo) => [photo.hash, photo]));
    const problems = [];
    const present = new Set();

    const folder = path.join(this.#config.originals, project);
    const files = (await readdir(folder, { withFileTypes: true })).filter((entry) => entry.isFile());
    for (const { name: file } of files.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))) {
      if (file.startsWith(".") || file === "desktop.ini") continue;
      if (!PICTURES.has(path.extname(file).toLowerCase())) {
        problems.push({ file, reason: "This is not a picture, so it was left alone." });
        continue;
      }
      try {
        const bytes = await readFile(path.join(folder, file));
        const hash = hashOf(bytes);
        if (present.has(hash)) {
          problems.push({ file, reason: "This is an exact copy of another photo in the folder." });
          continue;
        }
        const facts = await makeSizes(bytes, { hash, rotate: known.get(hash)?.rotate }, this.pictureFolder(project), this.#config.widths);
        present.add(hash);
        if (known.has(hash)) continue;
        const photo = {
          name: uniqueName(nameFrom(file, hash), [...known.values()]),
          hash,
          status: "draft",
          alt: "",
          caption: "",
          role: null,
          focus: [0.5, 0.5],
          ...facts,
        };
        known.set(hash, photo);
        drafts.push(photo);
      } catch (error) {
        problems.push({ file, reason: `This picture could not be read: ${error.message.split("\n")[0]}` });
      }
    }
    await this.#write(this.#draftsFile(project), drafts);

    // In folder order, whatever their status. Photos whose original is gone come last.
    const order = [...present];
    const place = ({ hash }) => (present.has(hash) ? order.indexOf(hash) : order.length);
    const photos = [...drafts, ...approved]
      .map((photo) => ({ ...photo, missing: !present.has(photo.hash) }))
      .sort((a, b) => place(a) - place(b));
    return { project, photos, problems };
  }

  async #change(project, hash, action, fields) {
    await this.#assertProject(project);
    const drafts = await this.#read(project, this.#draftsFile(project));
    const approved = await this.#read(project, this.#recordsFile(project));
    const all = [...drafts, ...approved];
    const photo = all.find((candidate) => candidate.hash === hash);
    if (!photo) throw new UserError("This photo no longer exists. Reload the page.");

    const next = { ...photo };
    for (const key of EDITABLE) if (key in fields) next[key] = fields[key];
    if (PUBLIC.includes(photo.status) && next.name !== photo.name) {
      throw new UserError("The name of a public photo can't change, because pages use it.");
    }
    this.#check(next, all, action);

    const isApproved = approved.includes(photo);
    if (action === "approve") {
      if (!PUBLIC.includes(photo.status)) next.status = "approved";
      delete next.note; // Notes are for the author and stay private.
    } else if (action === "leave-out" || action === "back-to-draft") {
      if (PUBLIC.includes(photo.status)) throw new UserError("This photo is already public.");
      next.status = action === "leave-out" ? "left-out" : "draft";
    } else if (action !== "save") {
      throw new UserError(`Unknown action: ${action}`);
    }

    const toRecords = IN_RECORDS.includes(next.status);
    const replace = (list) => list.map((candidate) => (candidate === photo ? next : candidate));
    const without = (list) => list.filter((candidate) => candidate !== photo);
    const nextDrafts = toRecords ? without(drafts) : isApproved ? [...drafts, next] : replace(drafts);
    const nextApproved = toRecords ? (isApproved ? replace(approved) : [...approved, next]) : without(approved);

    // Add before removing, so an interruption can never lose a photo.
    if (toRecords) {
      await this.#write(this.#recordsFile(project), nextApproved);
      await this.#write(this.#draftsFile(project), nextDrafts);
    } else {
      await this.#write(this.#draftsFile(project), nextDrafts);
      if (isApproved) await this.#write(this.#recordsFile(project), nextApproved);
    }
    return next;
  }

  async #rotate(project, hash, degrees) {
    if (![90, 180, 270].includes(degrees)) throw new UserError("A photo turns by 90, 180 or 270 degrees.");
    await this.#assertProject(project);
    for (const file of [this.#draftsFile(project), this.#recordsFile(project)]) {
      const photos = await this.#read(project, file);
      const photo = photos.find((candidate) => candidate.hash === hash);
      if (!photo) continue;

      const rotate = ((photo.rotate ?? 0) + degrees) % 360;
      const bytes = await this.#original(project, hash);
      const { taken, ...facts } = await makeSizes(bytes, { hash, rotate }, this.pictureFolder(project), this.#config.widths);
      Object.assign(photo, facts, { rotate });
      if (!rotate) delete photo.rotate;
      if (photo.status === "published") photo.status = "changed";
      const round = (n) => Math.round(n * 100) / 100;
      for (let turn = 0; turn < degrees; turn += 90) photo.focus = [round(1 - photo.focus[1]), photo.focus[0]];
      await this.#write(file, photos);
      return photo;
    }
    throw new UserError("This photo no longer exists. Reload the page.");
  }

  async #remove(project, hash, takeDown) {
    await this.#assertProject(project);
    for (const file of [this.#draftsFile(project), this.#recordsFile(project)]) {
      const photos = await this.#read(project, file);
      const photo = photos.find((candidate) => candidate.hash === hash);
      if (!photo) continue;

      if (IN_RECORDS.includes(photo.status)) await takeDown({ ...photo, isPublic: PUBLIC.includes(photo.status) });
      // The record goes last: after an interruption the photo is still listed and can be removed again.
      const folder = path.join(this.#config.originals, project);
      const aside = path.join(folder, REMOVED);
      for (const entry of await readdir(folder, { withFileTypes: true })) {
        if (!entry.isFile() || !PICTURES.has(path.extname(entry.name).toLowerCase())) continue;
        if (hashOf(await readFile(path.join(folder, entry.name))) !== hash) continue; // Exact copies go too.
        await mkdir(aside, { recursive: true });
        const taken = new Set((await readdir(aside)).map((name) => name.toLowerCase()));
        const { name, ext } = path.parse(entry.name);
        let target = entry.name;
        for (let n = 2; taken.has(target.toLowerCase()); n++) target = `${name}-${n}${ext}`;
        await rename(path.join(folder, entry.name), path.join(aside, target));
      }
      await this.#write(file, photos.filter((candidate) => candidate !== photo));
      return { removed: photo.name };
    }
    throw new UserError("This photo no longer exists. Reload the page.");
  }

  async #original(project, hash) {
    const folder = path.join(this.#config.originals, project);
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      if (!entry.isFile() || !PICTURES.has(path.extname(entry.name).toLowerCase())) continue;
      const bytes = await readFile(path.join(folder, entry.name));
      if (hashOf(bytes) === hash) return bytes;
    }
    throw new UserError("The original is no longer in the folder, so the photo can't be turned.");
  }

  #check(photo, all, action) {
    if (photo.note === "") delete photo.note;
    for (const key of ["name", "alt", "caption", ...("note" in photo ? ["note"] : [])]) {
      if (typeof photo[key] !== "string") throw new UserError(`The ${key} must be text.`);
      photo[key] = photo[key].trim();
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(photo.name)) {
      throw new UserError("The name can only have small letters, numbers and single dashes.");
    }
    if (all.some((other) => other.hash !== photo.hash && other.name === photo.name)) {
      throw new UserError(`Another photo is already named "${photo.name}".`);
    }
    if (photo.role !== null && !this.#config.roles.includes(photo.role)) throw new UserError("Unknown role.");
    const inside = (n) => typeof n === "number" && n >= 0 && n <= 1;
    if (!Array.isArray(photo.focus) || photo.focus.length !== 2 || !photo.focus.every(inside)) {
      throw new UserError("The focus point must be inside the photo.");
    }
    const mustBeComplete = action === "approve" || IN_RECORDS.includes(photo.status);
    if (mustBeComplete && action !== "leave-out" && action !== "back-to-draft") {
      if (!photo.alt) throw new UserError("Describe the photo first, for people who can't see it.");
      if (!photo.role) throw new UserError("Choose what the photo shows first.");
    }
  }

  async #assertProject(project) {
    if (!(await this.projects()).includes(project)) throw new UserError("Unknown project.");
  }

  #draftsFile = (project) => path.join(this.#config.work, `${project}.yaml`);
  #recordsFile = (project) => path.join(this.#config.records, `${project}.yaml`);

  // Files hold the full id, such as "nfc-whale/owl-on-the-whale". Here only its last part, the name, is used.
  async #read(project, file) {
    if (!existsSync(file)) return [];
    const photos = parse(await readFile(file, "utf8")) ?? [];
    return photos.map(({ id, ...photo }) => {
      if (!id?.startsWith(`${project}/`)) throw new Error(`${file} has a photo without a valid id: ${id}`);
      return { name: id.slice(project.length + 1), ...photo };
    });
  }

  async #write(file, photos) {
    if (!photos.length && !existsSync(file)) return;
    await mkdir(path.dirname(file), { recursive: true });
    const project = path.parse(file).name;
    const lines = photos.map(({ name, ...photo }) => ({ id: `${project}/${name}`, ...photo }));
    await writeFile(`${file}.part`, stringify(lines, { lineWidth: 0 }));
    await rename(`${file}.part`, file);
  }

  // Changes run one after the other, also between the page and the command line, so none is overwritten.
  #oneAtATime(task) {
    const result = this.#queue.then(() => withLock(path.join(this.#config.work, ".lock"), task));
    this.#queue = result.catch(() => {});
    return result;
  }
}

/** Holds a folder as a lock while `task` runs. A lock whose holder stopped is taken over after 30 seconds. */
async function withLock(folder, task) {
  await mkdir(path.dirname(folder), { recursive: true });
  for (;;) {
    try {
      await mkdir(folder);
      break;
    } catch (error) {
      // Windows reports EPERM while another process is just removing the folder.
      if (error.code !== "EEXIST" && error.code !== "EPERM") throw error;
      const age = await stat(folder).then(({ mtimeMs }) => Date.now() - mtimeMs, () => 0);
      if (age > 30_000) await rm(folder, { recursive: true, force: true });
      else await new Promise((resume) => setTimeout(resume, 50));
    }
  }
  const stillHere = setInterval(() => utimes(folder, new Date(), new Date()).catch(() => {}), 5_000);
  try {
    return await task();
  } finally {
    clearInterval(stillHere);
    await rm(folder, { recursive: true, force: true });
  }
}

/** A problem that the person can solve; its text is shown on the page. */
export class UserError extends Error {}

/** "26-owl-on-the-whale.jpg" becomes "owl-on-the-whale". Camera names say nothing, and hold the exact time. */
export function nameFrom(file, hash) {
  const words = path
    .parse(file)
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^[0-9-]+|-+$/g, "");
  const fromCamera = /^(pxl|img|dsc|dscn|mvimg|image|photo|screenshot)?-?[0-9-]*[a-z]*$/.test(words) && /\d{3}/.test(file);
  return words && !fromCamera ? words : `photo-${hash.slice(0, 6)}`;
}

function uniqueName(name, photos) {
  const taken = new Set(photos.map((photo) => photo.name));
  let candidate = name;
  for (let n = 2; taken.has(candidate); n++) candidate = `${name}-${n}`;
  return candidate;
}
