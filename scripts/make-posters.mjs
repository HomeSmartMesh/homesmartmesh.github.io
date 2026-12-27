// Takes the still picture of each 3D model from the viewer itself, so that nothing jumps when the 3D view starts.
// Runs after make-models.mjs and a build, see `npm run models`. Needs Chrome or Chromium: set CHROME if it is not found.
import {mkdirSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {preview} from 'astro';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import config from '../astro.config.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const only = process.argv.slice(2);
const server = await preview({root, server: {port: 4327}, logLevel: 'error'});
const browser = await chromium.launch({
    ...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({viewport: {width: 1400, height: 1200}, reducedMotion: 'reduce'});
for (const file of readdirSync(join(root, 'data/models'))) {
    const project = file.replace('.yaml', '');
    if (only.length && !only.includes(project)) continue;
    await page.goto(`http://localhost:${server.port}${config.base}projects/${project}/`);
    for (const id of await page.locator('[data-model]').evaluateAll((all) => all.map((one) => one.dataset.model))) {
        const model = page.locator(`[data-model="${id}"]`);
        await model.locator('.stage').evaluate((stage) => Object.assign(stage.style, {width: '1200px', height: '900px', position: 'fixed', inset: '0 auto auto 0', margin: 0, background: 'none'}));
        await model.locator('.open').click();
        await model.locator('canvas').waitFor();
        const url = await model.locator('canvas').evaluate((canvas) => new Promise((done) => requestAnimationFrame(() => {
            // A key that turns it back and forth asks for a fresh picture, which is read in the same step.
            for (const key of ['ArrowLeft', 'ArrowRight']) canvas.dispatchEvent(new KeyboardEvent('keydown', {key}));
            requestAnimationFrame(() => done(canvas.toDataURL('image/png')));
        })));
        const path = join(root, 'public/models', project, `${id}.webp`);
        mkdirSync(dirname(path), {recursive: true});
        const picture = await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(1200, 900).webp({quality: 82}).toBuffer();
        writeFileSync(path, picture);
        console.log(`${project}/${id}: picture, ${Math.round(picture.length / 1024)} KB`);
        await model.locator('.stage').evaluate((stage) => { stage.style.cssText = ''; });
    }
}
await browser.close();
await server.stop();
