// Makes the pictures of the galleries in data/galleries, and the drawings of the Voronoi page, with the editor's own code. Needs Chrome
// and a clone of https://github.com/WebSVG/voronoi:
//   node scripts/make-gallery.mjs <folder of the clone> [ids, or raise, or mix]
// Without ids it makes only what is missing. Give an id to make it again. Set CHROME if the browser is not found.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {parse} from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
const [folder, ...only] = process.argv.slice(2);
if (!folder || !existsSync(join(folder, '3d/ready.js'))) throw new Error('Give the folder of a clone of WebSVG/voronoi');
const types = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm'};
const server = createServer((request, answer) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    const file = path === '/studio.html' ? join(root, 'scripts/gallery/studio.html') : join(resolve(folder), path);
    try { const bytes = readFileSync(file); answer.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream'); answer.end(bytes); }
    catch { answer.statusCode = 404; answer.end(); }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'})});
const page = await browser.newPage({viewport: {width: 1000, height: 750}, deviceScaleFactor: 2});
page.on('pageerror', (error) => console.error(error.message));
await page.goto(`http://127.0.0.1:${server.address().port}/studio.html`);
await page.waitForFunction(() => window.ready);
const shoot = (source, options = {}) => page.evaluate(([s, o]) => window.shoot(s, o), [source, options]);
const save = async (path, picture) => { mkdirSync(join(root, path, '..'), {recursive: true}); writeFileSync(join(root, path), picture); console.log(`${path}, ${Math.round(picture.length / 1024)} KB`); };
const wanted = (id, path) => only.length ? only.includes(id) : !existsSync(join(root, path));

for (const project of ['voronoi']) {
    const list = parse(readFileSync(join(root, `data/galleries/${project}.yaml`), 'utf8'));
    const file = join(root, `data/galleries/${project}.made.json`);
    const made = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    for (const {id, design} of list) {
        const path = `public/galleries/${project}/${id}.webp`;
        if (!design || !wanted(id, path)) continue;
        const found = await shoot(design);
        const raw = found.svg ? sharp(Buffer.from(found.svg), {density: 200, limitInputPixels: false}) : sharp(Buffer.from(found.png, 'base64')).trim({threshold: 2});
        const picture = await raw.resize(1400, 1400, {fit: 'inside'}).webp({quality: 80, alphaQuality: 80}).toBuffer({resolveWithObject: true});
        await save(path, picture.data);
        await save(path.replace('.webp', '-small.webp'), await sharp(picture.data).resize(640, 640, {fit: 'inside'}).webp({quality: 80, alphaQuality: 80}).toBuffer());
        made[id] = {link: found.link, solid: found.solid, size: [picture.info.width, picture.info.height]};
    }
    const kept = Object.fromEntries(list.filter(({design}) => design).map(({id}) => [id, made[id]]));
    writeFileSync(file, JSON.stringify(kept, null, 1) + '\n');
}

// The drawings of the Voronoi page itself: a flat design that rises in steps, and one drawing with every relief in every form.
const small = async (path, found, width, height) => save(path, await sharp(Buffer.from(found.png, 'base64')).resize(width, height).webp({quality: 66, alphaQuality: 50}).toBuffer());
const between = (a, b, t) => a + (b - a) * t;
const steps = 36;
for (const [id, look] of [['lotus', [-1.2, 0.62]], ['butterfly', [-1.2, 0.62]], ['bowl', [-1.2, 0.6]]]) {
    if (!wanted('raise', `public/voronoi/raise/${id}-${steps - 1}.webp`)) continue;
    const {solid} = await page.evaluate(async (one) => (await import('./3d/ready.js')).design(one), id);
    const bent = [solid.bent, solid.amounts[solid.look]];
    for (let step = 0; step < steps; step++) {
        const t = step / (steps - 1), up = t * t * (3 - 2 * t);
        const found = await shoot(`3d:${id}`, {solid: {bent: bent[0] * t, amounts: {[solid.look]: Math.max(0.5, bent[1] * t)}}, look: [between(-Math.PI / 2, look[0], up), between(1.569, look[1], up)]});
        await small(`public/voronoi/raise/${id}-${step}.webp`, found, 720, 540);
    }
}
const reliefs = {
    raised: {tint: '#d9593d', frame: '#d9593d', solid: {amounts: {raised: 8}, floor: 0}},
    skyline: {tint: '#2f9c95', frame: '#12343a', solid: {amounts: {skyline: 5}, floor: 3, high: 'hills', climb: 30, seed: 4, tone: 'climb', ramp: ['#1d5f6b', '#2f9c95', '#8fd0b0', '#f2e3a6']}},
    pebbles: {tint: '#f0b429', frame: '#4a2c12', solid: {amounts: {pebbles: 12}, floor: 3}},
    facets: {tint: '#8a63c9', frame: '#2a1a4a', solid: {amounts: {facets: 14}, floor: 3, tilt: 'chance'}},
};
const forms = {flat: {}, bowl: {bent: 44}, wave: {bent: 30}, arch: {bent: 55}};
for (const [relief, {solid, ...colours}] of Object.entries(reliefs)) for (const [form, bend] of Object.entries(forms)) {
    const path = `public/voronoi/mix/${relief}-${form}.webp`;
    if (!wanted('mix', path)) continue;
    const patch = {shape: 'round', w: 180, h: 180, count: 52, even: 5, seed: 3, gap: 3.4, rim: 4, round: 40, ...colours};
    const found = await shoot('new', {patch, solid: {look: relief, high: 'level', climb: 0, mixed: 0.12, form, ...solid, ...bend}, look: [-1.15, 0.6]});
    const close = await sharp(Buffer.from(found.png, 'base64')).trim({threshold: 2}).toBuffer();
    await save(path, await sharp(close).resize(440, 330, {fit: 'contain', background: '#0000'}).webp({quality: 74, alphaQuality: 60}).toBuffer());
}
await browser.close();
server.close();
