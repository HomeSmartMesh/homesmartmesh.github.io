import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const toolFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const defaults = {
  // One folder per project, holding the untouched originals. Set it in photos.local.json.
  originals: null,
  // Approved photos: the records the website reads. Committed.
  records: "../../data/photos",
  // Drafts and resized pictures. Private, never committed.
  work: "work",
  widths: [480, 1280, 2560],
  roles: ["hero", "result", "detail", "process", "parts", "diagram", "screenshot"],
  bucket: "projects-media",
  publicUrl: "https://cdn.projects-media.workers.dev",
  // The website and its repository, to see whether a page still shows a photo.
  site: "https://homesmartmesh.github.io/smart-home-projects",
  repository: "../..",
  port: 4010,
};

export function loadConfig() {
  // The tests use their own settings file.
  const localFile = process.env.PHOTOS_CONFIG ?? path.join(toolFolder, "photos.local.json");
  const local = existsSync(localFile) ? JSON.parse(readFileSync(localFile, "utf8")) : {};
  const envFile = path.join(toolFolder, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const config = { ...defaults, ...local };
  if (!config.originals) {
    throw new Error("Copy photos.example.json to photos.local.json and set the folder with your originals.");
  }
  for (const key of ["originals", "records", "work", "repository"]) {
    config[key] = path.resolve(toolFolder, config[key]);
  }
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
  config.storage =
    R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY
      ? {
          endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          accessKeyId: R2_ACCESS_KEY_ID,
          secretAccessKey: R2_SECRET_ACCESS_KEY,
        }
      : null;
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;
  config.google = GOOGLE_CLIENT_ID ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET } : null;
  return config;
}
