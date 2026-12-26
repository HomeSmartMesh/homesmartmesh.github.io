import {parse} from 'yaml';
import {z} from 'astro/zod';

/**
 * The chips and boards: one YAML file each in data/chips and data/boards. A field that is left out means that the
 * chip or board does not have it. `null` means that no source confirms it, and the pages say so.
 */
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const source = z.strictObject({name: z.string(), url: z.url(), read: z.iso.date()});
const text = z.string().nullable().optional();
const number = z.number().positive().nullable().optional();
const yes = z.literal(true).nullable().optional();

const familySchema = z.strictObject({
    id, maker: z.string(), title: z.string(), line: z.string(),
    /** A part whose page lists this family too. */
    page: id.optional(),
});
const chipSchema = z.strictObject({
    id, title: z.string(), family: id,
    /** Place in the table. It never changes with a filter. */
    order: z.number(),
    arch: z.enum(['Xtensa', 'RISC-V', 'Arm']), core: z.string(),
    /** Main cores only. A companion core is a text of its own. */
    cores: z.number().int(), mhz: z.number(), coremark: number, companion: text, fpu: yes, special: text,
    /** In KB. `sleepRam` stays on in deep sleep: KB, or `all`. */
    ram: z.number(), sleepRam: z.union([z.number(), z.literal('all')]).nullable().optional(), extraRam: text, flash: text,
    wifi: text, wifi5ghz: yes, bluetooth: text, bluetoothClassic: yes, thread: yes, ethernet: text,
    /** How many a program can use. ESP32 chips need further SPI ports for their own flash. */
    uart: text, spi: text, i2c: text, i2s: text, can: text,
    /** USB as a device. `usbSerial` is a port that can only program the chip and pass text. */
    usb: text, usbSerial: yes,
    pins: z.number(), analogIn: number, analogOut: number, touch: number, camera: text, motorPwm: yes,
    /** µA in the deepest sleep with a clock running, so that the chip wakes itself. */
    asleep: number,
    note: z.string().optional(), source,
});
const boardSchema = z.strictObject({
    id, title: z.string(), chip: id, order: z.number(), maker: z.string().optional(),
    /** Designed by the maintainer. */
    own: yes,
    display: z.strictObject({inch: z.number(), text: z.string(), touch: yes, epaper: yes}).optional(),
    /** Buttons that a program can use, so without reset. */
    buttons: number, light: text, camera: text, motion: text, air: text, sound: text, uwb: yes, infrared: yes,
    /** Inside, a charger for one that you add, a coin cell, a plug without a confirmed charger, or a 12 V pack. */
    power: z.enum(['battery', 'charger', 'coin', 'plug', 'pack']).nullable().optional(),
    /** Size of the battery in mAh. */
    battery: number,
    usb: text, memory: text, card: yes, more: z.array(z.string()).optional(),
    note: z.string().optional(),
    /** The project or part whose page has the pins of this board. Not needed if the board has its own. */
    pins: id.optional(),
    /** Own boards have none, because their project is the source. */
    source: source.optional(),
}).refine(({own, source}) => own || source, 'needs a source');
const extensionSchema = z.strictObject({title: z.string(), does: z.string(), connected: z.string().nullable(), part: id.optional(), project: id});

export type Family = z.infer<typeof familySchema>;
export type Chip = z.infer<typeof chipSchema>;
export type Board = z.infer<typeof boardSchema>;

function check<T>(schema: z.ZodType<T>, content: string, file: string): T {
    const result = schema.safeParse(parse(content));
    if (!result.success) throw new Error(`${file}\n${z.prettifyError(result.error)}`);
    return result.data;
}
function folder<T extends {id: string; order: number}>(schema: z.ZodType<T>, found: Record<string, string>): T[] {
    return Object.entries(found).map(([file, content]) => {
        const item = check(schema, content, file);
        if (!file.endsWith(`/${item.id}.yaml`)) throw new Error(`${file}: the id "${item.id}" and the file name differ.`);
        return item;
    }).sort((a, b) => a.order - b.order);
}
const lists = import.meta.glob<string>('/data/{families,extensions}.yaml', {query: '?raw', import: 'default', eager: true});

export const families = check(z.array(familySchema), lists['/data/families.yaml'], 'data/families.yaml');
export const chips = folder(chipSchema, import.meta.glob<string>('/data/chips/*.yaml', {query: '?raw', import: 'default', eager: true}));
export const boards = folder(boardSchema, import.meta.glob<string>('/data/boards/*.yaml', {query: '?raw', import: 'default', eager: true}));
/** Boards without a program of their own. */
export const extensions = check(z.array(extensionSchema), lists['/data/extensions.yaml'], 'data/extensions.yaml');

export const familyOf = (chip: Chip) => {
    const found = families.find(({id}) => id === chip.family);
    if (!found) throw new Error(`data/chips/${chip.id}.yaml: unknown family "${chip.family}".`);
    return found;
};
export const chipOf = (board: Board) => {
    const found = chips.find(({id}) => id === board.chip);
    if (!found) throw new Error(`data/boards/${board.id}.yaml: unknown chip "${board.chip}".`);
    return found;
};
chips.forEach(familyOf);
boards.forEach(chipOf);
export const boardsWith = (chip: Chip) => boards.filter((board) => board.chip === chip.id);
