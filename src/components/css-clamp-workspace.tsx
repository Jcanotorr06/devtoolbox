"use client";

import { useState } from "react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { generateClamp } from "@/tools/css-clamp";
import { CopyButton, ErrorMessage, errorText, Panel } from "./tool-controls";

const fields = [
  { id: "startWidth", label: "Start viewport (px)" },
  { id: "endWidth", label: "End viewport (px)" },
  { id: "startSize", label: "Size at start (px)" },
  { id: "endSize", label: "Size at end (px)" },
] as const;

const defaults = { startWidth: "360", endWidth: "1200", startSize: "18", endSize: "44" };

function readClamp(values: typeof defaults, property: string) {
  const number = (field: keyof typeof values) => values[field] === "" ? NaN : Number(values[field]);
  const startSize = number("startSize");
  const endSize = number("endSize");
  try {
    if (property === "font-size" && (startSize < 0 || endSize < 0)) {
      throw new Error("Font sizes must be zero or greater.");
    }
    return { result: generateClamp(number("startWidth"), number("endWidth"), startSize, endSize), error: "" };
  } catch (error) {
    return { result: null, error: errorText(error) };
  }
}

export default function CssClampWorkspace() {
  const [values, setValues] = useState(defaults);
  const [property, setProperty] = useState("font-size");
  const [previewPosition, setPreviewPosition] = useState(500);
  const { result, error } = readClamp(values, property);
  const previewEnd = Math.min(Number.MAX_VALUE, Math.max(640, Number(values.endWidth) * 1.25));
  const viewport = result ? Math.round(previewPosition / 1000 * previewEnd) : 0;
  const size = result ? result.atWidth(viewport) : 0;
  const previewSize = property === "font-size" ? Math.min(size, 112) : Math.max(-28, Math.min(size, 150));
  const css = result ? `${property}: ${result.css};` : "";

  return (
    <>
      <ErrorMessage error={error} />
      <div className="panel-grid items-start">
        <Panel label="Viewport and size">
          <FieldGroup className="panel-body">
            <Field>
              <FieldLabel htmlFor="clamp-property">CSS property</FieldLabel>
              <NativeSelect id="clamp-property" value={property} onChange={(event) => setProperty(event.target.value)}>
                <NativeSelectOption value="font-size">Font size</NativeSelectOption>
                <NativeSelectOption value="margin-inline-start">Spacing (start margin)</NativeSelectOption>
              </NativeSelect>
            </Field>
            <div className="field-row">
              {fields.map(({ id, label }) => (
                <Field key={id}>
                  <FieldLabel htmlFor={`clamp-${id}`}>{label}</FieldLabel>
                  <Input id={`clamp-${id}`} type="number" step="any" value={values[id]} onChange={(event) => setValues({ ...values, [id]: event.target.value })} />
                </Field>
              ))}
            </div>
          </FieldGroup>
        </Panel>
        <Panel label="CSS and preview" actions={<CopyButton text={css} label="Copy CSS" />}>
          {result ? (
            <>
              <pre className="border-b bg-editor px-4 py-3 font-mono text-sm wrap-anywhere whitespace-pre-wrap">{css}</pre>
              <div className="panel-body space-y-3">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <label htmlFor="clamp-viewport" className="font-medium">Preview viewport</label>
                  <span className="font-mono">{viewport} px</span>
                </div>
                <input id="clamp-viewport" className="block w-full accent-primary" type="range" min={0} max={1000} value={previewPosition} aria-valuetext={`${viewport} pixels`} onChange={(event) => setPreviewPosition(Number(event.target.value))} />
                <div className="flex min-h-29 items-center overflow-hidden rounded-md border bg-editor px-4 py-3" aria-hidden="true">
                  {property === "font-size" ? (
                    <span className="font-display leading-none font-semibold" style={{ fontSize: previewSize }}>Aa</span>
                  ) : (
                    <div className="ms-8 border-s-2 border-dashed border-primary py-1">
                      <div className="h-10 w-9 rounded-sm bg-primary" style={{ marginInlineStart: previewSize }} />
                    </div>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">Computed {property === "font-size" ? "font size" : "margin"} <strong className="ms-1 font-mono text-foreground">{Number(size.toFixed(4))} px</strong>{size !== previewSize && <span className="block text-xs">Preview scaled to fit.</span>}</p>
              </div>
            </>
          ) : (
            <p className="panel-body text-sm text-muted-foreground">Enter two viewport widths and their sizes to generate the CSS.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
