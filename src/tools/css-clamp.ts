export function generateClamp(startWidth: number, endWidth: number, startSize: number, endSize: number) {
  if (!Number.isFinite(startWidth) || !Number.isFinite(endWidth) || startWidth <= 0 || endWidth <= startWidth) {
    throw new Error("Enter a positive start width and a larger end width.");
  }
  if (!Number.isFinite(startSize) || !Number.isFinite(endSize)) {
    throw new Error("Enter a size for each viewport width.");
  }

  const slope = (endSize - startSize) / (endWidth - startWidth);
  const offset = startSize - slope * startWidth;
  const vw = slope * 100;
  if (!Number.isFinite(vw) || !Number.isFinite(offset)) {
    throw new Error("Use a wider viewport range or sizes closer together.");
  }

  const min = Math.min(startSize, endSize);
  const max = Math.max(startSize, endSize);
  const format = (value: number) => String(Number(value.toPrecision(12)));
  const unit = `${format(Math.abs(vw))}vw`;
  let preferred = `${format(offset)}px`;
  if (vw !== 0) {
    preferred = offset === 0
      ? `${vw < 0 ? "-" : ""}${unit}`
      : `${preferred} ${vw < 0 ? "-" : "+"} ${unit}`;
  }

  return {
    css: `clamp(${format(min)}px, ${preferred}, ${format(max)}px)`,
    atWidth: (width: number) => startSize + (endSize - startSize)
      * Math.max(0, Math.min(1, (width - startWidth) / (endWidth - startWidth))),
  };
}
