import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSrgbColor } from "./color.ts";
import {
  DEFAULT_SHADE_STEPS,
  formatShadesCss,
  generateColorShades,
  MAX_SHADE_STEPS,
  MIN_SHADE_STEPS,
  resolvePickerHex,
} from "./color-shades.ts";
import { analyzeContrast } from "./contrast.ts";
import { generateClamp } from "./css-clamp.ts";
import { describeSpecificity } from "./css-specificity.ts";
import { resizeDimensions } from "./image-conversion.ts";

test("fluid CSS preserves both endpoints and clamps outside the viewport range", () => {
  const increasing = generateClamp(400, 800, 16, 24);
  assert.equal(increasing.css, "clamp(16px, 8px + 2vw, 24px)");
  assert.deepEqual([320, 400, 600, 800, 960].map(increasing.atWidth), [16, 16, 20, 24, 24]);

  const decreasing = generateClamp(400, 800, 24, 16);
  assert.equal(decreasing.css, "clamp(16px, 32px - 2vw, 24px)");
  assert.deepEqual([320, 400, 600, 800, 960].map(decreasing.atWidth), [24, 24, 20, 16, 16]);
  assert.equal(generateClamp(400, 800, 0, 0).css, "clamp(0px, 0px, 0px)");
  assert.throws(() => generateClamp(400, 400, 16, 24), /larger end width/);
});

test("specificity identifies the most specific branches and handles multiline contributions", () => {
  const result = describeSpecificity("article:where(#page)\r\n:is(.active, #notice) :not(.hidden, [disabled])::before");
  assert.deepEqual(result.total, { A: 1, B: 1, C: 2 });
  assert.deepEqual(result.parts.map((part) => part.text), ["article", "#notice", ".hidden", "::before"]);
  assert.deepEqual(describeSpecificity("li:nth-child(2n of .featured, #other)").total, { A: 1, B: 1, C: 1 });
});

test("image output dimensions must be positive whole pixels", () => {
  assert.deepEqual(resizeDimensions("400", "225"), { width: 400, height: 225 });
  assert.equal(resizeDimensions("400.5", "225"), null);
  assert.equal(resizeDimensions("400", ""), null);
  assert.equal(resizeDimensions("0", "225"), null);
});

