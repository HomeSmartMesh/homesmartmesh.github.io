// Checks the built site in dist/: links, pictures, page basics and size budgets.
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import config from '../astro.config.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const base = config.base;
const problems = [];
const walk = (dir) => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
});
const pages = walk(dist).filter((path) => path.endsWith('.html'));
const zipped = (text) => gzipSync(text).length / 1024;
const target = (path) => join(dist, decodeURIComponent(path.slice(base.length)), path.endsWith('/') ? 'index.html' : '');

for (const page of pages) {
    const name = relative(dist, page).replaceAll('\\', '/');
    const html = readFileSync(page, 'utf8');
    const say = (text) => problems.push(`${name}: ${text}`);
    const all = (pattern) => [...html.matchAll(pattern)].map((match) => match[1]);

    if (!/<title>[^<]+<\/title>/.test(html)) say('no title');
    if (!/<meta name="description" content="[^"]+/.test(html)) say('no description');
    if (all(/<(h1)[\s>]/g).length !== 1) say('needs exactly one h1');
    for (const tag of html.match(/<img [^>]*>/g) ?? []) if (!/\salt(=|\s|>)/.test(tag)) say(`picture without alt: ${tag.slice(0, 80)}`);
    const ids = all(/\sid="([^"]+)"/g);
    for (const id of new Set(ids)) if (ids.filter((other) => other === id).length > 1) say(`id "${id}" is used twice`);

    for (const link of all(/\s(?:href|src)="([^"]*)"/g)) {
        if (/^(https:|data:|#)/.test(link)) continue;
        const [path] = link.replaceAll('&amp;', '&').split(/[?#]/);
        if (!path.startsWith(base)) say(`link outside the site's path: ${link}`);
        else if (!existsSync(target(path))) say(`broken link: ${link}`);
    }

    // Photos stay in the window, because a click opens them large on the page. So do downloads, which leave the page as it is.
    for (const tag of html.match(/<a [^>]*href="https:[^>]*>/g) ?? []) {
        if (!tag.includes('data-photo=') && !tag.includes(' data-download') && !/ target="_blank" rel="noopener"/.test(tag)) say(`outside link without a new window: ${tag.slice(0, 120)}`);
    }

    const scripts = all(/<script[^>]* src="([^"]+)"/g).map((path) => readFileSync(target(path), 'utf8')).join('')
        + all(/<script[^>]*>([^]*?)<\/script>/g).join('');
    if (zipped(scripts) > 100) say(`${Math.round(zipped(scripts))} KB of JavaScript, more than 100 KB`);
    if (zipped(html) > 60) say(`${Math.round(zipped(html))} KB of HTML, more than 60 KB`);
}

// With --pictures, also asks the picture server for every picture. Needs the internet.
let pictures = '';
if (process.argv.includes('--pictures')) {
    const urls = [...new Set(pages.flatMap((page) => readFileSync(page, 'utf8').match(/https:[^"\s]+\.webp/g) ?? []))];
    const missing = await Promise.all(urls.map(async (url) => (await fetch(url, {method: 'HEAD'})).ok ? null : url));
    for (const url of missing.filter(Boolean)) problems.push(`picture not public: ${url}`);
    pictures = `, ${urls.length} picture files`;
}

if (problems.length) {
    console.error(problems.map((p) => `- ${p}`).join('\n'));
    process.exit(1);
}
console.log(`${pages.length} pages${pictures}: links and basics are fine.`);
