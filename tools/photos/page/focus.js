/**
 * CSS object-position, in percent, that brings the focus point as close to the middle of a crop as the
 * photo allows. Ratios are width divided by height.
 */
export function focusPosition([x, y], photoRatio, cropRatio) {
  const along = (focus, size) => {
    const hidden = size - 1; // How much longer the photo is than the crop, in crop lengths.
    if (hidden <= 0.0001) return 50;
    return Math.min(1, Math.max(0, (focus * size - 0.5) / hidden)) * 100;
  };
  const horizontal = along(x, Math.max(1, photoRatio / cropRatio));
  const vertical = along(y, Math.max(1, cropRatio / photoRatio));
  return `${horizontal.toFixed(1)}% ${vertical.toFixed(1)}%`;
}
