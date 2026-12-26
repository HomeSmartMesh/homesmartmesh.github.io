import type {Board, Chip} from './catalog';

/**
 * What the pages and the filters in the browser share: how a value is written, and which chip or board fits a choice.
 * Values are undefined for "does not have it" and null for "not confirmed".
 */
export type Item = Chip | Board;
export type View = 'chips' | 'boards';
type Value = string | number | null | undefined | false;
type Answer = boolean | null;

export const kb = (size: number) => size >= 1024 ? `${size / 1024} MB` : `${size} KB`;
/** One list in one cell: only its first item starts with a capital. */
export const phrase = (items: Value[]) => items.filter(Boolean)
    .map((item, i) => i && !/^[A-Z]{2}/.test(`${item}`) ? `${item}`[0].toLowerCase() + `${item}`.slice(1) : item).join(', ');
const known = (value: unknown): Answer => value === null ? null : !!value;
const contains = (value: string | null | undefined, word: RegExp): Answer => value === null ? null : word.test(value ?? '');

export const radiosOf = (chip: Chip): string[] => [
    chip.wifi && (chip.wifi5ghz ? 'Wi-Fi 6, 2.4 + 5 GHz' : chip.wifi.split(',')[0]),
    chip.bluetooth && (chip.bluetoothClassic ? 'Bluetooth + Classic' : 'Bluetooth'),
    chip.thread && 'Thread',
].filter((radio): radio is string => !!radio);

const powers = {battery: 'Battery inside', charger: 'Charger for a battery', coin: 'Coin cell', plug: 'Battery plug', pack: '12 V battery pack'};
export const powerOf = ({power, battery}: Board) => power === null ? null : !power ? 'USB or 3.3 V' : battery ? `${powers[power]}, ${battery} mAh` : powers[power];
export const lightsOf = ({buttons, light}: Board) => buttons === null && light === null ? null
    : phrase([buttons && `${buttons} ${buttons > 1 ? 'buttons' : 'button'}`, light]);
export const sensesOf = (board: Board) => phrase([
    board.camera && 'Camera', board.air && 'Air and light', board.motion && 'Motion', board.uwb && 'Distance by radio', board.sound,
]);
export const displayOf = ({display}: Board) => display && display.text + (display.touch ? ', touch' : '');

/** The slider and the bars share one scale: 16 KB to 8 MB, and each step to the right doubles. */
export const scale = {min: 4, max: 13, ticks: [32, 128, 512, 2048]};
export const place = (size: number) => (Math.log2(size) - scale.min) / (scale.max - scale.min) * 100;
export const steps = {
    ram: [0, 20, 32, 48, 64, 128, 192, 256, 320, 384, 400, 512, 768, 1024, 2048, 4096, 6144],
    pins: [0, 20, 25, 30, 35, 40, 45, 50, 55, 60],
    asleep: [0, 20, 12, 10, 5, 2],
    inch: [0, .4, 1, 1.2, 2, 3, 4],
};
export type Limit = keyof typeof steps;

/** One choice in a drop-down. `lacks` says what a chip or board is missing. */
interface Wish<T> { id: string; title: string; fits: (item: T) => Answer; lacks: string }
/** In an `any` group one choice is enough, in the others all of them count. */
interface Group<T> { title?: string; any?: (item: T) => string; wishes: Wish<T>[] }
interface Drop<T> { id: string; title: string; groups: Group<T>[] }
interface Preset { title: string; on: string[]; limits?: Partial<Record<Limit, number>> }
export interface Choice { on: Set<string>; limits: Record<Limit, number> }
export interface Filter<T> {
    drops: Drop<T>[];
    presets: Preset[];
    limits: {id: Limit; title: string; say: (value: number) => string; misses: (item: T, value: number) => string | null | undefined}[];
}

const wish = <T>(id: string, title: string, fits: Wish<T>['fits'], lacks = ''): Wish<T> => ({id, title, fits, lacks});
const radios = [
    wish<Chip>('wifi', 'Wi-Fi', (c) => known(c.wifi), 'no Wi-Fi'),
    wish<Chip>('wifi-5ghz', '5 GHz Wi-Fi', (c) => known(c.wifi5ghz), 'no 5 GHz Wi-Fi'),
    wish<Chip>('bluetooth', 'Bluetooth LE', (c) => known(c.bluetooth), 'no Bluetooth'),
    wish<Chip>('classic', 'Bluetooth Classic', (c) => known(c.bluetoothClassic), 'no Bluetooth Classic'),
    wish<Chip>('thread', 'Thread, Zigbee', (c) => known(c.thread), 'no Thread or Zigbee'),
];

