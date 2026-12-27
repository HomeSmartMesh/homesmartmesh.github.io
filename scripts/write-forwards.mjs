// Writes small pages into dist/ that lead older addresses to the right place, because GitHub Pages has no redirects:
// from /smart-home-projects/, where this site was first, and from the pages of the classic website.
// Runs after check-site.mjs, which checks real pages only. A real page is never replaced.
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import config from '../astro.config.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const before = 'smart-home-projects/';
if (existsSync(join(dist, before))) throw new Error('dist/ has the forwarding pages already. Build the site first.');

const forwards = new Map();
for (const file of readdirSync(dist, {recursive: true})) {
    const path = file.replaceAll('\\', '/');
    if (path === 'index.html' || path.endsWith('/index.html')) forwards.set(before + path.slice(0, -10), path.slice(0, -10));
}
const old = JSON.parse(readFileSync(new URL('../data/old-addresses.json', import.meta.url), 'utf8'));
for (const [from, to] of Object.entries(old)) forwards.set(from, to);

let written = 0;
for (const [from, to] of forwards) {
    if (![from, to].every((path) => path === '' || /^([\w.-]+\/)+$/.test(path))) throw new Error(`Unexpected address: ${from} -> ${to}`);
    const file = join(dist, from, 'index.html');
    if (existsSync(file)) continue;
    const target = config.base + to;
    mkdirSync(dirname(file), {recursive: true});
    // The script keeps filters and photo links, the refresh works without scripts.
    writeFileSync(file, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${config.site}${target}">
<script>location.replace('${target}' + location.search + location.hash)</script><meta http-equiv="refresh" content="0; url=${target}"></head>
<body><p>This page moved to <a href="${target}">${config.site}${target}</a>.</p></body></html>
`);
    written += 1;
}
console.log(`${written} forwarding pages for older addresses.`);
