export type Point = [number, number];
const size = 400;
const middle = size / 2;

/** Seeds in a disc. They stand closer near the edge, so the cells get smaller there. */
export function scatter(count: number, random = Math.random): Point[] {
    const seeds: Point[] = [];
    while (seeds.length < count) {
        // Of a few tries, take the one with the most room for its place.
        let best: Point = [middle, middle];
        let room = -1;
        for (let n = 0; n < 12; n++) {
            const far = Math.sqrt(random());
            const angle = random() * Math.PI * 2;
            const point: Point = [middle + Math.cos(angle) * far * 188, middle + Math.sin(angle) * far * 188];
            const near = Math.min(...seeds.map(([x, y]) => Math.hypot(x - point[0], y - point[1])), 400) / (1.5 - far);
            if (near > room) [best, room] = [point, near];
        }
        seeds.push(best);
    }
    return seeds;
}

/** Keeps the part of a polygon on the seed's side of a line, given by a point on it and its direction outwards. */
function cut(shape: Point[], [px, py]: Point, [nx, ny]: Point): Point[] {
    const side = ([x, y]: Point) => (x - px) * nx + (y - py) * ny;
    return shape.flatMap((from, i) => {
        const to = shape[(i + 1) % shape.length];
        const [a, b] = [side(from), side(to)];
        const kept: Point[] = a <= 0 ? [from] : [];
        if (a < 0 !== b < 0 && a !== b) kept.push([from[0] + ((to[0] - from[0]) * a) / (a - b), from[1] + ((to[1] - from[1]) * a) / (a - b)]);
        return kept;
    });
}

const disc = (gap: number): Point[] => Array.from({length: 60}, (_, i) => {
    const angle = (i / 60) * Math.PI * 2;
    return [middle + Math.cos(angle) * (195 - gap / 2), middle + Math.sin(angle) * (195 - gap / 2)];
});

/** One path per cell. Each edge moves inwards by half the gap, and the corners are rounded. The first `shown` seeds get a cell. */
export function cells(seeds: Point[], gap: number, area = disc(gap), shown = seeds.length): string[] {
    return seeds.slice(0, shown).map((seed) => {
        let shape = area;
        for (const other of seeds) {
            const [dx, dy] = [other[0] - seed[0], other[1] - seed[1]];
            const far = Math.hypot(dx, dy);
            if (!far) continue;
            const [nx, ny] = [dx / far, dy / far];
            shape = cut(shape, [seed[0] + nx * (far / 2 - gap / 2), seed[1] + ny * (far / 2 - gap / 2)], [nx, ny]);
            if (shape.length < 3) return '';
        }
        const half = (a: Point, b: Point) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
        return `M${half(shape.at(-1)!, shape[0])}` + shape.map((corner, i) =>
            `Q${corner[0].toFixed(1)} ${corner[1].toFixed(1)} ${half(corner, shape[(i + 1) % shape.length])}`).join('') + 'Z';
    });
}

const inside = ([x, y]: Point, outline: Point[]) => outline.reduce((is, [ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is;
}, false);

/** Cells that follow any outline, given by many points. Each seed has a hidden twin on the other side of the nearest edge. */
export function fill(outline: Point[], count: number, gap: number, random = Math.random): string[] {
    const [xs, ys] = [outline.map(([x]) => x), outline.map(([, y]) => y)];
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const nearest = ([x, y]: Point) => outline.reduce((best, point) =>
        Math.hypot(point[0] - x, point[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? point : best);
    const seeds: Point[] = [];
    while (seeds.length < count) {
        let best: Point | null = null;
        let room = -1;
        for (let n = 0; n < 40; n++) {
            const point: Point = [left + random() * (right - left), top + random() * (bottom - top)];
            if (!inside(point, outline)) continue;
            const [ex, ey] = nearest(point);
            const edge = Math.hypot(ex - point[0], ey - point[1]);
            // Smaller cells near the edge, but no seed right on it.
            const near = Math.min(...seeds.map(([x, y]) => Math.hypot(x - point[0], y - point[1])), 400) / (12 + Math.min(edge, 40));
            if (edge > gap && near > room) [best, room] = [point, near];
        }
        if (best) seeds.push(best);
    }
    const twins = seeds.map((seed): Point => {
        const [ex, ey] = nearest(seed);
        return [2 * ex - seed[0], 2 * ey - seed[1]];
    });
    const area: Point[] = [[left, top], [right, top], [right, bottom], [left, bottom]];
    return cells([...seeds, ...twins], gap, area, count);
}
