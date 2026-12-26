// Draws the pinouts of bought boards into public/schematics. Run it after a change here: node scripts/draw-pinouts.mjs
// A pin is "name" or "name|what else it does". The order is the one on the real board, seen as `view` says.
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const boards = {
    'esp32-c3-supermini': {
        title: 'ESP32-C3 SuperMini', view: 'Seen from the side with the chip', usb: 'top',
        left: ['5', '6', '7', '8|Blue LED, start pin', '9|BOOT button, start pin', '10', '20|Serial RX', '21|Serial TX'],
        right: ['5V', 'G', '3V3', '4|Analog', '3|Analog', '2|Analog, start pin', '1|Analog', '0|Analog'],
    },
    'm5-atom-lite': {
        title: 'M5 Atom Lite', view: 'Seen from below', square: true,
        left: ['3V3', 'G22', 'G19', 'G23', 'G33|Analog'],
        right: ['', 'G21', 'G25|Analog out', '5V', 'G'],
        bottom: ['G', '5V', 'G26', 'G32'], port: 'Grove port',
    },
    'ttgo-t-display': {
        title: 'TTGO T-Display', view: 'Seen from the display side', usb: 'bottom', screen: true, buttons: ['GPIO0', 'GPIO35'],
        left: ['G', 'G', '21|I²C SDA', '22|I²C SCL', '17', '2|Start pin', '15|Start pin', '13', '12|Start pin', 'G', 'G', '3V'],
        right: ['3V', '36|Input only', '37|Input only', '38|Input only', '39|Input only', '32|Analog', '33|Analog', '25|Analog out', '26|Analog out', '27', 'G', '5V'],
    },
    'firebeetle-esp32': {
        title: 'FireBeetle ESP32', view: 'Seen from the side with the chip', usb: 'bottom', battery: true,
        left: ['3|D0, serial RX', '1|D1, serial TX', '25|D2', '26|D3', '27|D4', '9|D5, flash chip', '10|D6, flash chip', '13|D7', '5|D8, start pin', '2|D9, blue LED, start pin',
            '6|Flash chip', '7|Flash chip', '8|Flash chip', '11|Flash chip', 'GND', 'AREF', '3V3', 'VCC'],
        right: ['36|A0, input only', '39|A1, input only', '34|A2, input only', '35|A3, input only', '15|A4, start pin', 'NC|Not connected', '0|Start pin', '18|SPI SCK', '23|SPI MOSI', '19|SPI MISO',
            '21|I²C SDA', '22|I²C SCL', '14|BCLK', '12|MCLK, start pin', '4|DO', '16|DI', '17|LRCK', 'RST|Reset'],
    },
};

const text = (x, y, size, fill, words, anchor = 'start', weight = 400) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${words}</text>`;
const colour = (name) => /^(5V|3V3?|VCC|AREF)$/.test(name) ? '#b3261e' : /^(G|GND)$/.test(name) ? '#131516' : name === 'NC' ? '#6b7174' : '#1b5fae';

for (const [id, {title, view, left, right, bottom, port, usb, screen, square, battery, buttons}] of Object.entries(boards)) {
    const step = 34, wide = square ? 260 : 240, x = 330, top = 110;
    const tall = Math.max(left.length, right.length) * step + (square ? 90 : usb === 'bottom' ? 100 : 50);
    const width = x * 2 + wide, height = top + tall + (bottom ? 130 : 50);
    const first = top + (square ? 60 : usb === 'top' ? 40 : 36);
    const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui, 'Segoe UI', sans-serif">`,
        `<title>Pins of the ${title}</title>`, `<rect width="${width}" height="${height}" fill="#fff"/>`,
        text(width / 2, 38, 24, '#131516', title, 'middle', 600), text(width / 2, 62, 15, '#565b5e', view, 'middle'),
        `<rect x="${x}" y="${top}" width="${wide}" height="${tall}" rx="12" fill="#22303a"/>`];
    const middle = x + wide / 2;
    if (usb) {
        const y = usb === 'top' ? top - 12 : top + tall - 34, at = battery ? middle + 45 : middle;
        out.push(`<rect x="${at - 38}" y="${y}" width="76" height="46" rx="8" fill="#c4c9cc"/>`, text(at, y + 29, 15, '#131516', 'USB', 'middle', 600));
        if (battery) out.push(`<rect x="${middle - 85}" y="${y - 6}" width="76" height="52" rx="4" fill="#e9ecea"/>`, text(middle - 47, y + 25, 15, '#131516', 'Battery', 'middle', 600));
        if (buttons) buttons.forEach((name, i) => out.push(`<circle cx="${middle + (i ? 80 : -80)}" cy="${y + 2}" r="13" fill="#c4c9cc"/>`, text(middle + (i ? 80 : -80), top + tall + 24, 15, '#131516', name, 'middle', 600)));
    }
    if (screen) out.push(`<rect x="${middle - 72}" y="${first - 14}" width="144" height="${left.length * step - 10}" fill="#05080a"/>`, text(middle, first + left.length * step / 2, 15, '#c4c9cc', 'Display', 'middle'));
    const pin = (entry, i, side) => {
        if (!entry) return;
        const [name, role] = entry.split('|'), y = first + i * step, sign = side === 'left' ? -1 : 1;
        const edge = side === 'left' ? x : x + wide, chip = side === 'left' ? edge - 70 : edge + 14;
        out.push(`<circle cx="${edge - sign * 16}" cy="${y}" r="7" fill="#d9b36a"/>`, `<path d="M${edge - sign * 9} ${y}H${edge + sign * 14}" stroke="#8a9094" stroke-width="2"/>`,
            `<rect x="${chip}" y="${y - 13}" width="56" height="26" rx="4" fill="${colour(name)}"/>`, text(chip + 28, y + 6, 16, '#fff', name, 'middle', 600));
        if (role) out.push(text(edge + sign * 82, y + 5, 15, '#3c4245', role, side === 'left' ? 'end' : 'start'));
    };
    left.forEach((entry, i) => pin(entry, i, 'left'));
    right.forEach((entry, i) => pin(entry, i, 'right'));
    if (bottom) {
        const y = top + tall;
        out.push(`<rect x="${middle - 92}" y="${y - 40}" width="184" height="52" rx="4" fill="#e9ecea"/>`, text(middle, y - 14, 15, '#131516', port, 'middle', 600));
        bottom.forEach((name, i) => { const at = middle + (i - 1.5) * 64;
            out.push(`<path d="M${middle + (i - 1.5) * 44} ${y + 12}L${at} ${y + 34}" stroke="#8a9094" stroke-width="2"/>`, `<rect x="${at - 28}" y="${y + 34}" width="56" height="26" rx="4" fill="${colour(name)}"/>`, text(at, y + 53, 16, '#fff', name, 'middle', 600)); });
    }
    writeFileSync(fileURLToPath(new URL(`../public/schematics/${id}.svg`, import.meta.url)), [...out, '</svg>', ''].join('\n'));
    console.log(id, width, height);
}
