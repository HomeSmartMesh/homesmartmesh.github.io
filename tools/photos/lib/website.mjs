import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { parse } from "yaml";
import { UserError } from "./store.mjs";

/**
 * Where the website uses a photo. Looks at the newest `main`, not at this checkout, because others push there too, and
 * at the project's live page, because a change takes a minute to arrive there.
 */
export async function pagesWith(config, project, { name, hash }) {
  const git = async (...args) => (await promisify(execFile)("git", ["-C", config.repository, ...args], { maxBuffer: 1e8 })).stdout;
  const found = [];
  try {
    await git("fetch", "--quiet", "origin", "+refs/heads/main:refs/remotes/origin/main");
    const lines = await git("grep", "-lIF", "-e", name, "origin/main", "--", "data/projects", "src").catch((error) => {
      if (error.code === 1) return ""; // Found nowhere.
      throw error;
    });
    for (const line of lines.split("\n").filter(Boolean)) {
      const file = line.slice("origin/main:".length);
      if (uses(file, await git("show", line), project, name)) found.push(file);
    }
    const live = await fetch(`${config.site}/projects/${project}/`, { signal: AbortSignal.timeout(20_000) });
    if (live.ok ? (await live.text()).includes(hash) : live.status !== 404) found.push(`the live page of ${project}`);
  } catch (error) {
    console.error(error);
    throw new UserError("The website could not be checked for this photo, so it was not removed. Try again later.");
  }
  return found;
}

function uses(file, text, project, name) {
  const wanted = [`${project}/${name}`, ...(file === `data/projects/${project}.yaml` || file.startsWith("src/") ? [name] : [])];
  if (!file.endsWith(".yaml")) return wanted.some((id) => ["'", '"', "`"].some((quote) => text.includes(quote + id + quote)));
  const has = (value) => (value && typeof value === "object" ? Object.values(value).some(has) : wanted.includes(value));
  return has(parse(text));
}
