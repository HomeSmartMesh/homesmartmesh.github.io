/**
 * How many projects share the wall decides the size of each tile, so that no row has a gap.
 * Used when building the page and again in the browser when a filter changes the number.
 */
export function wall(count: number): string[] {
    const sizes: string[] = [];
    if (count === 4) sizes.push('lead tall', 'side', 'side', 'side');
    for (let row = 0; sizes.length < count; row++) {
        const left = count - sizes.length;
        if (left === 1) sizes.push(count === 1 ? 'full' : 'wide');
        else if (left === 2) sizes.push(...Array(2).fill(count === 2 ? 'half' : 'pair'));
        else if (row % 2) sizes.push('third', 'third', 'third');
        else sizes.push(row % 4 ? 'lead right' : 'lead', 'side', 'side');
    }
    // On a phone the small tiles stand in pairs. A last one without a partner takes the whole row.
    const small = sizes.flatMap((size, i) => (/side|third|pair/.test(size) ? [i] : []));
    if (small.length % 2) sizes[small.at(-1)!] += ' alone';
    return sizes;
}