test("color shades generator produces accurate tints, shades, CSS output, and enforces opaque single-color input", () => {
  assert.equal(MIN_SHADE_STEPS, 2);
  assert.equal(MAX_SHADE_STEPS, 24);
  assert.equal(DEFAULT_SHADE_STEPS, 10);

  const defaultResult = generateColorShades("#336699");
  assert.equal(defaultResult.tints.length, DEFAULT_SHADE_STEPS);
  assert.equal(defaultResult.shades.length, DEFAULT_SHADE_STEPS);

  const result = generateColorShades("#336699", 5);
  assert.equal(result.base.hex, "#336699");
  assert.equal(result.base.rgb, "rgb(51 102 153)");
  assert.equal(result.tints.length, 5);
  assert.equal(result.shades.length, 5);
  assert.equal(result.tints[0]?.percentage, 20);
  assert.equal(result.tints[4]?.hex, "#FFFFFF");
  assert.equal(result.shades[0]?.percentage, 20);
  assert.equal(result.shades[4]?.hex, "#000000");

  // Hashless 3- and 6-digit hex inputs
  assert.equal(generateColorShades("0000AE", 2).base.hex, "#0000AE");
  assert.equal(generateColorShades("f0a", 2).base.hex, "#FF00AA");

  // Opaque explicit alpha and wide-gamut sRGB clipping
  assert.equal(generateColorShades("#ff0000ff", 2).base.hex, "#FF0000");
  assert.equal(generateColorShades("rgba(255, 0, 0, 1)", 2).base.hex, "#FF0000");
  assert.equal(generateColorShades("hsl(0 100% 50% / 100%)", 2).base.hex, "#FF0000");
  assert.equal(generateColorShades("color(display-p3 1 0 0)", 2).base.hex, "#FF0000");

  // Named colors and achromatic colors (gray has null hue in HSL)
  const gray = generateColorShades("gray", 2);
  assert.equal(gray.base.hex, "#808080");
  assert.equal(gray.base.hsl, "hsl(0 0% 50.2%)");
  assert.equal(gray.tints[0]?.hex, "#C0C0C0");
  assert.equal(gray.shades[0]?.hex, "#404040");

  const css = formatShadesCss(gray, "hex");
  assert.match(css, /--color-tint-100: #FFFFFF;/);
  assert.match(css, /--color-base: #808080;/);
  assert.match(css, /--color-shade-100: #000000;/);

  // Non-opaque inputs must be rejected rather than silently becoming opaque
  for (const translucent of [
    "rgba(255, 0, 0, 0)",
    "#ff000080",
    "transparent",
    "rgb(255 0 0 / 50%)",
    "rgb(255 0 0 / none)",
  ]) {
    assert.throws(() => generateColorShades(translucent), /opaque/i);
  }

  // Unsupported CSS functions, invalid strings, and batch lists are rejected
  assert.throws(() => generateColorShades("color-mix(in srgb, red, blue)"), /color-mix/);
  assert.throws(() => generateColorShades("0000AE FF0000"), /single valid CSS color/);
  assert.throws(() => generateColorShades("not-a-color"), /valid CSS color/);
  assert.throws(() => generateColorShades("#336699", MIN_SHADE_STEPS - 1), /2 to 24/);
  assert.throws(() => generateColorShades("#336699", MAX_SHADE_STEPS + 1), /2 to 24/);
  assert.throws(() => generateColorShades("#336699", NaN), /2 to 24/);
  assert.throws(() => generateColorShades("#336699", 4.5), /2 to 24/);
});

test("color shades HSL serialization, WCAG contrast, and picker derivation stay consistent", () => {
  // HSL precision: #010005 at 50% shade is #010003 and must not round to black in HSL
  const dark = generateColorShades("#010005", 2);
  const darkShade = dark.shades[0]!;
  assert.equal(darkShade.hex, "#010003");
  assert.notEqual(darkShade.hsl, "hsl(252 100% 0%)");
  assert.equal(
    parseSrgbColor(darkShade.hsl).toString({ format: "hex", collapse: false }).toUpperCase(),
    darkShade.hex,
  );
  const darkHslCss = formatShadesCss(dark, "hsl");
  assert.ok(darkHslCss.includes(`--color-shade-50: ${darkShade.hsl};`));

  // Every serialized format round-trips to the exact displayed swatch HEX
  for (const palette of [dark, generateColorShades("#80249d", 7), generateColorShades("gray", 2)]) {
    for (const swatch of [palette.base, ...palette.tints, ...palette.shades]) {
      assert.equal(
        parseSrgbColor(swatch.rgb).toString({ format: "hex", collapse: false }).toUpperCase(),
        swatch.hex,
      );
      assert.equal(
        parseSrgbColor(swatch.hsl).toString({ format: "hex", collapse: false }).toUpperCase(),
        swatch.hex,
      );
    }
  }

  // Contrast regression: #EAEAEA 50% shade (#757575) passes WCAG AA (>= 4.5:1) at full opacity
  const neutral = generateColorShades("#EAEAEA", 2);
  const midShade = neutral.shades[0]!;
  assert.equal(midShade.hex, "#757575");
  assert.equal(midShade.textColor, "#FFFFFF");
  assert.ok(analyzeContrast(midShade.textColor, midShade.hex).ratio >= 4.5);

  // Picker hex derives independently of step validation and rejects non-opaque inputs
  assert.throws(() => generateColorShades("red", NaN), /steps/);
  assert.equal(resolvePickerHex("red"), "#ff0000");
  assert.equal(resolvePickerHex("0000AE"), "#0000ae");
  assert.equal(resolvePickerHex("f0a"), "#ff00aa");
  assert.equal(resolvePickerHex("rgba(255, 0, 0, 0)"), null);
  assert.equal(resolvePickerHex("transparent"), null);
  assert.equal(resolvePickerHex("color-mix(in srgb, red, blue)"), null);
});
