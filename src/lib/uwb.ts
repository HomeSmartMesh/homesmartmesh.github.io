/** The arithmetic behind the Indoor Positioning page. The browser and the build use the same functions. */

/** Metres per nanosecond, the value of the firmware. */
export const light = 0.299702547;
export type Spot = [x: number, y: number];
export const between = ([a, b]: Spot, [c, d]: Spot) => Math.hypot(a - c, b - d);

// ---------- Two-way ranging, as in mesh_twr.cpp of sdk-uwb-zephyr ----------

/** The later firmware answers after 1000 "UWB microseconds", each 512 / 499.2 µs. */
export const planned = 1000 * 512 / 499.2 * 1000;
/** The first firmware, measured with the logic analyser. */
export const first = {answer: 6_195_000, final: 3_644_000};

/** Waits in nanoseconds. `ppm` says how much faster the clock of module B runs than the clock of module A. */
export function ranging(metres: number, ppm: number, waits = {answer: planned, final: planned}) {
    const flight = metres / light;
    const b = 1 + ppm / 1e6;
    const roundA = waits.answer + 2 * flight, waitA = waits.final;
    const waitB = waits.answer * b, roundB = (waits.final + 2 * flight) * b;
    return {
        flight, roundA, waitA, waitB, roundB,
        /** From two messages: the round trip minus the wait, halved. */
        two: (roundA - waitB) / 2 * light,
        /** From three messages: the formula of the firmware. */
        three: (roundA * roundB - waitA * waitB) / (roundA + roundB + waitA + waitB) * light,
    };
}

// ---------- A pulse in a room with walls ----------

export const hall = {width: 6, height: 4.4};
/** The carrier of channel 5 in GHz. It decides whether two echoes add up or cancel. */
const carrier = 6.4896;
export interface Way { from: Spot; metres: number; strength: number; phase: number }

/** Direct way and echoes over one or two walls. Each echo seems to come from a mirror image of the sender. */
export function ways(sender: Spot, receiver: Spot, blocked = false): Way[] {
    const {width, height} = hall;
    const across = [[sender[0], 0], [-sender[0], 1], [2 * width - sender[0], 1], [2 * width + sender[0], 2], [sender[0] - 2 * width, 2]];
    const along = [[sender[1], 0], [-sender[1], 1], [2 * height - sender[1], 1], [2 * height + sender[1], 2], [sender[1] - 2 * height, 2]];
    return across.flatMap(([x, i]) => along.flatMap(([y, j]): Way[] => {
        const walls = i + j;
        if (walls > 2) return [];
        const metres = Math.max(.2, between([x, y], receiver));
        return [{from: [x, y], metres, strength: .6 ** walls / metres * (walls || !blocked ? 1 : .06), phase: Math.PI * walls - 2 * Math.PI * metres / light * carrier}];
    })).sort((a, b) => a.metres - b.metres);
}

/** How wide a pulse is, in ns at half its height, for a bandwidth in MHz. */
export const width = (bandwidth: number) => 1000 / bandwidth;

/** Strength at the receiver after some nanoseconds. */
export function strength(all: Way[], bandwidth: number, time: number) {
    const spread = width(bandwidth) / 2 / Math.sqrt(Math.LN2);
    let [re, im] = [0, 0];
    for (const {metres, strength, phase} of all) {
        const height = strength * Math.exp(-(((time - metres / light) / spread) ** 2));
        re += height * Math.cos(phase);
        im += height * Math.sin(phase);
    }
    return Math.hypot(re, im);
}

/** The arrival a receiver would report: the rising side of the first peak that stands out, corrected by half a pulse. */
export function arrival(all: Way[], bandwidth: number) {
    const step = .05;
    const from = -1.5 * width(bandwidth) - 5;
    const line = Array.from({length: Math.ceil((90 - from + 1.5 * width(bandwidth)) / step)}, (_, i) => strength(all, bandwidth, from + i * step));
    const limit = Math.max(...line) * .25;
    const top = line.findIndex((value, i) => i > 0 && value > limit && value >= line[i - 1] && value > (line[i + 1] ?? 0));
    let half = top;
    while (half > 0 && line[half] > line[top] / 2) half--;
    const rise = from + (half + (line[top] / 2 - line[half]) / (line[half + 1] - line[half])) * step;
    return {rise, metres: (rise + width(bandwidth) / 2) * light};
}

// ---------- From distances to a position ----------

/** The place whose distances fit best (least squares, Gauss-Newton), searched from `start`. */
export function locate(anchors: Spot[], distances: number[], start: Spot): Spot {
    let [x, y] = start;
    for (let round = 0; round < 40; round++) {
        let [xx, xy, yy, gx, gy] = [1e-6, 0, 1e-6, 0, 0];
        anchors.forEach(([ax, ay], i) => {
            const far = Math.max(1e-6, Math.hypot(x - ax, y - ay));
            const [ux, uy] = [(x - ax) / far, (y - ay) / far];
            const off = far - distances[i];
            xx += ux * ux; xy += ux * uy; yy += uy * uy; gx += ux * off; gy += uy * off;
        });
        const det = xx * yy - xy * xy;
        if (Math.abs(det) < 1e-9) break;
        let [dx, dy] = [(yy * gx - xy * gy) / det, (xx * gy - xy * gx) / det];
        // Long steps are shortened, so that a bad angle between the anchors does not throw the search far away.
        const long = Math.hypot(dx, dy);
        if (long > .5) [dx, dy] = [dx / long * .5, dy / long * .5];
        x -= dx; y -= dy;
        if (long < 1e-5) break;
    }
    return [x, y];
}

/** The real test of July 2021: four anchors on a square of 1.5 m, the tag in the middle. Distances in metres. */
export const test = {
    anchors: [[1.5, 1.5], [0, 1.5], [0, 0], [1.5, 0]] as Spot[],
    tape: [1.01, 1.01, 1.05, 1.04],
    radio: [[1.065, 1.093, 1.069], [1.004, .947, 1.008], [1.21, 1.219, 1.196], [1.187, 1.177, 1.154]],
};
export const median = (list: number[]) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];
