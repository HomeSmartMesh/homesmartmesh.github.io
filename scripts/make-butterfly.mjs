// Makes the butterfly of the Voronoi page as a design of the Voronoi editor: the link that opens it there, and the
// same drawing for the page. Needs a clone of https://github.com/WebSVG/voronoi:
//   node scripts/make-butterfly.mjs <folder of the clone>
import {writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const folder = process.argv[2];
if (!folder) throw new Error('Give the folder of a clone of WebSVG/voronoi');
const load = (path) => import(pathToFileURL(join(resolve(folder), path)));
const {check, colour, toLink, fromLink, work, frameColour} = await load('app/design.js');
const {area, inside, random, ringPath, toPath} = await load('engine/index.js');

/** Fewer points for the link: leaves out those that move the line by less than `most`. */
const fewer = (line, most) => {
    const [a, b] = [line[0], line.at(-1)];
    const off = ([x, y]) => {
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
    };
    const far = line.reduce((best, point, i) => off(point) > off(line[best]) ? i : best, 0);
    return off(line[far]) > most ? [...fewer(line.slice(0, far + 1), most).slice(0, -1), ...fewer(line.slice(far), most)] : [a, b];
};
const thin = (ring) => fewer([...ring, ring[0]], .4).slice(0, -1);

// The right half, with the body at x = 0. A start, then two handles and an end for each curve.
const along = ([start, ...rest], steps = 60) => Array.from({length: rest.length / 3}, (_, n) => {
    const [a, b, c, d] = [n ? rest[n * 3 - 1] : start, ...rest.slice(n * 3, n * 3 + 3)];
    return Array.from({length: steps}, (_, k) => {
        const t = k / steps;
        return [0, 1].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i]);
    });
}).flat();
const upper = along([[12, -8], [40, -110], [150, -195], [232, -172], [275, -155], [250, -60], [200, -12], [150, 22], [60, 14], [12, -8]]);
const lower = along([[12, 8], [60, 26], [150, 22], [184, 52], [216, 90], [180, 172], [130, 186], [88, 190], [50, 110], [12, 8]]);
const feeler = [[1.5, -49], [6, -71], [15, -91], [28, -107], [43, -119], [46, -116], [32, -103], [19.5, -88], [11, -69], [6.5, -47]];
const side = [[0, -46], [6, -43], [9, -35], [9, 10], [7, 50], [4, 78], [0, 90]];
const mirror = (ring) => ring.map(([x, y]) => [-x, y]).reverse();
const body = [...side, ...mirror(side).slice(1, -1)];

const box = [upper, lower].flat();
const right = Math.max(...box.map(([x]) => x));
const [top, bottom] = [Math.min(...box.map(([, y]) => y)), Math.max(...box.map(([, y]) => y))];
const round = (v, k) => Math.round(v * k) / k;
const unit = (k) => ([x, y]) => [round((x + right) / (2 * right), k), round((y - top) / (bottom - top), k)];

/** Cell centres in one wing: far from each other, and closer together near the edge. */
function scatter(outline, count, next) {
    const xs = outline.map(([x]) => x), ys = outline.map(([, y]) => y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const dense = outline.flatMap((a, i) => [0, .25, .5, .75].map((t) => a.map((v, k) => v + (outline[(i + 1) % outline.length][k] - v) * t)));
    const gap = (p, others) => Math.min(400, ...others.map(([x, y]) => Math.hypot(x - p[0], y - p[1])));
    const seeds = [];
    while (seeds.length < count) {
        let best = null, room = -1;
        for (let n = 0; n < 60; n++) {
            const p = [x0 + next() * (x1 - x0), y0 + next() * (y1 - y0)];
            if (!inside(p, [outline])) continue;
            const edge = gap(p, dense), near = gap(p, seeds) / (14 + Math.min(edge, 40));
            if (edge > 7 && near > room) [best, room] = [p, near];
        }
        if (best) seeds.push(best);
    }
    return seeds;
}
const next = random(7);
const half = [...scatter(upper, 60, next), ...scatter(lower, 36, next)].map(unit(1000));
const pts = [...half, ...half.map(([u, v]) => [round(1 - u, 1000), v])];
const rings = [thin(upper), mirror(thin(upper)), thin(lower), mirror(thin(lower)), body, feeler, mirror(feeler)]
    .map((ring) => ring.map(unit(10000))).map((ring) => area(ring) < 0 ? ring.reverse() : ring);

// Orange wings above, yellow ones below: `parts` gives each ring its colour.
const [orange, yellow] = ['#f08a3c', '#ffc83d'];
const whole = check({
    w: 200, h: round(200 * (bottom - top) / (2 * right), 10), lock: true, shape: 'custom', custom: {name: 'Butterfly', rings},
    look: 'pieces', gap: 1.8, rim: 1.4, round: 60, palette: [orange, yellow], parts: [0, 0, 1, 1, 0, 0, 0], frame: '#1f120c', pts, edited: true
});
if (!whole.parts) throw new Error('This clone of the editor has no colours for the parts of an outline yet, update it');
// An editor from before that ignores `parts` and spreads the two colours by `mix`, here from top to bottom with some chance.
// The chance depends on the number `colours` and on the order of the cells, so look for the two that give the same picture there.
function likeBefore(design) {
    const of = colour(design);
    for (let from = 0; from < pts.length; from++) {
        const order = pts.map((_, i) => (i + from) % pts.length);
        const turned = {...design, pts: order.map((i) => design.pts[i]), mix: 'fish'};
        for (let colours = 0; colours < 3e5; colours++) {
            const before = colour({...turned, parts: null, colours});
            if (order.every((old, i) => before(i) === of(old))) return {...turned, colours};
        }
    }
    throw new Error('Nothing gives the same colours in an older editor');
}
const design = likeBefore(whole);
const link = toLink(design);
if (!link) throw new Error('The design is too large for a link');
const opened = fromLink(link); // what the visitor gets, so the page shows exactly that
const {region, cells} = work(opened);
const of = colour(opened);
const short = (path) => path.replace(/\d+\.\d+/g, (v) => String(round(+v, 100)));
writeFileSync(new URL('../data/voronoi-butterfly.json', import.meta.url), JSON.stringify({
    link: `https://voronoi-editor.web.app/#d=${link}`,
    size: [opened.w, opened.h],
    frame: frameColour(opened),
    outline: short(region.map((ring) => ringPath(ring)).join('')),
    // Only the right half, one path for each colour. The page mirrors it.
    cells: [orange, yellow].map((fill) => ({fill, d: short(cells.filter((cell) => opened.pts[cell.i][0] > .5 && of(cell.i) === fill).flatMap((cell) => cell.paths.map((path) => toPath(path))).join(''))}))
}, null, 1) + '\n');
console.log(`${cells.length} of ${pts.length} cells, link of ${link.length} characters`);
