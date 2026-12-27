import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "./lib/config.mjs";
import { GooglePhotos } from "./lib/google.mjs";
import { publish, removePhoto } from "./lib/publish.mjs";
import { Store, UserError } from "./lib/store.mjs";

const pageFolder = path.join(path.dirname(fileURLToPath(import.meta.url)), "page");
const pageFiles = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/focus.js": ["focus.js", "text/javascript; charset=utf-8"],
  "/picture-name.js": ["picture-name.js", "text/javascript; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
};

export function createPhotoServer(config) {
  const store = new Store(config);
  const google = new GooglePhotos(config, store);
  const run = randomUUID(); // Tells an open page that the server was restarted since.

  async function answer(request) {
    // Only this computer's own page may talk to the server, not a website open in another tab.
    const host = request.headers.host ?? "";
    if (!/^(localhost|127\.0\.0\.1):\d+$/.test(host)) return [403, "text/plain", "Forbidden"];
    const { origin } = request.headers;
    if (request.method !== "GET" && origin !== `http://${host}`) return [403, "text/plain", "Forbidden"];

    const { pathname, searchParams } = new URL(request.url, `http://${host}`);
    if (request.method === "GET" && Object.hasOwn(pageFiles, pathname)) {
      const [file, type] = pageFiles[pathname];
      return [200, type, await readFile(path.join(pageFolder, file))];
    }

    const picture = pathname.match(/^\/pictures\/([a-z0-9-]+)\/([0-9a-f]{16}(?:-r\d+)?-\d+\.webp)$/);
    if (request.method === "GET" && picture) {
      return [200, "image/webp", await readFile(path.join(store.pictureFolder(picture[1]), picture[2]))];
    }

    const json = (value) => [200, "application/json", JSON.stringify(value)];
    if (request.method === "GET" && pathname === "/api/run") return json({ run });
    if (request.method === "GET" && pathname === "/api/projects") {
      return json({ projects: await store.projects(), roles: config.roles, canUpload: Boolean(config.storage), canPick: Boolean(config.google) });
    }
    if (request.method === "GET" && pathname === "/google/callback") {
      try {
        return [302, "text/plain", "", { location: await google.finishSignIn(searchParams) }];
      } catch (error) {
        if (!(error instanceof UserError)) console.error(error);
        return [400, "text/plain; charset=utf-8", `${error.message}\n\nYou can close this tab and go back to the photo page.`];
      }
    }
    if (request.method === "GET" && pathname === "/api/pick") return json(google.status());
    if (request.method === "POST" && pathname === "/api/pick/cancel") return json(await google.cancel().then(() => google.status()));
    const [, pickProject] = pathname.match(/^\/api\/projects\/([a-z0-9-]+)\/pick$/) ?? [];
    if (pickProject && request.method === "POST") {
      // Google sends desktop apps back to 127.0.0.1, on any port.
      return json(await google.start(pickProject, `http://127.0.0.1:${host.split(":")[1]}`));
    }

    const [, project, hash] = pathname.match(/^\/api\/projects\/([a-z0-9-]+)(?:\/photos\/([0-9a-f]{16}))?$/) ?? [];
    if (project && !hash && request.method === "GET") return json(await store.open(project));
    if (project && hash && request.method === "POST") {
      const { action, fields } = await readJson(request);
      if (action === "rotate") return json(await store.rotate(project, hash, 90));
      if (action === "remove") return json(await removePhoto(config, store, project, hash));
      return json(await store.change(project, hash, action, fields));
    }
    const [, uploadProject] = pathname.match(/^\/api\/projects\/([a-z0-9-]+)\/publish$/) ?? [];
    if (uploadProject && request.method === "POST") return json(await publish(config, store, uploadProject));
    return [404, "text/plain", "Not found"];
  }

  return createServer(async (request, response) => {
    let result;
    try {
      result = await answer(request);
    } catch (error) {
      const known = error instanceof UserError;
      if (error.code === "ENOENT") result = [404, "text/plain", "Not found"];
      else {
        if (!known) console.error(error);
        const message = known ? error.message : `Something went wrong: ${error.message}`;
        result = [known ? 400 : 500, "application/json", JSON.stringify({ error: message })];
      }
    }
    const [status, type, body, headers] = result;
    response.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers });
    response.end(body);
  });
}

async function readJson(request) {
  let text = "";
  for await (const chunk of request) {
    text += chunk;
    if (text.length > 100_000) throw new UserError("Too much text.");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new UserError("The page sent something unreadable. Reload it.");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const config = loadConfig();
  createPhotoServer(config).listen(config.port, "127.0.0.1", () => {
    console.log(`Photo page: http://localhost:${config.port}`);
    console.log(`Originals:  ${config.originals}`);
  });
}