export const chipFilter: Filter<Chip> = {
    drops: [
        {id: 'core', title: 'Core', groups: [
            {title: 'Type', any: (c) => `${c.arch} core`, wishes: [
                wish('xtensa', 'Xtensa', (c) => c.arch === 'Xtensa'), wish('risc-v', 'RISC-V', (c) => c.arch === 'RISC-V'), wish('arm', 'Arm', (c) => c.arch === 'Arm'),
            ]},
            {title: 'Main cores', any: (c) => c.cores === 1 ? 'only one main core' : 'two main cores', wishes: [
                wish('one-core', 'One', (c) => c.cores === 1), wish('two-cores', 'Two', (c) => c.cores === 2),
            ]},
            {title: 'Also', wishes: [
                wish('companion', 'Companion core', (c) => known(c.companion), 'no companion core'),
                wish('fpu', 'Decimal unit (FPU)', (c) => known(c.fpu), 'no FPU'),
                wish('extra-ram', 'Extra RAM possible', (c) => known(c.extraRam), 'no extra RAM'),
            ]},
        ]},
        {id: 'radio', title: 'Radio', groups: [{wishes: radios}]},
        {id: 'peripherals', title: 'Peripherals', groups: [{wishes: [
            wish('usb', 'USB device', (c) => known(c.usb), 'no USB device'),
            wish('camera', 'Camera input', (c) => known(c.camera), 'no camera input'),
            wish('touch', 'Touch pins', (c) => known(c.touch), 'no touch pins'),
            wish('motor', 'Motor PWM', (c) => known(c.motorPwm), 'no motor PWM'),
            wish('can', 'CAN bus', (c) => known(c.can), 'no CAN'),
            wish('ethernet', 'Ethernet', (c) => known(c.ethernet), 'no Ethernet'),
            wish('analog-out', 'Analog out', (c) => known(c.analogOut), 'no analog out'),
        ]}]},
    ],
    limits: [
        {id: 'ram', title: 'RAM', say: (v) => `at least ${kb(v)}`, misses: (c, v) => c.ram < v ? `only ${kb(c.ram)} RAM` : undefined},
        {id: 'pins', title: 'Pins', say: (v) => `at least ${v}`, misses: (c, v) => c.pins < v ? `only ${c.pins} pins` : undefined},
        {id: 'asleep', title: 'Asleep', say: (v) => `at most ${v} µA`, misses: (c, v) => c.asleep == null ? null : c.asleep > v ? `${c.asleep} µA asleep` : undefined},
    ],
    presets: [
        {title: 'Battery sensor for Thread', on: ['thread'], limits: {asleep: 10}},
        {title: 'Touch display with Wi-Fi', on: ['wifi', 'extra-ram', 'two-cores'], limits: {ram: 320}},
        {title: 'Camera', on: ['wifi', 'camera', 'extra-ram']},
        {title: 'Motors and dimmers', on: ['motor']},
        {title: 'USB gadget with Bluetooth', on: ['bluetooth', 'usb']},
    ],
};

