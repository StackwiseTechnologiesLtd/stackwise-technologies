/** Shared chart layout helpers for SWDS SVG components. */

export function barColumnWidth(totalWidth: number, count: number, gap: number): number {
  if (count <= 0) return 0;
  if (count === 1) return totalWidth;
  return (totalWidth - gap * (count - 1)) / count;
}

export function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, index));
}

export function valueScale(value: number, min: number, max: number, height: number): number {
  if (max <= min) return height / 2;
  return height - ((value - min) / (max - min)) * height;
}

export function seriesMinMax(series: number[][]): { min: number; max: number } {
  const flat = series.flat();
  if (flat.length === 0) return { min: 0, max: 1 };
  return { min: Math.min(...flat), max: Math.max(...flat) };
}