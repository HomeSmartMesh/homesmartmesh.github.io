/** Thread SensorTag: measured averages in µA, seconds awake for one message, and mAh of a new CR2032 on paper. */
export const sleep = 3.19, awake = 125, message = 1.7, cell = 220;

/** A slider from 0 to 100 that goes from 5 seconds to 10 minutes. */
export function every(value: number) {
    const seconds = 5 * 120 ** (value / 100);
    return seconds < 60 ? Math.round(seconds / 5) * 5 : Math.round(seconds / 30) * 30;
}
export const say = (seconds: number) => seconds < 60 ? `${seconds} seconds` : seconds === 60 ? '1 minute' : `${seconds / 60} minutes`;
export function battery(seconds: number) {
    const current = (awake * message + sleep * (seconds - message)) / seconds;
    return {current: current.toFixed(1), years: (cell * 1000 / current / 24 / 365).toFixed(1)};
}
