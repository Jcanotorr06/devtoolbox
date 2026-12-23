"use client";

import { ArrowRight, Eraser, FlaskConical } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { transformConfig } from "@/tools/transforms";
import {
  CopyButton,
  DownloadButton,
  Editor,
  ErrorMessage,
  errorText,
  Panel,
} from "./tool-controls";

type TransformId = Parameters<typeof transformConfig>[0];

export function TransformWorkspace({ id }: { id: TransformId }) {
  const config = transformConfig(id);
  const [input, setInput] = useState("");
  const [option, setOption] = useState(config.options[0]?.value ?? "");
  const [result, setResult] = useState<{
    text: string;
    note?: string;
    color?: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const revision = useRef(0);

  function reset() {
    revision.current++;
    setResult(null);
    setError("");
    setRunning(false);
  }

  async function run(value: string, mode: string) {
    const request = ++revision.current;
    setError("");
    setResult(null);
    setRunning(true);
    try {
      const output = await config.run(value, mode);
      if (revision.current === request)
        setResult(typeof output === "string" ? { text: output } : output);
    } catch (error) {
      if (revision.current === request) setError(errorText(error));
    } finally {
      if (revision.current === request) setRunning(false);
    }
  }

  function loadExample() {
    const sample =
      config.options.find(({ value }) => value === option)?.example ??
      config.example;
    setInput(sample);
    void run(sample, option);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void run(input, option);
      }}
    >
      <FieldGroup className="mb-4 flex-row flex-wrap items-end gap-3">
        {config.options.length > 0 && (
          <Field orientation="horizontal" className="w-auto">
            <FieldLabel htmlFor="transform-mode">Mode</FieldLabel>
            <NativeSelect
              id="transform-mode"
              value={option}
              onChange={(event) => {
                reset();
                setOption(event.target.value);
              }}
            >
              {config.options.map((item) => (
                <NativeSelectOption key={item.value} value={item.value}>
                  {item.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
        <div className="control-actions">
          <Button
            type="submit"
            disabled={running}
          >
            Run <ArrowRight data-icon="inline-end" />
          </Button>
          <Button type="button" variant="outline" onClick={loadExample}>
            <FlaskConical data-icon="inline-start" /> Example
          </Button>
        </div>
      </FieldGroup>
      {config.hint && <p className="muted workspace-hint">{config.hint}</p>}
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel
          label="Input"
          actions={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                reset();
                setInput("");
              }}
              disabled={!input && !result && !error}
            >
              <Eraser data-icon="inline-start" /> Clear
            </Button>
          }
        >
          <Editor
            aria-label="Input"
            placeholder="Paste or type here…"
            value={input}
            onChange={(event) => {
              reset();
              setInput(event.target.value);
            }}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                event.preventDefault();
                void run(input, option);
              }
            }}
          />
          <div className="panel-foot">
            <span>{input.length.toLocaleString()} characters</span>
            <span>Ctrl / ⌘ + Enter to run</span>
          </div>
        </Panel>
        <Panel
          label="Output"
          actions={
            <>
              <CopyButton text={result?.text ?? ""} />
              <DownloadButton
                text={result?.text ?? ""}
                filename={config.filename ?? `${id}-output.txt`}
              />
            </>
          }
        >
          {result?.color && (
            <div className="color-preview">
              <span style={{ backgroundColor: result.color }} />
            </div>
          )}
          <Editor
            aria-label="Output"
            readOnly
            value={result?.text ?? ""}
            placeholder="Your result will appear here…"
          />
          <div className="panel-foot" role="status">
            {running
              ? "Working…"
              : (result?.note ?? (result ? "Done" : "Ready"))}
          </div>
        </Panel>
      </div>
    </form>
  );
}
