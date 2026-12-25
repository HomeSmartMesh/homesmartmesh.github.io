import sharp from "sharp";
import { assertClean } from "./pictures.mjs";
import { UserError } from "./store.mjs";

// The longer side of a blurred area keeps only this many colours, so nothing can be read back from it.
const CELLS = 4;

/**
 * Returns a copy of a photo with the given areas made unreadable, upright and without private data.
 * Areas are [left, top, width, height] in pixels of the upright photo.
 */
export async function blurAreas(bytes, areas, format) {
  const { data, info } = await sharp(bytes).autoOrient().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const raw = { width: info.width, height: info.height, channels: info.channels };
  const patches = await Promise.all(areas.map(async ([left, top, width, height]) => {
    if (![left, top, width, height].every(Number.isInteger) || left < 0 || top < 0 || width < 1 || height < 1
      || left + width > info.width || top + height > info.height) {
      throw new UserError(`The area ${[left, top, width, height]} is not inside the photo of ${info.width}x${info.height}.`);
    }
    const cell = Math.max(width, height) / CELLS;
    const few = await sharp(data, { raw })
      .extract({ left, top, width, height })
      .resize(Math.max(1, Math.round(width / cell)), Math.max(1, Math.round(height / cell)), { fit: "fill", kernel: "linear" })
      .png().toBuffer();
    return { left, top, input: await sharp(few).resize(width, height, { fit: "fill", kernel: "cubic" }).png().toBuffer() };
  }));
  const options = { jpeg: { quality: 95, chromaSubsampling: "4:4:4" }, webp: { quality: 95 } }[format];
  const picture = sharp(data, { raw }).composite(patches);
  if (info.channels === 3) picture.removeAlpha(); // Compositing adds a transparency that the photo didn't have.
  const result = await picture.toFormat(format, options).toBuffer();
  await assertClean(result);
  return result;
}
