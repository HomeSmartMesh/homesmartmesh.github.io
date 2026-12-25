import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename } from "node:fs/promises";
import path from "node:path";
import exifReader from "exif-reader";
import sharp from "sharp";
import { pictureName } from "../page/picture-name.js";

// Change this when the encoding below changes, so that pictures get new names and no cache goes stale.
const ENCODING = "webp-80-v1";

/** Identifies a photo by its content, so renaming or moving the original changes nothing. */
export function hashOf(bytes) {
  return createHash("sha256").update(ENCODING).update(bytes).digest("hex").slice(0, 16);
}

/** Never enlarges: a photo narrower than the largest size also gets its own width. */
export function widthsFor(originalWidth, wanted) {
  const largest = Math.min(originalWidth, Math.max(...wanted));
  return [...wanted.filter((width) => width < largest), largest];
}

/**
 * Makes all sizes of one original and returns the facts that can be measured.
 * `rotate` is the author's own turn, clockwise, on top of the direction the camera stored.
 */
export async function makeSizes(bytes, { hash, rotate = 0 }, folder, wantedWidths) {
  const meta = await sharp(bytes).metadata();
  const upright = [meta.autoOrient.width, meta.autoOrient.height];
  const [width, height] = rotate % 180 ? upright.reverse() : upright;
  const picture = () => sharp(bytes).autoOrient().rotate(rotate);
  const widths = widthsFor(width, wantedWidths);
  await mkdir(folder, { recursive: true });

  for (const target of widths) {
    const file = path.join(folder, pictureName({ hash, rotate }, target));
    if (existsSync(file)) continue;
    // sharp drops EXIF, location, thumbnails and colour profile unless asked to keep them,
    // and converts the colours to sRGB.
    await picture().resize({ width: target }).webp({ quality: 80 }).toFile(`${file}.part`);
    await assertClean(await readFile(`${file}.part`));
    await rename(`${file}.part`, file);
  }

  const small = await picture().resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
  const { dominant } = await sharp(bytes).stats();
  return {
    width,
    height,
    widths,
    color: "#" + [dominant.r, dominant.g, dominant.b].map((c) => c.toString(16).padStart(2, "0")).join(""),
    preview: `data:image/webp;base64,${small.toString("base64")}`,
    ...takenIn(meta.exif),
  };
}

/** Refuses a picture that still carries private data. */
export async function assertClean(bytes) {
  const meta = await sharp(bytes).metadata();
  const found = ["exif", "xmp", "iptc"].filter((kind) => meta[kind]);
  if (found.length) throw new Error(`Private data left in picture: ${found.join(", ")}`);
}

/** Only year and month: the exact time is private. */
function takenIn(exif) {
  if (!exif) return {};
  try {
    const date = exifReader(exif).Photo?.DateTimeOriginal;
    return date ? { taken: date.toISOString().slice(0, 7) } : {};
  } catch {
    return {}; // Damaged EXIF is common and only costs us the date.
  }
}
