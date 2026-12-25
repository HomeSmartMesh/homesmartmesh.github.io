/** File name of one size of a photo. A turned photo gets other names, so no cache shows the old one. */
export function pictureName({ hash, rotate }, width) {
  return `${hash}${rotate ? `-r${rotate}` : ""}-${width}.webp`;
}