export const boardFilter = (chips: Chip[]): Filter<Board> => {
    const chip = new Map(chips.map((one) => [one.id, one]));
    return {
        drops: [
            {id: 'chip', title: 'Chip', groups: [{any: () => 'another chip', wishes: chips.map((c) => wish(c.id, c.title, (b: Board) => b.chip === c.id))}]},
            {id: 'radio', title: 'Radio', groups: [{wishes: [
                ...radios.filter(({id}) => id !== 'wifi-5ghz').map(({fits, ...rest}) => ({...rest, fits: (b: Board) => fits(chip.get(b.chip)!)})),
                wish('uwb', 'Ultra-wideband', (b) => known(b.uwb), 'no ultra-wideband'),
            ]}]},
            {id: 'display', title: 'Display', groups: [{wishes: [
                wish('display', 'Any display', (b) => !!b.display, 'no display'),
                wish('touchscreen', 'Touch', (b) => !!b.display?.touch, 'no touch'),
                wish('e-paper', 'E-paper', (b) => !!b.display?.epaper, 'no e-paper'),
            ]}]},
            {id: 'features', title: 'Features', groups: [{wishes: [
                wish('buttons', 'Buttons', (b) => known(b.buttons), 'no buttons'),
                wish('colour-light', 'Colour light', (b) => contains(b.light, /Colour/), 'no colour light'),
                wish('camera', 'Camera', (b) => known(b.camera), 'no camera'),
                wish('motion', 'Motion sensor', (b) => known(b.motion), 'no motion sensor'),
                wish('air', 'Air and light sensors', (b) => known(b.air), 'no air sensors'),
                wish('microphone', 'Microphone', (b) => contains(b.sound, /Microphone/), 'no microphone'),
                wish('card', 'Memory card', (b) => known(b.card), 'no memory card'),
                wish('infrared', 'Infrared sender', (b) => known(b.infrared), 'no infrared'),
            ]}]},
            {id: 'power', title: 'Power', groups: [{any: (b) => b.power ? powers[b.power].replace(/^[A-Z]/, (first) => first.toLowerCase()) : 'no battery', wishes:
                (['battery', 'charger', 'coin', 'plug'] as const).map((kind) => wish(kind, powers[kind], (b: Board) => b.power === null ? null : b.power === kind))}]},
        ],
        limits: [{id: 'inch', title: 'Display size', say: (v) => `at least ${v} inch`, misses: ({display}, v) => !display ? 'no display' : display.inch < v ? `only ${display.inch} inch` : undefined}],
        presets: [
            {title: 'With a display', on: ['display']},
            {title: 'Touch screen', on: ['touchscreen']},
            {title: 'Runs without a cable', on: ['battery', 'charger', 'coin']},
            {title: 'Measures the room', on: ['air']},
            {title: 'Camera', on: ['camera']},
        ],
    };
};

export interface Verdict { misses: string[]; open: string[]; state: 'fit' | 'near' | 'open' | 'no' }
/** Near means that only one of at least three wishes is missing. Often the best answer is to give that one up. */
export function judge<T>({drops, limits}: Filter<T>, item: T, choice: Choice): Verdict {
    const misses = new Set<string>(), open: string[] = [];
    let asked = 0;
    for (const drop of drops) for (const {any, wishes} of drop.groups) {
        const chosen = wishes.filter(({id}) => choice.on.has(id));
        if (!chosen.length) continue;
        asked += any ? 1 : chosen.length;
        if (any) {
            const answers = chosen.map(({fits}) => fits(item));
            if (!answers.includes(true)) answers.includes(null) ? open.push(drop.title.toLowerCase()) : misses.add(any(item));
        } else for (const {fits, title, lacks} of chosen) {
            const answer = fits(item);
            if (answer === null) open.push(title.toLowerCase());
            else if (!answer) misses.add(lacks);
        }
    }
    for (const limit of limits) {
        const value = choice.limits[limit.id];
        if (!value) continue;
        asked++;
        const miss = limit.misses(item, value);
        if (miss === null) open.push(limit.id === 'asleep' ? 'sleep current' : limit.title.toLowerCase());
        else if (miss) misses.add(miss);
    }
    const state = misses.size > 1 || misses.size && asked < 3 ? 'no' : misses.size ? 'near' : open.length ? 'open' : 'fit';
    return {misses: [...misses], open, state};
}

