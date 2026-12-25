import { readFile } from "node:fs/promises";
import path from "node:path";
import { AwsClient } from "aws4fetch";
import { assertClean, fileName } from "./pictures.mjs";
import { UserError } from "./store.mjs";

/** Uploads the approved photos of a project. Nothing else can reach the bucket. */
export async function publish(config, store, project) {
  if (!config.storage) throw new UserError("Uploading is not set up yet. See README.md, \"Uploading\".");
  const { endpoint, accessKeyId, secretAccessKey } = config.storage;
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  const waiting = (await store.approved(project)).filter((photo) => photo.status === "approved");

  for (const photo of waiting) {
    for (const width of photo.widths) {
      const file = fileName(photo.hash, width);
      const bytes = await readFile(path.join(store.pictureFolder(project), file));
      await assertClean(bytes);
      const response = await client.fetch(`${endpoint}/${config.bucket}/public/${project}/${file}`, {
        method: "PUT",
        body: bytes,
        headers: { "content-type": "image/webp" },
      });
      if (!response.ok) throw new Error(`The storage refused ${file}: ${response.status}`);
    }
    await store.markPublished(project, photo.hash);
  }
  return { published: waiting.length };
}
