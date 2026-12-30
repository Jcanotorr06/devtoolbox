import Color from "colorjs.io";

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

const WHITE = new Color("srgb", [1, 1, 1]);
const BLACK = new Color("srgb", [0, 0, 0]);

function clampChannel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function toSwatch(
  channels: [number, number, number],
  percentage: number,
): ColorSwatch {
  const clamped: [number, number, number] = [
    clampChannel(channels[0]),
    clampChannel(channels[1]),
    clampChannel(channels[2]),
  ];
  const color = new Color("srgb", clamped);
  const hex = color.toString({ format: "hex", collapse: false }).toUpperCase();
  const [red, green, blue] = clamped.map((channel) =>
    Math.round(channel * 255),
  ) as [number, number, number];
  const hslCoords = color.to("hsl").coords;
  const hue = Math.round(Number.isFinite(hslCoords[0]) ? hslCoords[0]! : 0);
  const saturation = Math.round(
    Number.isFinite(hslCoords[1]) ? hslCoords[1]! : 0,
  );
  const lightness = Math.round(
    Number.isFinite(hslCoords[2]) ? hslCoords[2]! : 0,
  );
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
  steps = 10,
): ColorShadesResult {
  if (!Number.isInteger(steps) || steps < 2 || steps > 24) {
    throw new Error("Enter a whole number of steps from 2 to 24.");
  }

  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error(
      "Enter a valid color, such as #80249d or rgb(128 36 157).",
    );
  }

  let srgb: Color;
  try {
    srgb = new Color(trimmed).to("srgb");
    srgb.toGamut({ method: "clip", space: "srgb" });
  } catch {
    throw new Error(
      "Enter a valid color, such as #80249d or rgb(128 36 157).",
    );
  }

  const baseChannels: [number, number, number] = [
    clampChannel(srgb.coords[0] ?? 0),
    clampChannel(srgb.coords[1] ?? 0),
    clampChannel(srgb.coords[2] ?? 0),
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
