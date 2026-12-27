import { focusPosition } from "./focus.js";
import { pictureName } from "./picture-name.js";

const $ = (id) => document.getElementById(id);
const state = { project: null, photos: [], current: null, roles: [], canUpload: false, focus: [0.5, 0.5] };

const labels = {
  draft: "Not approved yet",
  approved: "Approved, not uploaded yet",
  changed: "Public, turned since the upload",
  published: "Public",
  "left-out": "Left out",
};

const isPublic = (photo) => photo.status === "changed" || photo.status === "published";

async function call(path, body) {
  const response = await fetch(path, body && {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    showConnection("stopped");
    throw new Error("Not done, because the photo tool is not running.");
  });
  const result = await response.json().catch(() => ({ error: `The server answered ${response.status}.` }));
  if (!response.ok) throw new Error(result.error);
  return result;
}

const picture = (photo, wanted) => {
  const width = photo.widths.find((candidate) => candidate >= wanted) ?? photo.widths.at(-1);
  return `pictures/${state.project}/${pictureName(photo, width)}`;
};

function say(text) {
  $("message").textContent = text;
  $("message").hidden = !text;
}

const connectionTexts = {
  stopped: "The photo tool is not running, so pictures and changes don't work. Start it again with npm start.",
  restarted: "The photo tool was restarted. Reload this page to continue.",
};

function showConnection(problem) {
  $("connection").hidden = !problem;
  $("connection-text").textContent = connectionTexts[problem] ?? "";
  $("reload").hidden = problem !== "restarted";
}

/** Notices when the server behind this page was stopped or restarted. */
async function checkConnection() {
  if (document.hidden) return;
  const answer = await call("api/run").catch(() => null);
  if (!answer) return; // The failed call already shows it.
  state.run ??= answer.run;
  showConnection(answer.run === state.run ? null : "restarted");
}

async function start() {
  const { projects, roles, canUpload, canPick } = await call("api/projects");
  Object.assign(state, { roles, canUpload });
  if (!projects.length) {
    return say("No project folders yet. Create one next to your originals, such as nfc-whale, and put photos in it.");
  }
  $("project").replaceChildren(...projects.map((name) => new Option(name, name)));
  const wanted = decodeURIComponent(location.hash.slice(1));
  if (projects.includes(wanted)) $("project").value = wanted;
  $("roles").replaceChildren(...roles.map((role) => {
    const label = document.createElement("label");
    const input = Object.assign(document.createElement("input"), { type: "radio", name: "role", value: role });
    label.append(input, Object.assign(document.createElement("span"), { textContent: role }));
    return label;
  }));
  $("pick").hidden = !canPick;
  await open($("project").value);
  if (canPick) await followPick(true);
}

async function open(project) {
  $("main").hidden = true;
  $("problems").hidden = true;
  say("Preparing the photos…");
  const { photos, problems } = await call(`api/projects/${project}`);
  Object.assign(state, { project, photos });
  history.replaceState(null, "", `#${project}`);
  say(photos.length ? "" : `The folder ${project} has no photos yet. Put some in it and reload this page${$("pick").hidden ? "" : ", or pick some from Google Photos"}.`);
  $("problems").replaceChildren(...problems.map(({ file, reason }) =>
    Object.assign(document.createElement("li"), { textContent: `${file}: ${reason}` })));
  $("problems").hidden = !problems.length;
  if (!photos.length) {
    state.current = null;
    $("progress").textContent = "";
    $("upload").hidden = true;
    return;
  }
  $("main").hidden = false;
  show(photos.find((photo) => photo.status === "draft") ?? photos[0]);
}

function show(photo) {
  state.current = photo;
  state.focus = [...photo.focus];
  drawStrip();
  drawPhoto();
}

function drawStrip() {
  $("strip").replaceChildren(...state.photos.map((photo) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.status = photo.status;
    button.setAttribute("aria-label", `${photo.name}, ${labels[photo.status]}`);
    if (photo === state.current) button.setAttribute("aria-current", "true");
    const image = Object.assign(document.createElement("img"), { src: picture(photo, 480), alt: "" });
    image.style.objectPosition = focusPosition(photo.focus, photo.width / photo.height, 1);
    button.append(image);
    button.onclick = () => leave(photo);
    return button;
  }));
  $("strip").querySelector("[aria-current]").scrollIntoView({ block: "nearest", inline: "nearest" });

  const count = (...wanted) => state.photos.filter((photo) => wanted.includes(photo.status)).length;
  const used = state.photos.length - count("left-out");
  $("progress").textContent = `${count("approved", "changed", "published")} of ${used} approved`;
  $("upload").hidden = !state.canUpload || !count("approved", "changed");
}

