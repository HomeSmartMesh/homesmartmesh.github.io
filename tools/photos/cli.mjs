import { parseArgs } from "node:util";
import { loadConfig } from "./lib/config.mjs";
import { publish } from "./lib/publish.mjs";
import { Store, UserError } from "./lib/store.mjs";

const help = `Photos of the website, from the command line. The page does the same: npm start

  node cli.mjs projects                       list the project folders
  node cli.mjs list <project>                 import new photos and list all, with what is missing
  node cli.mjs show <project>/<name>          one photo in full, with the paths of its pictures
  node cli.mjs set <project>/<name> [options] write the texts of a draft
       --caption "..."    --alt "..."         --note "..." (a warning for the author, never public)
       --role <role>      --focus 0.5,0.4     --name new-name
  node cli.mjs rotate <project>/<name> <90|180|270>   turn a draft clockwise
  node cli.mjs leave-out <project>/<name>     put a draft aside
  node cli.mjs restore <project>/<name>       bring back a photo that was put aside
  node cli.mjs upload <project>               upload the photos that the author approved

Add --json for output that a program can read.
Approving, and changing an approved photo, is only possible on the page, by the author.`;

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    json: { type: "boolean" }, help: { type: "boolean" },
    caption: { type: "string" }, alt: { type: "string" }, note: { type: "string" },
    role: { type: "string" }, focus: { type: "string" }, name: { type: "string" },
  },
});

async function run([command, target, ...rest]) {
  if (options.help || !command) return { text: help };
  const config = loadConfig();
  const store = new Store(config);
  const picturesOf = (project, photo) => photo.widths.map((width) => store.pictureFile(project, photo, width));

  /** Finds "<project>/<name>" among the photos that a command may change. */
  async function find(allowed) {
    const [project, name, extra] = (target ?? "").split("/");
    if (!name || extra !== undefined) throw new UserError("Name the photo as <project>/<name>.");
    const photo = (await store.open(project)).photos.find((candidate) => candidate.name === name);
    if (!photo) throw new UserError(`There is no photo ${target}. See: node cli.mjs list ${project}`);
    if (allowed && !allowed.includes(photo.status)) {
      throw new UserError(`${target} is "${photo.status}". This command works on: ${allowed.join(", ")}. The author can change it on the page.`);
    }
    return { project, photo };
  }
  const done = (project, photo) => ({ data: photo, text: describe(project, photo) });

  switch (command) {
    case "projects": {
      const projects = await store.projects();
      return { data: projects, text: projects.join("\n") || `No project folders in ${config.originals}` };
    }
    case "list": {
      if (!target) throw new UserError("Name the project. See: node cli.mjs projects");
      const { photos, problems } = await store.open(target);
      const lines = [
        ...photos.map((photo) => describe(target, photo)),
        ...problems.map(({ file, reason }) => `! ${file}: ${reason}`),
      ];
      return { data: { photos, problems }, text: lines.join("\n") || "No photos yet." };
    }
    case "show": {
      const { project, photo } = await find();
      const data = { ...photo, pictures: picturesOf(project, photo) };
      return { data, text: JSON.stringify(data, null, 2) };
    }
    case "set": {
      const { project, photo } = await find(["draft"]);
      const fields = {};
      for (const key of ["caption", "alt", "note", "role", "name"]) {
        if (options[key] !== undefined) fields[key] = options[key];
      }
      if (options.focus !== undefined) fields.focus = options.focus.split(",").map((n) => (n.trim() ? Number(n) : NaN));
      if (!Object.keys(fields).length) throw new UserError("Nothing to set. See: node cli.mjs --help");
      return done(project, await store.change(project, photo.hash, "save", fields));
    }
    case "rotate": {
      const { project, photo } = await find(["draft"]);
      return done(project, await store.rotate(project, photo.hash, Number(rest[0])));
    }
    case "leave-out": {
      const { project, photo } = await find(["draft"]);
      return done(project, await store.change(project, photo.hash, "leave-out"));
    }
    case "restore": {
      const { project, photo } = await find(["left-out"]);
      return done(project, await store.change(project, photo.hash, "back-to-draft"));
    }
    case "upload": {
      if (!target) throw new UserError("Name the project. See: node cli.mjs projects");
      const result = await publish(config, store, target);
      return { data: result, text: `Uploaded: ${result.published}` };
    }
    case "approve":
      throw new UserError("Only the author approves, on the page: npm start");
    default:
      throw new UserError(`Unknown command: ${command}. See: node cli.mjs --help`);
  }
}

function describe(project, photo) {
  const missing = ["caption", "alt", "role"].filter((key) => !photo[key]);
  return [
    photo.status.padEnd(9),
    `${project}/${photo.name}`,
    `${photo.width}x${photo.height}`,
    missing.length ? `missing: ${missing.join(", ")}` : photo.role,
    ...(photo.note ? [`note: ${photo.note}`] : []),
    ...(photo.missing ? ["original not in the folder"] : []),
  ].join("  ");
}

try {
  const { data, text } = await run(positionals);
  console.log(options.json && data !== undefined ? JSON.stringify(data, null, 2) : text);
} catch (error) {
  console.error(error instanceof UserError ? error.message : error);
  process.exitCode = 1;
}