/** The blocks of the diagrams, and the rows of a comparison. A block is always in the same place, also when it is missing. */
type Zone<T> = {title: string; blocks: [string, (item: T) => Value][]};
const ok = (value: true | null | undefined, word = 'Yes') => value && word;
export const asleepOf = ({asleep}: Chip) => asleep ? `${asleep} µA, with its clock running` : null;
export const chipZones: Zone<Chip>[] = [
    {title: 'Thinks', blocks: [['Main core', (c) => `${c.cores} × ${c.core}, ${c.mhz} MHz`], ['Companion core', (c) => c.companion], ['Decimal unit (FPU)', (c) => ok(c.fpu)], ['Special', (c) => c.special]]},
    {title: 'Remembers', blocks: [['RAM', (c) => kb(c.ram)], ['RAM that stays on asleep', (c) => c.sleepRam === 'all' ? 'All of it, if wanted' : c.sleepRam && kb(c.sleepRam)], ['Extra RAM', (c) => c.extraRam], ['Flash for the program', (c) => c.flash]]},
    {title: 'Radio', blocks: [['Wi-Fi', (c) => c.wifi], ['Bluetooth', (c) => c.bluetooth], ['Thread, Zigbee', (c) => ok(c.thread)], ['Ethernet', (c) => c.ethernet]]},
    {title: 'Talks to parts', blocks: [['Serial (UART)', (c) => c.uart], ['SPI', (c) => c.spi], ['I²C', (c) => c.i2c], ['Sound (I²S)', (c) => c.i2s], ['CAN', (c) => c.can], ['USB', (c) => c.usb === undefined && c.usbSerial ? 'Only for programming and serial' : c.usb]]},
    {title: 'Pins', blocks: [['Pins to use', (c) => c.pins], ['Analog in', (c) => c.analogIn && `${c.analogIn} channels`], ['Analog out', (c) => c.analogOut && `${c.analogOut} channels`], ['Touch', (c) => c.touch && `${c.touch} pins`], ['Camera', (c) => c.camera], ['Motor PWM', (c) => ok(c.motorPwm)]]},
];
export const boardZones: Zone<Board>[] = [
    {title: 'Shows', blocks: [['Display', (b) => b.display?.text], ['Touch', (b) => ok(b.display?.touch)], ['Light', (b) => b.light]]},
    {title: 'Notices', blocks: [['Buttons', (b) => b.buttons], ['Camera', (b) => b.camera], ['Motion', (b) => b.motion], ['Air and light', (b) => b.air]]},
    {title: 'Sound and radio', blocks: [['Sound', (b) => b.sound], ['Ultra-wideband', (b) => ok(b.uwb)], ['Infrared', (b) => ok(b.infrared, 'Sender')]]},
    {title: 'Power', blocks: [['Battery', (b) => b.power === undefined ? undefined : powerOf(b)], ['USB plug', (b) => b.usb]]},
    {title: 'Memory', blocks: [['Added to the chip', (b) => b.memory], ['Memory card', (b) => ok(b.card)]]},
];
export const chipRows = (): Zone<Chip>['blocks'] => [...chipZones.flatMap(({blocks}) => blocks), ['Asleep', asleepOf], ['Speed (CoreMark)', (c) => c.coremark]];
export const boardRows = (chips: Chip[]): Zone<Board>['blocks'] => {
    const chip = (board: Board) => chips.find(({id}) => id === board.chip)!;
    return [['Chip', (b) => chip(b).title], ['RAM of the chip', (b) => kb(chip(b).ram)], ['Radio of the chip', (b) => radiosOf(chip(b)).join(', ')], ...boardZones.flatMap(({blocks}) => blocks)];
};
export const say = (value: Value) => value === null ? 'Not confirmed' : value ? `${value}` : 'None';
export const blockClass = (value: Value) => value === null ? 'open' : value ? '' : 'gone';

/** The closest other chips, worked out from the same facts: what each one adds, and what it loses. */
export function relatives(chip: Chip, all: Chip[], makerOf: (chip: Chip) => string) {
    const traits: [string, (c: Chip) => boolean, number][] = [
        ['Wi-Fi', (c) => !!c.wifi, 3], ['5 GHz Wi-Fi', (c) => !!c.wifi5ghz, 1], ['Bluetooth', (c) => !!c.bluetooth, 3], ['Thread and Zigbee', (c) => !!c.thread, 2],
        ['extra RAM', (c) => !!c.extraRam, 2], ['a companion core', (c) => !!c.companion, 1], ['a second main core', (c) => c.cores > 1, 2], ['a USB device', (c) => !!c.usb, 2],
        ['a camera input', (c) => !!c.camera, 2], ['touch pins', (c) => !!c.touch, 1], ['an FPU', (c) => !!c.fpu, 1], ['motor PWM', (c) => !!c.motorPwm, 1], ['CAN', (c) => !!c.can, 1],
    ];
    return all.filter((other) => other !== chip).map((other) => {
        const different = traits.filter(([, has]) => has(other) !== has(chip));
        const score = different.reduce((sum, [, , weight]) => sum + weight, 0) + Math.abs(Math.log2(other.ram / chip.ram))
            + (other.family === chip.family ? 0 : 1) + (makerOf(other) === makerOf(chip) ? 0 : 2);
        return {
            chip: other, score,
            adds: different.filter(([, has]) => has(other)).map(([name]) => name),
            loses: different.filter(([, has]) => has(chip)).map(([name]) => name),
        };
    }).sort((a, b) => a.score - b.score).slice(0, 3);
}
