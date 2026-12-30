import Color from "colorjs.io";

const BARE_HEX = /^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeColorInput(input: string): string {
  const trimmed = input.trim();
  return BARE_HEX.test(trimmed) ? `#${trimmed}` : trimmed;
}

export function clampUnit(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function parseSrgbColor(input: string): Color {
  const normalized = normalizeColorInput(input);
  const srgb = new Color(normalized).to("srgb");
  srgb.toGamut({ method: "clip", space: "srgb" });
  srgb.coords = [
    clampUnit(srgb.coords[0]),
    clampUnit(srgb.coords[1]),
    clampUnit(srgb.coords[2]),
  ];
  srgb.alpha = clampUnit(srgb.alpha);
  return srgb;
}
