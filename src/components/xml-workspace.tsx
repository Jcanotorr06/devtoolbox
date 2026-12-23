"use client";

import { Eraser, FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { processXml, type XmlMode } from "@/tools/xml-format";
import { CopyButton, Editor, ErrorMessage, errorText, Panel } from "./tool-controls";

const example = `<?xml version="1.0"?>
<catalog><item id="42"><title>Developer Tools</title><description>Read the <em>quick start</em> first.</description></item><item id="43"><title>Release Notes</title></item></catalog>`;

const actions: Record<XmlMode, string> = {
  format: "Format XML",
  minify: "Minify XML",
  validate: "Validate XML",
};

export default function XmlWorkspace() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<XmlMode>("format");
  const [indent, setIndent] = useState("  ");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState("");

  function reset() {
    setResult(null);
    setError("");
  }

  function run(source: string) {
    try {
      setResult(processXml(source, mode, indent));
      setError("");
    } catch (failure) {
      setResult(null);
      setError(errorText(failure));
    }
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      run(input);
    }}>
      <div className="workspace-controls">
        <Field className="w-auto">
          <FieldLabel htmlFor="xml-mode">Mode</FieldLabel>
          <NativeSelect id="xml-mode" value={mode} onChange={(event) => {
            setMode(event.target.value as XmlMode);
            reset();
          }}>
            <NativeSelectOption value="format">Format</NativeSelectOption>
            <NativeSelectOption value="minify">Minify</NativeSelectOption>
            <NativeSelectOption value="validate">Validate</NativeSelectOption>
          </NativeSelect>
        </Field>
        {mode === "format" && (
          <Field className="w-auto">
            <FieldLabel htmlFor="xml-indent">Indentation</FieldLabel>
            <NativeSelect id="xml-indent" value={indent} onChange={(event) => {
              setIndent(event.target.value);
              reset();
            }}>
              <NativeSelectOption value="  ">2 spaces</NativeSelectOption>
              <NativeSelectOption value="    ">4 spaces</NativeSelectOption>
              <NativeSelectOption value={"\t"}>Tab</NativeSelectOption>
            </NativeSelect>
          </Field>
        )}
        <div className="control-actions">
          <Button type="submit" disabled={!input.trim()}>{actions[mode]}</Button>
          <Button type="button" variant="outline" onClick={() => {
            setInput(example);
            run(example);
          }}>
            <FlaskConical data-icon="inline-start" /> Example
          </Button>
        </div>
      </div>
      <ErrorMessage error={error} />
      {mode === "validate" && result !== null && (
        <p className="workspace-hint" role="status">The XML is well-formed.</p>
      )}
      <div className={mode === "validate" ? undefined : "panel-grid"}>
        <Panel label="XML input" actions={
          <Button type="button" variant="ghost" size="sm" disabled={!input && !error} onClick={() => {
            setInput("");
            reset();
          }}>
            <Eraser data-icon="inline-start" /> Clear
          </Button>
        }>
          <Editor
            aria-label="XML input"
            value={input}
            placeholder="Paste an XML document"
            onChange={(event) => {
              setInput(event.target.value);
              reset();
            }}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                event.preventDefault();
                run(input);
              }
            }}
          />
        </Panel>
        {mode !== "validate" && (
          <Panel label="XML output" actions={<CopyButton text={result ?? ""} />}>
            <Editor aria-label="XML output" placeholder="Your result will appear here" value={result ?? ""} readOnly />
            {result !== null && <p className="panel-foot" role="status">{mode === "format" ? "XML formatted" : "XML minified"}</p>}
          </Panel>
        )}
      </div>
    </form>
  );
}
