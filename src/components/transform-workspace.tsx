"use client";

import { ArrowRight, Eraser, FlaskConical } from "lucide-react";
import { useRef, useState } from "react";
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
      <div className="workspace-controls">
        {config.options.length > 0 && (
          <label className="field compact-field">
            <span id="transform-mode-label">Mode</span>
            <select
              aria-labelledby="transform-mode-label"
              value={option}
              onChange={(event) => {
                reset();
                setOption(event.target.value);
              }}
            >
              {config.options.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="control-actions">
          <button
            type="submit"
            className="button primary-button"
            disabled={running}
          >
            Run <ArrowRight size={16} />
          </button>
          <button type="button" className="button" onClick={loadExample}>
            <FlaskConical size={15} /> Example
          </button>
        </div>
      </div>
      {config.hint && <p className="muted workspace-hint">{config.hint}</p>}
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel
          label="Input"
          actions={
            <button
              type="button"
              className="button small-button"
              onClick={() => {
                reset();
                setInput("");
              }}
              disabled={!input && !result && !error}
            >
              <Eraser size={15} /> Clear
            </button>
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
                filename={`${id}-output.txt`}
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