function drawPhoto() {
  const photo = state.current;
  $("frame").style.setProperty("--ratio", photo.width / photo.height);
  $("frame").style.backgroundColor = photo.color;
  $("large").src = picture(photo, 1280);
  for (const image of document.querySelectorAll("[data-crop]")) image.src = picture(photo, 480);
  drawFocus();

  for (const key of ["caption", "alt", "name"]) $(key).value = photo[key];
  $("name").readOnly = isPublic(photo);
  for (const input of $("roles").querySelectorAll("input")) input.checked = input.value === photo.role;
  $("status").textContent = photo.missing ? `${labels[photo.status]}. The original is no longer in the folder.` : labels[photo.status];
  $("status").dataset.status = photo.status;
  $("note").textContent = photo.note ?? "";
  $("note").hidden = !photo.note;
  $("sizes").textContent = `Sizes: ${photo.widths.join(", ")} px wide${photo.taken ? ` · Taken ${photo.taken}` : ""}`;

  const ready = photo.status === "approved" || isPublic(photo);
  $("check").hidden = ready;
  $("approve").textContent = ready ? "Save changes" : "Approve";
  $("other").textContent = photo.status === "draft" ? "Leave out" : "Back to not approved";
  $("other").hidden = isPublic(photo);
  fail("");
}

function drawFocus() {
  const [x, y] = state.focus;
  $("focus").style.left = `${x * 100}%`;
  $("focus").style.top = `${y * 100}%`;
  const ratio = state.current.width / state.current.height;
  for (const image of document.querySelectorAll("[data-crop]")) {
    image.style.objectPosition = focusPosition(state.focus, ratio, Number(image.dataset.crop));
  }
}

function fail(text) {
  $("saved").textContent = "";
  $("error").textContent = text;
  $("error").hidden = !text;
}

const typed = () => ({
  caption: $("caption").value,
  alt: $("alt").value,
  name: $("name").value,
  role: $("roles").querySelector("input:checked")?.value ?? null,
  focus: state.focus,
});

/** Only what was changed here, so that a page left open doesn't undo a change made from the command line. */
const changedFields = () =>
  Object.fromEntries(Object.entries(typed()).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(state.current[key])));

const isChanged = () => Object.keys(changedFields()).length > 0;

/** Sends a change. Returns false, with the reason on the page, when it was not accepted. */
async function send(action) {
  const { project, current } = state;
  try {
    const saved = await call(`api/projects/${project}/photos/${current.hash}`, { action, fields: changedFields() });
    if (!("note" in saved)) delete current.note;
    Object.assign(current, saved);
    return true;
  } catch (error) {
    fail(error.message);
    return false;
  }
}

/** Keeps what was typed when going to another photo. */
async function leave(next) {
  if (isChanged() && !(await send("save"))) return;
  show(next);
}

const nextDraft = () => {
  const from = state.photos.indexOf(state.current);
  const inOrder = [...state.photos.slice(from + 1), ...state.photos.slice(0, from)];
  return inOrder.find((photo) => photo.status === "draft");
};

$("form").onsubmit = async (event) => {
  event.preventDefault();
  const wasReady = state.current.status === "approved" || isPublic(state.current);
  if (!wasReady) {
    if (await send("approve")) show(nextDraft() ?? state.current);
    return;
  }
  const changed = isChanged();
  if (changed && !(await send("save"))) return;
  show(state.current);
  $("saved").textContent = changed ? "✓ Saved" : "Nothing changed, everything is already saved.";
};

$("form").oninput = () => fail("");

$("other").onclick = async () => {
  const leavingOut = state.current.status === "draft";
  if (await send(leavingOut ? "leave-out" : "back-to-draft")) show(leavingOut ? nextDraft() ?? state.current : state.current);
};

$("remove").onclick = () => {
  const { name } = state.current;
  $("removing-title").textContent = `Remove "${name}"?`;
  $("removing-text").textContent = [
    isPublic(state.current) ? "This photo is public. Its public copies are deleted too, unless a page of the website still shows it." : "It leaves the list, with its texts.",
    `The original stays in Drive, in the folder ${state.project}/removed.`,
  ].join(" ");
  $("removing").returnValue = "";
  $("removing").showModal();
};

$("removing").onclose = async () => {
  if ($("removing").returnValue !== "remove") return;
  const { project, current } = state;
  $("remove").disabled = true;
  try {
    await call(`api/projects/${project}/photos/${current.hash}`, { action: "remove" });
    if (state.project !== project) return;
    const next = nextDraft() ?? state.photos[state.photos.indexOf(current) + 1] ?? state.photos.at(-2);
    state.photos = state.photos.filter((photo) => photo !== current);
    if (state.current === current) {
      if (next) show(next);
      else await open(project);
    } else drawStrip();
    say(`Removed "${current.name}". The original is in Drive, in ${project}/removed.`);
  } catch (error) {
    if (state.current === current) fail(error.message);
    else say(error.message);
  } finally {
    $("remove").disabled = false;
  }
};

