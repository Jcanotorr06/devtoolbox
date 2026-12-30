import Color from "colorjs.io";
import { clampUnit, parseSrgbColor } from "./color.ts";

export type ColorFormat = "hex" | "rgb" | "hsl";

export type ColorSwatch = {
  percentage: number;
  hex: string;
  rgb: string;
  hsl: string;
  textColor: string;
};

export type ColorShadesResult = {
  base: ColorSwatch;
  tints: ColorSwatch[];
  shades: ColorSwatch[];
};

export const DEFAULT_BASE_COLOR = "#80249d";
export const MIN_SHADE_STEPS = 2;
export const MAX_SHADE_STEPS = 24;
export const DEFAULT_SHADE_STEPS = 10;

const INVALID_COLOR_MESSAGE =
  "Enter a single valid CSS color, such as #80249d, 0000AE, rgb(128 36 157), hsl(286 63% 38%), or rebeccapurple. Dynamic CSS functions like color-mix() are not supported.";
const OPAQUE_COLOR_MESSAGE =
  "Transparent and semi-transparent colors are not supported. Enter a fully opaque color (alpha 100%).";

const WHITE = new Color("srgb", [1, 1, 1]);
const BLACK = new Color("srgb", [0, 0, 0]);

function formatHslNumber(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  const rounded = Number(value.toFixed(2));
  return rounded === 0 ? 0 : rounded;
}

function quantizeSrgb(channels: [number, number, number]): {
  red: number;
  green: number;
  blue: number;
  color: Color;
} {
  const red = Math.round(clampUnit(channels[0]) * 255);
  const green = Math.round(clampUnit(channels[1]) * 255);
  const blue = Math.round(clampUnit(channels[2]) * 255);
  return {
    red,
    green,
    blue,
    color: new Color("srgb", [red / 255, green / 255, blue / 255]),
  };
}

function parseOpaqueBaseColor(input: string): Color {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error(INVALID_COLOR_MESSAGE);
  }

  let srgb: Color;
  try {
    srgb = parseSrgbColor(trimmed);
  } catch {
    throw new Error(INVALID_COLOR_MESSAGE);
  }

  if (srgb.alpha < 1) {
    throw new Error(OPAQUE_COLOR_MESSAGE);
  }

  return srgb;
}

export function resolvePickerHex(input: string): string | null {
  try {
    const srgb = parseOpaqueBaseColor(input);
    const { color } = quantizeSrgb([
      clampUnit(srgb.coords[0]),
      clampUnit(srgb.coords[1]),
      clampUnit(srgb.coords[2]),
    ]);
    return color.toString({ format: "hex", collapse: false }).toLowerCase();
  } catch {
    return null;
  }
}

function toSwatch(
  channels: [number, number, number],
  percentage: number,
): ColorSwatch {
  const { red, green, blue, color } = quantizeSrgb(channels);
  const hex = color.toString({ format: "hex", collapse: false }).toUpperCase();
  const [rawHue, rawSaturation, rawLightness] = color.to("hsl").coords;
  const roundedHue = formatHslNumber(rawHue);
  const hue = roundedHue >= 360 ? 0 : roundedHue;
  const saturation = formatHslNumber(rawSaturation);
  const lightness = formatHslNumber(rawLightness);
  const textColor =
    color.contrastWCAG21(WHITE) >= color.contrastWCAG21(BLACK)
      ? "#FFFFFF"
      : "#000000";

  return {
    percentage,
    hex,
    rgb: `rgb(${red} ${green} ${blue})`,
    hsl: `hsl(${hue} ${saturation}% ${lightness}%)`,
    textColor,
  };
}

export function generateColorShades(
  input: string,
  steps = DEFAULT_SHADE_STEPS,
): ColorShadesResult {
  if (
    !Number.isInteger(steps) ||
    steps < MIN_SHADE_STEPS ||
    steps > MAX_SHADE_STEPS
  ) {
    throw new Error(
      `Enter a whole number of steps from ${MIN_SHADE_STEPS} to ${MAX_SHADE_STEPS}.`,
    );
  }

  const srgb = parseOpaqueBaseColor(input);
  const baseChannels: [number, number, number] = [
    clampUnit(srgb.coords[0]),
    clampUnit(srgb.coords[1]),
    clampUnit(srgb.coords[2]),
  ];

  const base = toSwatch(baseChannels, 0);
  const tints: ColorSwatch[] = [];
  const shades: ColorSwatch[] = [];

  for (let step = 1; step <= steps; step++) {
    const factor = step / steps;
    const percentage = Number((factor * 100).toFixed(1));
    tints.push(
      toSwatch(
        [
          baseChannels[0] + (1 - baseChannels[0]) * factor,
          baseChannels[1] + (1 - baseChannels[1]) * factor,
          baseChannels[2] + (1 - baseChannels[2]) * factor,
        ],
        percentage,
      ),
    );
    shades.push(
      toSwatch(
        [
          baseChannels[0] * (1 - factor),
          baseChannels[1] * (1 - factor),
          baseChannels[2] * (1 - factor),
        ],
        percentage,
      ),
    );
  }

  return { base, tints, shades };
}

export function formatShadesCss(
  result: ColorShadesResult,
  format: ColorFormat = "hex",
): string {
  const token = (percentage: number) => String(percentage).replace(".", "-");
  const lines = [
    ...[...result.tints]
      .reverse()
      .map(
        (swatch) =>
          `  --color-tint-${token(swatch.percentage)}: ${swatch[format]};`,
      ),
    `  --color-base: ${result.base[format]};`,
    ...result.shades.map(
      (swatch) =>
        `  --color-shade-${token(swatch.percentage)}: ${swatch[format]};`,
    ),
  ];
  return `:root {\n${lines.join("\n")}\n}`;
}
