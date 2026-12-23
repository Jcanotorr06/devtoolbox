"use client";

import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { compareJson, type JsonChange } from "@/tools/structured-comparison";
import { Editor, ErrorMessage, Panel, errorText } from "./tool-controls";

const originalExample = JSON.stringify({
  items: [{ id: 42, price: 15, inStock: true }],
  currency: "USD",
}, null, 2);
const modifiedExample = JSON.stringify({
  currency: "USD",
  items: [{ id: 42, price: 18, label: "Notebook" }],
}, null, 2);

function JsonValuePreview({ value }: { value: JsonChange["before"] }) {
  if (value === undefined) return <span className="text-muted-foreground">Missing</span>;
  return <pre className="max-h-48 overflow-auto font-mono text-xs wrap-anywhere whitespace-pre-wrap">{value}</pre>;
}

const changeColor: Record<JsonChange["kind"], string> = {
  Added: "text-[var(--positive)]",
  Removed: "text-destructive",
  Changed: "text-primary",
};

export default function JsonDiffWorkspace() {
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [changes, setChanges] = useState<JsonChange[] | null>(null);
  const [error, setError] = useState("");

  function compare(original: string, modified: string) {
    try {
      setChanges(compareJson(original, modified));
      setError("");
    } catch (error) {
      setChanges(null);
      setError(errorText(error));
    }
  }

  function resetResult() {
    setChanges(null);
    setError("");
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      compare(before, after);
    }}>
      <div className="workspace-controls">
        <Button type="submit">Compare JSON</Button>
        <Button type="button" variant="outline" onClick={() => {
          setBefore(originalExample);
          setAfter(modifiedExample);
          compare(originalExample, modifiedExample);
        }}>
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
      </div>
      <p className="workspace-hint muted">Object key order is ignored. Array items are compared at the same index.</p>
      <ErrorMessage error={error} />
      <div className="panel-grid diff-inputs">
        <Panel label="Original JSON">
          <Editor aria-label="Original JSON" placeholder='{"status": "draft"}' value={before} onChange={(event) => {
            setBefore(event.target.value);
            resetResult();
          }} />
        </Panel>
        <Panel label="Modified JSON">
          <Editor aria-label="Modified JSON" placeholder='{"status": "published"}' value={after} onChange={(event) => {
            setAfter(event.target.value);
            resetResult();
          }} />
        </Panel>
      </div>
      {changes && (
        <Panel label="Changes" className="mt-4">
          <p className="panel-body text-sm" role="status">
            {changes.length ? `${changes.length.toLocaleString()} ${changes.length === 1 ? "change" : "changes"}` : "The JSON values match."}
          </p>
          {changes.length > 0 && (
            <ul className="results-list divide-y border-t">
              {changes.map(({ path, kind, before, after }) => (
                <li key={path} className="grid gap-2 px-4 py-3 text-sm">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                    <code className="min-w-0 font-mono wrap-anywhere">{path}</code>
                    <span className={`text-xs font-semibold ${changeColor[kind]}`}>{kind}</span>
                  </div>
                  <dl className="grid gap-1 rounded-md border bg-editor @min-[38rem]:grid-cols-2 @min-[38rem]:gap-0">
                    <div className="min-w-0 space-y-1 p-2">
                      <dt className="text-xs text-muted-foreground">Before</dt>
                      <dd><JsonValuePreview value={before} /></dd>
                    </div>
                    <div className="min-w-0 space-y-1 border-t p-2 @min-[38rem]:border-t-0 @min-[38rem]:border-l">
                      <dt className="text-xs text-muted-foreground">After</dt>
                      <dd><JsonValuePreview value={after} /></dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </form>
  );
}
