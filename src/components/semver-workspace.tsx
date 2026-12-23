"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { checkVersions } from "@/tools/semver-playground";
import { CopyButton, Editor, ErrorMessage, errorText, Panel } from "./tool-controls";

const example = {
  range: "^1.4.0 || >=2.0.0-beta.1 <2.0.0",
  versions: "1.3.9\n1.4.0\n1.5.0-beta.2\n1.5.0\n2.0.0-beta.3\n2.0.0\nlatest",
};

export default function SemverWorkspace() {
  const [range, setRange] = useState("");
  const [versions, setVersions] = useState("");
  const [result, setResult] = useState<ReturnType<typeof checkVersions> | null>(null);
  const [error, setError] = useState("");

  function reset() {
    setResult(null);
    setError("");
  }

  function check(expression: string, candidates: string) {
    reset();
    try {
      setResult(checkVersions(expression, candidates));
    } catch (error) {
      setError(errorText(error));
    }
  }

  const matches = result?.results.filter((row) => row.status === "Matches") ?? [];

  return (
    <form onSubmit={(event) => { event.preventDefault(); check(range, versions); }}>
      <div className="workspace-controls">
        <Field className="flex-[1_1_18rem]">
          <FieldLabel htmlFor="semver-range">npm version range</FieldLabel>
          <Input id="semver-range" className="font-mono" spellCheck={false} placeholder="^1.4.0" value={range} onChange={(event) => { setRange(event.target.value); reset(); }} />
        </Field>
        <div className="control-actions">
          <Button type="submit">Check versions</Button>
          <Button type="button" variant="outline" onClick={() => {
            setRange(example.range);
            setVersions(example.versions);
            check(example.range, example.versions);
          }}>Example</Button>
        </div>
      </div>
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel label="Versions">
          <Editor aria-label="Versions" placeholder={"1.3.9\n1.4.0\n1.5.0-beta.2"} value={versions} onChange={(event) => { setVersions(event.target.value); reset(); }} />
          <p className="panel-foot">Separate versions with spaces, commas, or new lines.</p>
        </Panel>
        <Panel label="Results" actions={<CopyButton label="Copy matches" text={matches.map((row) => row.version).join("\n")} />}>
          {result ? (
            <>
              <div className="panel-body border-b text-sm">
                <p role="status" className="font-semibold">{matches.length} of {result.results.length} versions match</p>
                <p className="mt-1 text-muted-foreground">Expanded range <code className="font-mono text-foreground">{result.range}</code></p>
              </div>
              <div className="results-list">
                <table className="w-full table-fixed text-left text-sm">
                  <thead className="border-b bg-muted/50"><tr><th scope="col" className="px-4 py-2">Version</th><th scope="col" className="px-4 py-2">Result</th></tr></thead>
                  <tbody className="divide-y">
                    {result.results.map((row, index) => (
                      <tr key={index}>
                        <td className="px-4 py-2 font-mono wrap-anywhere">{row.version}</td>
                        <td className={`px-4 py-2 ${row.status === "Matches" ? "font-medium text-[var(--positive)]" : "text-muted-foreground"}`}>{row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : <p className="panel-body muted text-sm">Check a list of versions or load the example.</p>}
          <p className="panel-foot">A prerelease needs a comparator in the same range branch with a prerelease on the same major, minor, and patch version.</p>
        </Panel>
      </div>
    </form>
  );
}
