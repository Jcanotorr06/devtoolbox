"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { testGitignore } from "@/tools/gitignore-tester";
import { Editor, ErrorMessage, errorText, Panel } from "./tool-controls";

const example = {
  rules: "# Build output and logs\ndist/\n*.log\n!important.log\n/config.local",
  paths: "dist/index.js\nlogs/debug.log\nimportant.log\nconfig.local\nsrc/config.local",
};

export default function GitignoreWorkspace() {
  const [rules, setRules] = useState("");
  const [paths, setPaths] = useState("");
  const [results, setResults] = useState<ReturnType<typeof testGitignore> | null>(null);
  const [error, setError] = useState("");

  function reset() {
    setResults(null);
    setError("");
  }

  function check(patterns: string, candidates: string) {
    reset();
    try {
      setResults(testGitignore(patterns, candidates));
    } catch (error) {
      setError(errorText(error));
    }
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); check(rules, paths); }}>
      <div className="control-actions mb-4">
        <Button type="submit">Test paths</Button>
        <Button type="button" variant="outline" onClick={() => {
          setRules(example.rules);
          setPaths(example.paths);
          check(example.rules, example.paths);
        }}>Example</Button>
      </div>
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel label=".gitignore rules">
          <Editor aria-label=".gitignore rules" placeholder={"dist/\n*.log\n!important.log"} value={rules} onChange={(event) => { setRules(event.target.value); reset(); }} />
        </Panel>
        <Panel label="Paths to test">
          <Editor aria-label="Paths to test" placeholder={"dist/index.js\nimportant.log"} value={paths} onChange={(event) => { setPaths(event.target.value); reset(); }} />
          <p className="panel-foot">Enter one path relative to the .gitignore file per line. End directory paths with /.</p>
        </Panel>
      </div>
      <Panel label="Path results" className="mt-4">
        {results ? (
          <>
            <p className="panel-foot border-t-0 border-b" role="status">{results.filter((row) => row.status === "Ignored").length} of {results.length} paths ignored</p>
            <div className="results-list">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b bg-muted/50"><tr><th scope="col" className="w-2/5 px-3 py-2 sm:px-4">Path</th><th scope="col" className="w-1/5 px-1.5 py-2 wrap-anywhere sm:px-3">Result</th><th scope="col" className="px-3 py-2 sm:px-4">Matching rule</th></tr></thead>
                <tbody className="divide-y">
                  {results.map((row, index) => (
                    <tr key={index}>
                      <td className="px-3 py-2 font-mono wrap-anywhere whitespace-pre-wrap sm:px-4">{row.path}</td>
                      <td className="px-1.5 py-2 wrap-anywhere sm:px-3">{row.status}</td>
                      <td className="px-3 py-2 wrap-anywhere sm:px-4">
                        {row.rule ? <><code className="whitespace-pre-wrap">{row.rule.pattern}</code><span className="ml-2 text-xs text-muted-foreground">Line {row.rule.mark}</span></> : <span className="text-muted-foreground">{row.status === "Invalid path" ? "Use a relative path with forward slashes" : "No matching rule"}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : <p className="panel-body muted text-sm">Test your paths to see which rule applies.</p>}
      </Panel>
    </form>
  );
}
