"use client";

import { Eye, EyeOff, FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { compareEnvFiles, envReport, inspectEnvFile, maskEnvFile, type EnvKeyGroup } from "@/tools/env-compare";
import { CopyButton, Editor, Panel } from "./tool-controls";

const exampleActual = "APP_ENV=local\nAPI_URL=http://localhost:3000\nDEBUG=true\nDEBUG=false";
const exampleReference = "APP_ENV=\nAPI_URL=\nLOG_LEVEL=";

type EnvComparison = {
  groups: EnvKeyGroup[];
  invalidActual: number[];
  invalidReference: number[];
};

function EnvEditor({
  label,
  source,
  onChange,
  editing,
  onToggleEdit,
}: {
  label: string;
  source: string;
  onChange: (source: string) => void;
  editing: boolean;
  onToggleEdit: () => void;
}) {
  return (
    <Panel label={label} actions={
      <Button type="button" size="sm" variant="outline" onClick={onToggleEdit}>
        {editing ? <EyeOff data-icon="inline-start" /> : <Eye data-icon="inline-start" />}
        {editing ? "Hide values" : "Edit values"}
      </Button>
    }>
      <Editor
        aria-label={`${label} ${editing ? "contents" : "masked contents"}`}
        aria-describedby="env-input-hint"
        placeholder={editing ? "KEY=value" : `Paste ${label} here`}
        value={editing ? source : maskEnvFile(inspectEnvFile(source))}
        readOnly={!editing}
        onChange={(event) => onChange(event.target.value)}
        onPaste={(event) => {
          if (editing) return;
          event.preventDefault();
          onChange(event.clipboardData.getData("text/plain"));
        }}
      />
    </Panel>
  );
}

export default function EnvCompareWorkspace() {
  const [actual, setActual] = useState("");
  const [reference, setReference] = useState("");
  const [editActual, setEditActual] = useState(false);
  const [editReference, setEditReference] = useState(false);
  const [result, setResult] = useState<EnvComparison | null>(null);

  function compare(actualSource: string, referenceSource: string) {
    const actual = inspectEnvFile(actualSource);
    const reference = inspectEnvFile(referenceSource);
    setResult({
      groups: compareEnvFiles(actual, reference),
      invalidActual: actual.invalidLines,
      invalidReference: reference.invalidLines,
    });
  }

  const hasInvalidLines = Boolean(result && (result.invalidActual.length || result.invalidReference.length));

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      compare(actual, reference);
    }}>
      <div className="workspace-controls">
        <Button type="submit" disabled={!actual.trim() && !reference.trim()}>Compare keys</Button>
        <Button type="button" variant="outline" onClick={() => {
          setActual(exampleActual);
          setReference(exampleReference);
          setEditActual(false);
          setEditReference(false);
          compare(exampleActual, exampleReference);
        }}>
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
      </div>
      <p id="env-input-hint" className="workspace-hint muted">
        Paste each file into its field to replace the contents, or select Edit values to make changes. Values are hidden by default.
      </p>
      <div className="panel-grid diff-inputs">
        <EnvEditor label=".env" source={actual} editing={editActual} onToggleEdit={() => setEditActual(!editActual)} onChange={(source) => {
          setActual(source);
          setResult(null);
        }} />
        <EnvEditor label=".env.example" source={reference} editing={editReference} onToggleEdit={() => setEditReference(!editReference)} onChange={(source) => {
          setReference(source);
          setResult(null);
        }} />
      </div>
      {result && (
        <Panel
          label="Key comparison"
          className="mt-4"
          actions={result.groups.length > 0 && <CopyButton text={envReport(result.groups)} label="Copy key report" />}
        >
          <div className="panel-body space-y-2 text-sm" role="status">
            {result.groups.length === 0 && <p>{hasInvalidLines ? "The valid keys match." : "The keys match."}</p>}
            {result.invalidActual.length > 0 && (
              <p className="text-destructive">
                Invalid assignments in <code>.env</code> on {result.invalidActual.length === 1 ? "line" : "lines"} {result.invalidActual.join(", ")}.
              </p>
            )}
            {result.invalidReference.length > 0 && (
              <p className="text-destructive">
                Invalid assignments in <code>.env.example</code> on {result.invalidReference.length === 1 ? "line" : "lines"} {result.invalidReference.join(", ")}.
              </p>
            )}
            {result.groups.length > 0 && <p>{result.groups.reduce((total, group) => total + group.rows.length, 0).toLocaleString()} findings</p>}
          </div>
          {result.groups.length > 0 && (
            <div className="results-list divide-y border-t">
              {result.groups.map(({ label, rows }) => (
                <section key={label} className="grid gap-x-4 gap-y-1 px-4 py-3 text-sm @min-[38rem]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                  <h3 className="font-semibold">{label}</h3>
                  <ul className="space-y-1">
                    {rows.map(({ key, lines }) => (
                      <li key={key} className="flex flex-wrap items-baseline gap-x-2 wrap-anywhere">
                        <code className="font-mono">{key}</code>
                        {lines && <span className="text-xs text-muted-foreground">Lines {lines.join(", ")}</span>}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Panel>
      )}
    </form>
  );
}
