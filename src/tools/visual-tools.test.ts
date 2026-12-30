import assert from "node:assert/strict";
import { test } from "node:test";
import { formatShadesCss, generateColorShades } from "./color-shades.ts";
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

test("color shades generator produces accurate tints, shades, CSS output, and rejects invalid input", () => {
  const result = generateColorShades("#336699", 5);
  assert.equal(result.base.hex, "#336699");
  assert.equal(result.base.rgb, "rgb(51 102 153)");
  assert.equal(result.tints.length, 5);
  assert.equal(result.shades.length, 5);
  assert.equal(result.tints[0]?.percentage, 20);
  assert.equal(result.tints[4]?.hex, "#FFFFFF");
  assert.equal(result.shades[0]?.percentage, 20);
  assert.equal(result.shades[4]?.hex, "#000000");

  // Named colors and achromatic colors (gray has NaN hue in HSL)
  const gray = generateColorShades("gray", 2);
  assert.equal(gray.base.hex, "#808080");
  assert.equal(gray.base.hsl, "hsl(0 0% 50%)");
  assert.equal(gray.tints[0]?.hex, "#C0C0C0");
  assert.equal(gray.shades[0]?.hex, "#404040");

  const css = formatShadesCss(gray, "hex");
  assert.match(css, /--color-tint-100: #FFFFFF;/);
  assert.match(css, /--color-base: #808080;/);
  assert.match(css, /--color-shade-100: #000000;/);

  assert.throws(() => generateColorShades("not-a-color"), /valid color/);
  assert.throws(() => generateColorShades("#336699", 1), /steps/);
  assert.throws(() => generateColorShades("#336699", 25), /steps/);
});