$("rotate").onclick = async () => {
  if (isChanged() && !(await send("save"))) return;
  const { project, current } = state;
  $("rotate").disabled = true;
  try {
    Object.assign(current, await call(`api/projects/${project}/photos/${current.hash}`, { action: "rotate" }));
    if (state.current === current) show(current);
  } catch (error) {
    fail(error.message);
  } finally {
    $("rotate").disabled = false;
  }
};

function setFocus(x, y) {
  const inside = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;
  state.focus = [inside(x), inside(y)];
  fail("");
  drawFocus();
}

$("frame").onpointerdown = (event) => {
  event.preventDefault();
  const move = ({ clientX, clientY }) => {
    const box = $("frame").getBoundingClientRect();
    setFocus((clientX - box.left) / box.width, (clientY - box.top) / box.height);
  };
  move(event);
  $("focus").focus({ preventScroll: true });
  const stop = new AbortController();
  addEventListener("pointermove", move, { signal: stop.signal });
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => stop.abort(), { signal: stop.signal });
};

$("focus").onkeydown = (event) => {
  const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[event.key];
  if (!step) return;
  event.preventDefault();
  setFocus(state.focus[0] + step[0], state.focus[1] + step[1]);
};

$("project").onchange = async () => {
  const wanted = $("project").value;
  if (state.current && !$("main").hidden && isChanged() && !(await send("save"))) {
    $("project").value = state.project;
    return;
  }
  open(wanted).catch((error) => say(error.message));
};

const amount = (number, thing) => `${number} ${thing}${number === 1 ? "" : "s"}`;

const pickTexts = {
  "signing-in": () => "Sign in to Google in the other tab, then choose your photos there.",
  picking: () => "Choose photos in the Google Photos tab, then press Done there.",
  saving: ({ total, saved, known, skipped }) =>
    total ? `Saving photo ${Math.min(saved.length + known + skipped.length + 1, total)} of ${total}…` : "Saving your photos…",
};

/** Shows how picking goes until it ends. After a reload it only continues a pick that is still going. */
async function followPick(afterReload = false) {
  let pick = await call("api/pick");
  if (afterReload && !pickTexts[pick?.state]) return;
  $("pick").disabled = true;
  $("picking").hidden = false;
  try {
    while (pickTexts[pick?.state]) {
      const text = pickTexts[pick.state](pick);
      if ($("picking-text").textContent !== text) $("picking-text").textContent = text;
      $("picking-link").hidden = pick.state === "saving";
      $("picking-link").href = pick.url;
      await new Promise((resume) => setTimeout(resume, 1000));
      pick = await call("api/pick");
    }
  } finally {
    $("pick").disabled = false;
    $("picking").hidden = true;
  }
  await endPick(pick);
}

async function endPick(pick) {
  if (!pick) return say("Picking was interrupted. Start again.");
  if (pick.state === "failed") return say(pick.error);
  const { project, saved, known, skipped } = pick;
  if (saved.length && project === state.project) {
    if (!$("main").hidden && isChanged() && !(await send("save"))) return say("The new photos are saved. Reload this page to see them.");
    await open(project);
    const first = state.photos.find(({ hash }) => hash === saved[0]);
    if (first) show(first);
  }
  const reasons = [...new Set(skipped.map(({ reason }) => reason))];
  say([
    saved.length ? `${amount(saved.length, "photo")} added to ${project}.` : pick.state === "cancelled" ? "Cancelled, nothing was added." : "No new photos were added.",
    known ? `${amount(known, "photo")} already in the folder.` : "",
    ...reasons.map((reason) => `${amount(skipped.filter((item) => item.reason === reason).length, "item")} left out: ${reason}`),
  ].filter(Boolean).join(" "));
}

$("pick").onclick = async () => {
  say("");
  $("pick").disabled = true;
  // Opened right away, because browsers block tabs that open later.
  const tab = window.open("", "_blank");
  try {
    const { url } = await call(`api/projects/${state.project ?? $("project").value}/pick`, {});
    if (tab) {
      tab.opener = null;
      tab.location = url;
    }
  } catch (error) {
    tab?.close();
    $("pick").disabled = false;
    return say(error.message);
  }
  await followPick().catch((error) => say(error.message));
};

$("picking-cancel").onclick = () => call("api/pick/cancel", {}).catch((error) => say(error.message));

$("upload").onclick = async () => {
  $("upload").disabled = true;
  try {
    if (isChanged() && !(await send("save"))) return;
    say("Uploading…");
    const { published } = await call(`api/projects/${state.project}/publish`, {});
    await open(state.project);
    say(published === 1 ? "1 photo is now public." : `${published} photos are now public.`);
  } catch (error) {
    say(error.message);
  } finally {
    $("upload").disabled = false;
  }
};

$("reload").onclick = async () => {
  if (state.current && isChanged() && !(await send("save"))) return;
  location.reload();
};

$("large").onerror = checkConnection;
document.addEventListener("visibilitychange", checkConnection);
setInterval(checkConnection, 3000);
checkConnection();

start().catch((error) => say(error.message));
