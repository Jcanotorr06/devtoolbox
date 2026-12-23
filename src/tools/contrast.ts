import Color from "colorjs.io";

function readColor(input: string, label: string) {
  try {
    const color = new Color(input.trim()).to("srgb");
    color.toGamut({ method: "clip", space: "srgb" });
    return color;
  } catch {
    throw new Error(`Enter a valid ${label} color, such as #123456 or rgb(18 52 86).`);
  }
}

function composite(color: Color, backdrop: Color) {
  const alpha = Math.min(1, Math.max(0, color.alpha));
  function blend(channel: 0 | 1 | 2) {
    return (color.coords[channel] ?? 0) * alpha + (backdrop.coords[channel] ?? 0) * (1 - alpha);
  }
  return new Color("srgb", [blend(0), blend(1), blend(2)], 1);
}

export function analyzeContrast(text: string, background: string) {
  const surface = composite(readColor(background, "background"), new Color("srgb", [1, 1, 1]));
  const ink = composite(readColor(text, "text"), surface);
  return {
    ratio: ink.contrastWCAG21(surface),
    textColor: ink.toString({ precision: 7 }),
    backgroundColor: surface.toString({ precision: 7 }),
  };
}
