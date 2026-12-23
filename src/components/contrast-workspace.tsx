"use client";

import { useState } from "react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { analyzeContrast } from "@/tools/contrast";
import { CopyButton, ErrorMessage, errorText, Panel } from "./tool-controls";

function readContrast(text: string, background: string) {
  try {
    return { result: analyzeContrast(text, background), error: "" };
  } catch (error) {
    return { result: null, error: errorText(error) };
  }
}

export default function ContrastWorkspace() {
  const [text, setText] = useState("#231a28");
  const [background, setBackground] = useState("#f0e3f6");
  const { result, error } = readContrast(text, background);
  const css = result ? `color: ${result.textColor};\nbackground-color: ${result.backgroundColor};` : "";

  return (
    <>
      <ErrorMessage error={error} />
      <div className="panel-grid items-start">
        <Panel label="Colors">
          <FieldGroup className="panel-body">
            <Field>
              <FieldLabel htmlFor="contrast-text">Text color</FieldLabel>
              <Input
                id="contrast-text"
                className="font-mono"
                value={text}
                spellCheck={false}
                autoCapitalize="none"
                onChange={(event) => setText(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="contrast-background">Background color</FieldLabel>
              <Input
                id="contrast-background"
                className="font-mono"
                value={background}
                spellCheck={false}
                autoCapitalize="none"
                onChange={(event) => setBackground(event.target.value)}
              />
            </Field>
            <p className="muted text-xs">The preview uses sRGB. Transparent colors are blended over a white canvas.</p>
          </FieldGroup>
        </Panel>
        <Panel label="Contrast preview" actions={<CopyButton text={css} label="Copy CSS" />}>
          {result ? (
            <div className="panel-body">
              <p className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1" role="status">
                <span className="font-display text-3xl font-semibold tabular-nums">{result.ratio.toFixed(2)}:1</span>
                <span className="muted text-sm">Contrast ratio</span>
              </p>
              <div
                className="rounded-md border p-4 sm:p-5"
                style={{ color: result.textColor, backgroundColor: result.backgroundColor }}
              >
                <p className="font-display text-2xl font-semibold">Sample heading</p>
                <p className="mt-1 text-sm">Sample body text on your background color.</p>
              </div>
            </div>
          ) : (
            <p className="panel-body muted text-sm">Enter both colors to see the contrast ratio.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
