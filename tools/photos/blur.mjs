import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { blurAreas } from "./lib/blur.mjs";
import { UserError } from "./lib/store.mjs";

const help = `Makes a copy of a photo with a number plate, face or address blurred.

  node blur.mjs <photo> <new photo> --area left,top,width,height [--area ...]

Areas are in pixels of the upright photo. The photo itself is not changed, and an existing file is never replaced.
The new photo can be .jpg, .png or .webp.`;

const formats = { ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png", ".webp": "webp" };

try {
  const { values: options, positionals: [from, to, ...rest] } = parseArgs({
    allowPositionals: true,
    options: { area: { type: "string", multiple: true }, help: { type: "boolean" } },
  });
  if (options.help || !from) {
    console.log(help);
  } else {
    if (!to || rest.length || !options.area) throw new UserError("Give the photo, the new photo and at least one --area. See: node blur.mjs --help");
    const format = formats[path.extname(to).toLowerCase()];
    if (!format) throw new UserError("The new photo must end in .jpg, .png or .webp.");
    const areas = options.area.map((area) => area.split(",").map((n) => (n.trim() ? Number(n) : NaN)));
    if (areas.some((area) => area.length !== 4)) throw new UserError("An area is left,top,width,height.");
    await writeFile(to, await blurAreas(await readFile(from), areas, format), { flag: "wx" });
    console.log(`Written: ${to}`);
  }
} catch (error) {
  console.error(error.code === "EEXIST" ? `${error.path} already exists. Choose another name.` : error instanceof UserError ? error.message : error);
  process.exitCode = 1;
}
