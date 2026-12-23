"use client";

import { diffLines, type Change } from "diff";
import { ArrowRight, FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Editor, ErrorMessage, Panel } from "./tool-controls";

export default function DiffWorkspace() {
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [changes, setChanges] = useState<Change[] | null>(null);
  const [error, setError] = useState("");

  function compare(original: string, modified: string) {
    const result = diffLines(original, modified, { timeout: 500 });
    setError(
      result ? "" : "The comparison timed out. Try comparing smaller sections.",
    );
    setChanges(result ?? null);
  }

  function clearResult() {
    setError("");
    setChanges(null);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        compare(before, after);
      }}
    >
      <div className="workspace-controls">
        <Button type="submit">
          Compare <ArrowRight data-icon="inline-end" />
        </Button>
        <Button
          variant="outline"
          type="button"
          onClick={() => {
            const original = "npm install\nnpm run dev\n";
            const modified = "npm ci\nnpm run dev\nnpm run lint\n";
            setBefore(original);
            setAfter(modified);
            compare(original, modified);
          }}
        >
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
      </div>
      <ErrorMessage error={error} />
      <div className="panel-grid diff-inputs">
        <Panel label="Original">
          <Editor
            aria-label="Original"
            value={before}
            placeholder="Original text…"
            onChange={(event) => {
              setBefore(event.target.value);
              clearResult();
            }}
          />
        </Panel>
        <Panel label="Modified">
          <Editor
            aria-label="Modified"
            value={after}
            placeholder="Modified text…"
            onChange={(event) => {
              setAfter(event.target.value);
              clearResult();
            }}
          />
        </Panel>
      </div>
      {changes && (
        <Panel label="Changes" className="diff-panel">
          {changes.every((change) => !change.added && !change.removed) ? (
            <p className="panel-body muted" role="status">
              The texts are identical.
            </p>
          ) : (
            <pre className="diff-result" aria-label="Line-by-line changes">
              {changes.flatMap((change, index) =>
                change.value
                  .replace(/\n$/, "")
                  .split("\n")
                  .map((line, row) => (
                    <span
                      className={
                        change.added
                          ? "line-added"
                          : change.removed
                            ? "line-removed"
                            : ""
                      }
                      key={`${index}-${row}`}
                    >
                      <b>{change.added ? "+" : change.removed ? "−" : " "}</b>
                      {line}
                      {"\n"}
                    </span>
                  )),
              )}
            </pre>
          )}
        </Panel>
      )}
    </form>
  );
}
