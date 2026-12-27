/** A small Simple Mesh network to play with. Tags only send, repeaters send again, dongles are repeaters at a computer. */
export type Kind = 'tag' | 'repeater' | 'dongle';
export const nodes: {id: number; kind: Kind; x: number; y: number}[] = [
    {id: 73, kind: 'tag', x: 52, y: 56}, {id: 41, kind: 'tag', x: 46, y: 258}, {id: 42, kind: 'tag', x: 330, y: 48},
    {id: 43, kind: 'tag', x: 594, y: 262}, {id: 44, kind: 'tag', x: 316, y: 452}, {id: 45, kind: 'tag', x: 594, y: 456},
    {id: 74, kind: 'repeater', x: 176, y: 146}, {id: 75, kind: 'repeater', x: 326, y: 254}, {id: 76, kind: 'repeater', x: 462, y: 366},
    {id: 78, kind: 'dongle', x: 498, y: 124}, {id: 79, kind: 'dongle', x: 158, y: 398},
];
/** Who hears whom. */
export const links = [
    [73, 74], [41, 74], [41, 79], [42, 74], [42, 78], [43, 78], [43, 76], [44, 79], [44, 75], [44, 76], [45, 76],
    [74, 75], [74, 79], [75, 78], [75, 79], [75, 76], [76, 78],
];
export const near = (id: number) => links.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));
export const kindOf = (id: number) => nodes.find((node) => node.id === id)!.kind;

interface Sent { id: number; counter: number; way: number[] }
/** Like the firmware: whoever hears a message lowers its counter by one and sends it again, until the counter is at zero. */
export function flood(from: number, counter: number, off: Set<number>) {
    const rounds: Sent[][] = [];
    const heard = new Map<number, number[]>();
    let now: Sent[] = [{id: from, counter, way: [from]}];
    while (now.length) {
        rounds.push(now);
        const next: Sent[] = [];
        for (const {id, counter, way} of now) for (const other of near(id)) {
            if (kindOf(other) === 'tag' || off.has(other)) continue;
            if (kindOf(other) === 'dongle' && !heard.has(other)) heard.set(other, [...way, other]);
            if (counter > 0) next.push({id: other, counter: counter - 1, way: [...way, other]});
        }
        now = next;
    }
    return {rounds, heard, sent: rounds.flat().length};
}
