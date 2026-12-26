/** Brightness of eight bulbs from the left end, the middle and the right end of the curve, all from 0 to 1. */
export const curve = (left: number, middle: number, right: number) =>
    Array.from({length: 8}, (_, i) => {
        const at = (i / 7) * 2;
        return at <= 1 ? left + (middle - left) * at : middle + (right - middle) * (at - 1);
    });

/** One half wave of the mains, 10 ms long. The bulb gets only its last part, and never quite nothing or all of it. */
export function litWave(brightness: number, width: number, height: number): string {
    const start = 1 - (0.15 + brightness * 0.75);
    const points = Array.from({length: 25}, (_, i) => {
        const t = start + ((1 - start) * i) / 24;
        return `${(t * width).toFixed(1)},${(height - Math.sin(Math.PI * t) * height).toFixed(1)}`;
    });
    return `M${(start * width).toFixed(1)},${height}L${points.join('L')}Z`;
}
