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

/** One path per cell. Each edge moves inwards by half the gap, and the corners are rounded. */
export function cells(seeds: Point[], gap: number): string[] {
    const disc: Point[] = Array.from({length: 60}, (_, i) => {
        const angle = (i / 60) * Math.PI * 2;
        return [middle + Math.cos(angle) * (195 - gap / 2), middle + Math.sin(angle) * (195 - gap / 2)];
    });
    return seeds.map((seed) => {
        let shape = disc;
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
