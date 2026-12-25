import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse, stringify } from "yaml";
import { hashOf, makeSizes } from "./pictures.mjs";

const PICTURES = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff", ".heic", ".heif"]);
const EDITABLE = ["name", "alt", "caption", "role", "focus"];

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

  markPublished(project, hash) {
    return this.#oneAtATime(async () => {
      const approved = await this.#read(project, this.#recordsFile(project));
      approved.find((photo) => photo.hash === hash).status = "published";
      await this.#write(this.#recordsFile(project), approved);
    });
  }

  approved(project) {
    return this.#read(project, this.#recordsFile(project));
  }

  pictureFolder(project) {
    return path.join(this.#config.work, project);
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
        const facts = await makeSizes(bytes, hash, this.pictureFolder(project), this.#config.widths);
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
    if (photo.status === "published" && next.name !== photo.name) {
      throw new UserError("The name of a public photo can't change, because pages use it.");
    }
    this.#check(next, all, action);

    const isApproved = approved.includes(photo);
    if (action === "approve") {
      if (photo.status !== "published") next.status = "approved";
      delete next.note; // Notes are for the author and stay private.
    } else if (action === "leave-out" || action === "back-to-draft") {
      if (photo.status === "published") throw new UserError("This photo is already public.");
      next.status = action === "leave-out" ? "left-out" : "draft";
    } else if (action !== "save") {
      throw new UserError(`Unknown action: ${action}`);
    }

    const toRecords = next.status === "approved" || next.status === "published";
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

  #check(photo, all, action) {
    for (const key of ["name", "alt", "caption"]) {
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
    const mustBeComplete = action === "approve" || ["approved", "published"].includes(photo.status);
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

  // Changes run one after the other, so two clicks can't overwrite each other's file.
  #oneAtATime(task) {
    const result = this.#queue.then(task);
    this.#queue = result.catch(() => {});
    return result;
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
