/**
 * How many projects share the wall decides the size of each tile, so that no row has a gap.
 * Used when building the page and again in the browser when a filter changes the number.
 */
export function wall(count: number): string[] {
    if (count === 1) return ['full'];
    if (count === 2) return ['half', 'half'];
    if (count === 4) return ['lead tall', 'side', 'side', 'side'];
    const rest = Math.max(0, count - 3);
    const over = rest % 3;
    return Array.from({length: count}, (_, i) => {
        if (i === 0) return 'lead';
        if (i < 3) return 'side';
        if (count - i > over) return 'third';
        return over === 1 ? 'wide' : 'pair';
    });
}
