import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { UserError } from "./store.mjs";

const SCOPE = "https://www.googleapis.com/auth/photospicker.mediaitems.readonly";
const GOOGLE = {
  signIn: "https://accounts.google.com/o/oauth2/v2/auth",
  token: "https://oauth2.googleapis.com/token",
  picker: "https://photospicker.googleapis.com/v1",
};
// Taken as they are. Google converts other pictures, such as HEIC, to JPEG.
const EXTENSIONS = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/avif": ".avif", "image/tiff": ".tif" };

const secret = () => randomBytes(32).toString("base64url");
const seconds = (duration) => Number.parseFloat(duration ?? "0") * 1000;

/**
 * Lets the author pick photos in Google's own window and saves the originals in the project's folder.
 * Google shows this tool only what was picked. There is one pick at a time; a new one replaces it.
 */
export class GooglePhotos {
  #config;
  #store;
  #google;
  #pick = null;
  #access = null;

  constructor(config, store) {
    this.#config = config;
    this.#store = store;
    this.#google = { ...GOOGLE, ...config.google };
  }

  /** What the page shows: signing-in, picking, saving, done, cancelled or failed. */
  status() {
    if (!this.#pick) return null;
    const { project, state, url, total, saved, known, skipped, error } = this.#pick;
    return { project, state, url, total, saved, known, skipped, error };
  }

  /** `origin` is this server's own address, to which Google sends the author back after signing in. */
  async start(project, origin) {
    if (!this.#config.google) throw new UserError("Google Photos is not set up yet. See README.md, \"Google Photos\".");
    if (!(await this.#store.projects()).includes(project)) throw new UserError("Unknown project.");
    await this.cancel();
    const pick = { project, state: "signing-in", url: null, total: 0, saved: [], known: 0, skipped: [], error: null, stop: new AbortController() };
    this.#pick = pick;
    try {
      if (await this.#signedIn()) await this.#openPicker(pick);
      else this.#askToSignIn(pick, `${origin}/google/callback`);
    } catch (error) {
      this.#fail(pick, error);
      throw error;
    }
    return this.status();
  }

  async cancel() {
    const pick = this.#pick;
    if (!pick || !["signing-in", "picking", "saving"].includes(pick.state)) return;
    pick.state = "cancelled";
    pick.stop.abort();
    await this.#deleteSession(pick);
  }

  /** Google sends the author back here after signing in. Returns the address of the photo picker. */
  async finishSignIn(query) {
    const pick = this.#pick;
    if (pick?.state !== "signing-in" || !pick.signIn || query.get("state") !== pick.signIn.state) {
      throw new UserError("This sign-in is no longer open. Go back to the photo page and start again.");
    }
    const { redirect, verifier } = pick.signIn;
    pick.signIn = null; // An answer from Google counts only once.
    try {
      if (query.get("error")) throw new UserError("Google was not allowed to share the picked photos, so nothing was added.");
      const answer = await this.#askForToken({
        grant_type: "authorization_code", code: query.get("code") ?? "", code_verifier: verifier, redirect_uri: redirect,
      });
      if (!answer.refresh_token) throw new Error("Google sent no lasting sign-in.");
      await mkdir(this.#config.work, { recursive: true });
      await writeFile(this.#tokenFile, JSON.stringify({ refresh_token: answer.refresh_token }), { mode: 0o600 });
      await this.#openPicker(pick);
      return pick.url;
    } catch (error) {
      this.#fail(pick, error);
      throw error;
    }
  }

  get #tokenFile() {
    return path.join(this.#config.work, ".google.json");
  }

  #askToSignIn(pick, redirect) {
    const verifier = secret();
    pick.signIn = { state: secret(), verifier, redirect };
    pick.url = `${this.#google.signIn}?${new URLSearchParams({
      client_id: this.#google.clientId,
      redirect_uri: redirect,
      response_type: "code",
      scope: SCOPE,
      state: pick.signIn.state,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
      access_type: "offline",
      prompt: "consent",
    })}`;
  }

  async #signedIn() {
    if (this.#access && this.#access.until > Date.now()) return true;
    const saved = await readFile(this.#tokenFile, "utf8").catch(() => null);
    if (!saved) return false;
    try {
      await this.#askForToken({ grant_type: "refresh_token", refresh_token: JSON.parse(saved).refresh_token });
      return true;
    } catch (error) {
      if (error.reason !== "invalid_grant") throw error;
      await rm(this.#tokenFile, { force: true }); // Expired or withdrawn, so sign in again.
      return false;
    }
  }

  async #askForToken(fields) {
    const { clientId, clientSecret, token } = this.#google;
    const body = new URLSearchParams({ client_id: clientId, ...(clientSecret && { client_secret: clientSecret }), ...fields });
    const response = await fetch(token, { method: "POST", body }).catch(() => {
      throw new UserError("Google can't be reached. Check the internet connection.");
    });
    const answer = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new UserError(`Google refused the sign-in: ${answer.error_description ?? answer.error ?? response.status}`);
      throw Object.assign(error, { reason: answer.error });
    }
    this.#access = { token: answer.access_token, until: Date.now() + (answer.expires_in - 60) * 1000 };
    return answer;
  }

  async #call(pathname, options = {}) {
    if (!(await this.#signedIn())) throw new UserError("The Google sign-in has ended. Start again.");
    const response = await fetch(`${this.#google.picker}/${pathname}`, { ...options, headers: this.#authorization });
    const answer = await response.json().catch(() => ({}));
    if (response.ok) return answer;
    const text = answer.error?.message ?? `error ${response.status}`;
    if (/disabled|has not been used/.test(text)) {
      throw new UserError("The Google Photos Picker API is not switched on yet. See README.md, \"Google Photos\". After switching it on, wait a few minutes.");
    }
    throw new UserError(`Google Photos answered: ${text}`);
  }

  get #authorization() {
    return { authorization: `Bearer ${this.#access.token}` };
  }

  async #openPicker(pick) {
    const session = await this.#call("sessions", { method: "POST" });
    pick.session = session.id;
    if (pick.stop.signal.aborted) {
      await this.#deleteSession(pick);
      throw new UserError("Picking was cancelled.");
    }
    pick.url = `${session.pickerUri}/autoclose`;
    pick.state = "picking";
    this.#waitAndSave(pick, session).catch((error) => this.#fail(pick, error));
  }

  async #waitAndSave(pick, session) {
    const { signal } = pick.stop;
    const end = Date.now() + (seconds(session.pollingConfig?.timeoutIn) || 30 * 60_000);
    while (!session.mediaItemsSet) {
      if (Date.now() > end) throw new UserError("No photos were picked in time. Start again.");
      await new Promise((resume) => setTimeout(resume, seconds(session.pollingConfig?.pollInterval) || 5000).unref());
      if (signal.aborted) return;
      session = await this.#call(`sessions/${pick.session}`);
    }
    if (signal.aborted) return;

    pick.state = "saving";
    const items = [];
    let page = "";
    do {
      const query = new URLSearchParams({ sessionId: pick.session, pageSize: "100", ...(page && { pageToken: page }) });
      const answer = await this.#call(`mediaItems?${query}`);
      items.push(...(answer.mediaItems ?? []));
      page = answer.nextPageToken;
    } while (page);
    pick.total = items.length;

    for (const { type, mediaFile } of items) {
      if (signal.aborted) return;
      if (type === "VIDEO" || mediaFile.mimeType === "image/gif") {
        pick.skipped.push({ file: mediaFile.filename, reason: "Videos and animations are not handled here yet." });
        continue;
      }
      try {
        const { name, bytes } = await this.#download(mediaFile, signal);
        const { hash, isNew } = await this.#store.addOriginal(pick.project, name, bytes);
        if (isNew) pick.saved.push(hash);
        else pick.known++;
      } catch (error) {
        if (signal.aborted) return;
        pick.skipped.push({ file: mediaFile.filename, reason: error.message });
      }
    }
    await this.#deleteSession(pick);
    pick.state = "done";
  }

  async #download({ baseUrl, mimeType, filename }, signal) {
    if (!(await this.#signedIn())) throw new UserError("The Google sign-in has ended.");
    // "=d" is the original file, without its location. A size makes Google convert it.
    const size = EXTENSIONS[mimeType] ? "=d" : "=w16383-h16383";
    const response = await fetch(baseUrl + size, { headers: this.#authorization, signal });
    if (!response.ok) throw new UserError(`Google didn't send it (error ${response.status}).`);
    const extension = EXTENSIONS[response.headers.get("content-type")?.split(";")[0]];
    if (!extension) throw new UserError("This kind of picture can't be used.");
    return { name: path.posix.parse(filename ?? "photo").name + extension, bytes: Buffer.from(await response.arrayBuffer()) };
  }

  /** Google asks to tidy up. It also happens by itself later, so a failure doesn't matter. */
  async #deleteSession({ session }) {
    if (session) await this.#call(`sessions/${session}`, { method: "DELETE" }).catch(() => {});
  }

  #fail(pick, error) {
    if (pick.state === "cancelled") return;
    if (!(error instanceof UserError)) console.error(error);
    pick.state = "failed";
    pick.error = error instanceof UserError ? error.message : `Something went wrong: ${error.message}`;
  }
}
