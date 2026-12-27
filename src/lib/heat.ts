/**
 * A small model of one heated room, for the home automation page. All numbers describe an invented room of 20 m² in
 * winter, not the real home. The rules that act on it are the real ones: heat.py and radiator_health.py in
 * HomeSmartMesh/home-automation. Times are in minutes, temperatures in °C, power in W.
 */
export interface Room { air: number; walls: number; metal: number; sensed: number; valve: number; kwh: number; lost: number }
export interface Point { t: number; air: number; metal: number; valve: number; kwh: number; open: boolean }

const model = {
    /** What the air with light things, the walls and the radiator with its water can store, in J/K. */
    air: 180e3, walls: 4e6, metal: 32e3,
    toWalls: 200, outside: 14, wallsOutside: 8, window: 170,
    /** Water from the boiler, and how much heat the fully open valve lets in, in W/K. */
    water: 55, inflow: 120,
    /** Rated at 50 K above the room, with the usual exponent for radiators. */
    rated: 1800, exponent: 1.3,
    /** The valve goes from closed to fully open over this many degrees, and feels the air with a delay. */
    band: 2, delay: 5,
};
export const target = 21;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const given = ({metal, air}: Room) => model.rated * (Math.max(0, metal - air) / 50) ** model.exponent;

/** One step of a few seconds. `valve` overrules the regulation: 0 is off, a leak is anything above. */
export function step(room: Room, {open, outside, valve}: {open: boolean; outside: number; valve?: number}, minutes = 0.1): Room {
    const seconds = minutes * 60;
    const wanted = valve ?? clamp(0.35 + (target - room.sensed) / model.band);
    // The motor needs about a minute for its whole way.
    const position = room.valve + clamp(wanted - room.valve, -minutes, minutes);
    const into = position * model.inflow * Math.max(0, model.water - room.metal);
    const heat = given(room);
    const lost = open ? model.window * (room.air - outside) : 0;
    const walls = model.toWalls * (room.air - room.walls);
    return {
        air: room.air + (heat - walls - lost - model.outside * (room.air - outside)) * seconds / model.air,
        walls: room.walls + (walls - model.wallsOutside * (room.walls - outside)) * seconds / model.walls,
        metal: room.metal + (into - heat) * seconds / model.metal,
        sensed: room.sensed + (room.air - room.sensed) * minutes / model.delay,
        valve: position,
        kwh: room.kwh + heat * seconds / 3.6e6,
        lost,
    };
}
/** Heat from the radiator into the room at this moment. */
export const warmth = given;

/** The room after a long quiet time. */
export function settled(outside: number, valve?: number): Room {
    let room: Room = {air: 20.5, walls: 20, metal: 35, sensed: 20.5, valve: 0.35, kwh: 0, lost: 0};
    for (let t = 0; t < 60 * 72; t += 0.25) room = step(room, {open: false, outside, valve}, 0.25);
    return {...room, kwh: 0};
}
export const point = (t: number, {air, metal, valve, kwh}: Room, open: boolean): Point => ({t, air, metal, valve, kwh, open});

/** The same airing twice: with a contact that switches the valve off, and with a valve that is alone. */
export function airing(outside: number, from: number, to: number, end: number) {
    const start = settled(outside);
    return [true, false].map((contact) => {
        let room = start;
        const points = [point(0, room, false)];
        for (let i = 1; i <= end * 10; i++) {
            const open = i > from * 10 && i <= to * 10;
            room = step(room, {open, outside, valve: contact && open ? 0 : undefined});
            if (i % 10 === 0) points.push(point(i / 10, room, open));
        }
        return points;
    });
}

/** The numbers of radiator_health.py. */
export const rules = {excess: 5, slow: 45, rise: 1.5, within: 11, report: 5};
/**
 * The valve reports closed, but from minute 30 on it lets some water through. A sensor on the metal reports every five
 * minutes, and the two real rules look at it. Nobody touched the valve for hours, as the fast rule asks.
 */
export function leaking(leak: number, end = 180) {
    // In the evening the target went down. The radiator is cold, the walls are still warm.
    let room: Room = {air: 20, walls: 20.4, metal: 20.2, sensed: 20, valve: 0, kwh: 0, lost: 0};
    const points = [point(0, room, false)];
    const reports: [number, number][] = [];
    let since: number | undefined, alarm: {t: number; rule: 'fast' | 'slow'} | undefined;
    for (let i = 1; i <= end * 10; i++) {
        const t = i / 10;
        room = step(room, {open: false, outside: 2, valve: t > 30 ? leak : 0});
        if (i % 10 === 0) points.push(point(t, room, false));
        if (i % (rules.report * 10)) continue;
        reports.push([t, room.metal]);
        if (room.metal - room.air < rules.excess) { since = undefined; continue; }
        since ??= t;
        const lowest = Math.min(...reports.filter(([at]) => t - at <= rules.within).map(([, metal]) => metal));
        if (!alarm && room.metal - lowest >= rules.rise) alarm = {t, rule: 'fast'};
        if (!alarm && t - since >= rules.slow) alarm = {t, rule: 'slow'};
    }
    return {points, alarm};
}

/** The line of a curve in a box of 1000 by 1000 that is stretched to its place. */
export const curve = (points: [number, number][], [left, right, low, high]: [number, number, number, number]) =>
    'M' + points.map(([x, y]) => `${((x - left) / (right - left) * 1000).toFixed(1)} ${(1000 - (y - low) / (high - low) * 1000).toFixed(1)}`).join('L');
