"use client";

import { Eraser, RefreshCw } from "lucide-react";
import { useState } from "react";
import {
  characterSets,
  generateStrings,
  generateUuids,
} from "@/tools/generate";
import {
  CopyButton,
  DownloadButton,
  Editor,
  ErrorMessage,
  errorText,
  Panel,
} from "./tool-controls";

export default function GeneratorWorkspace({ id }: { id: "random" | "uuid" }) {
  const random = id === "random";
  const [count, setCount] = useState(random ? "4" : "1");
  const [length, setLength] = useState("20");
  const [separator, setSeparator] = useState("\n");
  const [customSeparator, setCustomSeparator] = useState("");
  const [selected, setSelected] = useState<string[]>([
    "Lowercase",
    "Uppercase",
    "Numbers",
  ]);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const chars = characterSets
            .filter(({ label }) => selected.includes(label))
            .map((item) => item.chars)
            .join("");
          setOutput(
            random
              ? generateStrings({
                  count,
                  length,
                  separator:
                    separator === "custom" ? customSeparator : separator,
                  chars,
                })
              : generateUuids(count),
          );
          setError("");
        } catch (error) {
          setOutput("");
          setError(errorText(error));
        }
      }}
    >
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel label="Settings" className="settings-panel">
          <div className="panel-body settings">
            <div className="field-row">
              <label className="field">
                Count
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={count}
                  onChange={(event) => setCount(event.target.value)}
                  required
                />
              </label>
              {random && (
                <label className="field">
                  Length
                  <input
                    type="number"
                    min="1"
                    max="1024"
                    value={length}
                    onChange={(event) => setLength(event.target.value)}
                    required
                  />
                </label>
              )}
            </div>
            {random && (
              <>
                <label className="field">
                  <span id="separator-label">Separator</span>
                  <select
                    aria-labelledby="separator-label"
                    value={separator}
                    onChange={(event) => setSeparator(event.target.value)}
                  >
                    <option value={"\n"}>New line</option>
                    <option value=", ">Comma</option>
                    <option value=" ">Space</option>
                    <option value="">None</option>
                    <option value="custom">Custom</option>
                  </select>
                </label>
                {separator === "custom" && (
                  <label className="field">
                    Custom separator
                    <input
                      type="text"
                      value={customSeparator}
                      maxLength={32}
                      onChange={(event) =>
                        setCustomSeparator(event.target.value)
                      }
                    />
                  </label>
                )}
                <fieldset className="checks">
                  <legend>Character sets</legend>
                  {characterSets.map(({ label }) => (
                    <label key={label}>
                      <input
                        type="checkbox"
                        checked={selected.includes(label)}
                        onChange={(event) =>
                          setSelected(
                            event.target.checked
                              ? [...selected, label]
                              : selected.filter((value) => value !== label),
                          )
                        }
                      />
                      {label}
                    </label>
                  ))}
                </fieldset>
              </>
            )}
            <button type="submit" className="button primary-button">
              <RefreshCw size={16} /> Generate
            </button>
          </div>
        </Panel>
        <Panel
          label="Output"
          actions={
            <>
              <CopyButton text={output} />
              <DownloadButton
                text={output}
                filename={random ? "random-strings.txt" : "uuids.txt"}
              />
              <button
                type="button"
                className="icon-button"
                disabled={!output}
                aria-label="Clear output"
                onClick={() => setOutput("")}
              >
                <Eraser size={17} />
              </button>
            </>
          }
        >
          <Editor
            readOnly
            aria-label="Generated output"
            value={output}
            placeholder="Generated values will appear here…"
          />
        </Panel>
      </div>
    </form>
  );
}
