"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  type ColorFormat,
  type ColorSwatch,
  DEFAULT_BASE_COLOR,
  DEFAULT_SHADE_STEPS,
  formatShadesCss,
  generateColorShades,
  MAX_SHADE_STEPS,
  MIN_SHADE_STEPS,
  resolvePickerHex,
} from "@/tools/color-shades";
import { CopyButton, ErrorMessage, errorText, Panel } from "./tool-controls";

function readShades(colorInput: string, stepsInput: string) {
  const steps =
    stepsInput.trim() === "" ? NaN : Number(stepsInput.trim());
  try {
    return { result: generateColorShades(colorInput, steps), error: "" };
  } catch (error) {
    return { result: null, error: errorText(error) };
  }
}

function SwatchGrid({
  title,
  prefix,
  swatches,
  format,
  copiedKey,
  onCopy,
}: {
  title: string;
  prefix: "+" | "-";
  swatches: ColorSwatch[];
  format: ColorFormat;
  copiedKey: string | null;
  onCopy: (key: string, value: string) => void;
}) {
  return (
    <section aria-label={title}>
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {swatches.map((swatch) => {
          const value = swatch[format];
          const key = `${title}-${swatch.percentage}`;
          const isCopied = copiedKey === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onCopy(key, value)}
              className="group flex min-h-18 flex-col justify-between rounded-md border p-2.5 text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: swatch.hex,
                color: swatch.textColor,
              }}
              aria-label={`Copy ${title.toLowerCase()} ${prefix}${swatch.percentage}%: ${value}`}
            >
              <span className="flex w-full items-center justify-between gap-1 text-xs font-medium">
                <span className="tabular-nums">
                  {prefix}
                  {swatch.percentage}%
                </span>
                {isCopied ? (
                  <Check className="size-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy
                    className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="mt-2 block font-mono text-xs font-medium break-all">
                {isCopied ? "Copied" : value}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function ColorShadesWorkspace() {
  const [colorInput, setColorInput] = useState(DEFAULT_BASE_COLOR);
  const [stepsInput, setStepsInput] = useState(String(DEFAULT_SHADE_STEPS));
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [copied, setCopied] = useState<{
    key: string;
    value: string;
    success: boolean;
  } | null>(null);

  const { result, error } = readShades(colorInput, stepsInput);
  const pickerHex = resolvePickerHex(colorInput) ?? DEFAULT_BASE_COLOR;
  const css = result ? formatShadesCss(result, format) : "";

  async function handleCopySwatch(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied({ key, value, success: true });
    } catch {
      setCopied({ key, value, success: false });
    }
  }

  return (
    <>
      <ErrorMessage error={error} />
      <div className="space-y-4">
        <Panel label="Color settings">
          <div className="panel-body space-y-3">
            <FieldGroup className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
              <Field>
                <FieldLabel htmlFor="shades-color">Base color</FieldLabel>
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Color picker"
                    type="color"
                    className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                    value={pickerHex}
                    onChange={(event) => {
                      setCopied(null);
                      setColorInput(event.target.value);
                    }}
                  />
                  <Input
                    id="shades-color"
                    className="font-mono"
                    value={colorInput}
                    placeholder="#80249d, 0000AE, rgb(128 36 157), rebeccapurple"
                    spellCheck={false}
                    autoCapitalize="none"
                    onChange={(event) => {
                      setCopied(null);
                      setColorInput(event.target.value);
                    }}
                  />
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="shades-steps">Steps</FieldLabel>
                <Input
                  id="shades-steps"
                  type="number"
                  min={MIN_SHADE_STEPS}
                  max={MAX_SHADE_STEPS}
                  step={1}
                  value={stepsInput}
                  onChange={(event) => {
                    setCopied(null);
                    setStepsInput(event.target.value);
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="shades-format">Copy format</FieldLabel>
                <NativeSelect
                  id="shades-format"
                  value={format}
                  onChange={(event) => {
                    setCopied(null);
                    setFormat(event.target.value as ColorFormat);
                  }}
                >
                  <NativeSelectOption value="hex">HEX</NativeSelectOption>
                  <NativeSelectOption value="rgb">RGB</NativeSelectOption>
                  <NativeSelectOption value="hsl">HSL</NativeSelectOption>
                </NativeSelect>
              </Field>
            </FieldGroup>
            <p className="muted text-xs">
              Supports a single opaque CSS color: HEX (with or without #), named
              colors, rgb(), hsl(), hwb(), lab(), lch(), oklab(), oklch(), and
              color(). Wide-gamut colors are clipped to sRGB; transparent colors
              and CSS functions like color-mix() are not supported.
            </p>
          </div>
        </Panel>

        <Panel
          label="Tints and shades"
          actions={<CopyButton text={css} label="Copy CSS" />}
        >
          {result ? (
            <div className="panel-body space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <span
                    className="size-10 shrink-0 rounded-md border"
                    style={{ backgroundColor: result.base.hex }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      Base color
                    </p>
                    <p className="font-mono text-sm font-semibold">
                      {result.base.hex}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                  <span>{result.base.rgb}</span>
                  <span>{result.base.hsl}</span>
                </div>
              </div>

              <SwatchGrid
                title="Tints"
                prefix="+"
                swatches={result.tints}
                format={format}
                copiedKey={copied?.success ? copied.key : null}
                onCopy={handleCopySwatch}
              />

              <SwatchGrid
                title="Shades"
                prefix="-"
                swatches={result.shades}
                format={format}
                copiedKey={copied?.success ? copied.key : null}
                onCopy={handleCopySwatch}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Tints mix toward white (#FFFFFF) and shades mix toward black
                  (#000000) in sRGB. Click any swatch to copy its value.
                </span>
                <span role="status" className="font-mono">
                  {copied
                    ? copied.success
                      ? `Copied ${copied.value}`
                      : "Clipboard unavailable. Use Copy CSS or select a value."
                    : ""}
                </span>
              </div>
            </div>
          ) : (
            <p className="panel-body text-sm text-muted-foreground">
              Enter a valid opaque base color and step count ({MIN_SHADE_STEPS}–
              {MAX_SHADE_STEPS}) to generate tints and shades.
            </p>
          )}
        </Panel>
      </div>
    </>
  );
}
