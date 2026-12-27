import { readFile } from "node:fs/promises";
import { AwsClient } from "aws4fetch";
import { pictureName } from "../page/picture-name.js";
import { assertClean } from "./pictures.mjs";
import { UserError } from "./store.mjs";
import { pagesWith } from "./website.mjs";

function bucketOf(config) {
  if (!config.storage) throw new UserError("Uploading is not set up yet. See README.md, \"Uploading\".");
  const { endpoint, accessKeyId, secretAccessKey } = config.storage;
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  return (address, options) => client.fetch(`${endpoint}/${config.bucket}${address}`, options);
}

/** Uploads the approved photos of a project. Nothing else can reach the bucket. */
export async function publish(config, store, project) {
  const bucket = bucketOf(config);
  const waitingNow = async () => (await store.approved(project)).filter((photo) => photo.status !== "published");
  let published = 0;

  for (const { hash } of await waitingNow()) {
    const photo = (await waitingNow()).find((candidate) => candidate.hash === hash);
    if (!photo) continue; // Removed or taken back since the upload started.
    for (const width of photo.widths) {
      const file = pictureName(photo, width);
      const bytes = await readFile(store.pictureFile(project, photo, width));
      await assertClean(bytes);
      const response = await bucket(`/public/${project}/${file}`, {
        method: "PUT",
        body: bytes,
        headers: { "content-type": "image/webp" },
      });
      if (!response.ok) throw new Error(`The storage refused ${file}: ${response.status}`);
    }
    if (await store.markPublished(project, photo)) published++;
    else await takeDown(bucket, project, hash);
  }
  return { published };
}

/** Takes a photo off the project, and its public copies off the storage. Refused while a page shows it. */
export function removePhoto(config, store, project, hash) {
  return store.remove(project, hash, async (photo) => {
    if (photo.isPublic) {
      const pages = await pagesWith(config, project, photo);
      if (pages.length) {
        throw new UserError(`The website still shows this photo, see ${pages.join(", ")}. Take it off there first, then remove it here.`);
      }
    }
    // An upload that stopped halfway can leave copies of a photo that is not public yet.
    if (photo.isPublic || config.storage) await takeDown(bucketOf(config), project, hash);
  });
}

/** Deletes every size and turn of one photo. */
async function takeDown(bucket, project, hash) {
  const prefix = `public/${project}/${hash}-`;
  const list = async () => {
    const response = await bucket(`?${new URLSearchParams({ "list-type": "2", prefix })}`);
    if (!response.ok) throw new Error(`The storage could not be read: ${response.status}`);
    return [...(await response.text()).matchAll(/<Key>([^<]+)<\/Key>/g)].map(([, key]) => key);
  };
  for (const key of await list()) {
    if (!key.startsWith(prefix)) throw new Error("The storage listed other files than asked for.");
    const response = await bucket(`/${key}`, { method: "DELETE" });
    if (!response.ok) throw new Error(`The storage could not delete ${key}: ${response.status}`);
  }
}
