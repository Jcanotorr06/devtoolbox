"use client";

import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { checkTranslation, type TranslationIssue } from "@/tools/structured-comparison";
import { Editor, ErrorMessage, Panel, errorText } from "./tool-controls";

const exampleSource = JSON.stringify({
  cart: {
    title: "Your cart",
    count: "{count} items",
    checkout: "Checkout",
  },
}, null, 2);
const exampleTranslation = JSON.stringify({
  cart: {
    title: "",
    count: "{total} articles",
  },
}, null, 2);

export default function TranslationCheckWorkspace() {
  const [source, setSource] = useState("");
  const [translation, setTranslation] = useState("");
  const [issues, setIssues] = useState<TranslationIssue[] | null>(null);
  const [error, setError] = useState("");

  function check(reference: string, localized: string) {
    try {
      setIssues(checkTranslation(reference, localized));
      setError("");
    } catch (error) {
      setIssues(null);
      setError(errorText(error));
    }
  }

  function resetResult() {
    setIssues(null);
    setError("");
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      check(source, translation);
    }}>
      <div className="workspace-controls">
        <Button type="submit">Check translation</Button>
        <Button type="button" variant="outline" onClick={() => {
          setSource(exampleSource);
          setTranslation(exampleTranslation);
          check(exampleSource, exampleTranslation);
        }}>
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
      </div>
      <p className="workspace-hint muted">
        Use the source locale as the reference. The checker recognizes simple placeholders like <code>{"{count}"}</code> and <code>{"{{name}}"}</code>.
      </p>
      <ErrorMessage error={error} />
      <div className="panel-grid diff-inputs">
        <Panel label="Source locale JSON">
          <Editor aria-label="Source locale JSON" placeholder='{"title": "Your cart"}' value={source} onChange={(event) => {
            setSource(event.target.value);
            resetResult();
          }} />
        </Panel>
        <Panel label="Translated locale JSON">
          <Editor aria-label="Translated locale JSON" placeholder='{"title": "Votre panier"}' value={translation} onChange={(event) => {
            setTranslation(event.target.value);
            resetResult();
          }} />
        </Panel>
      </div>
      {issues && (
        <Panel label="Translation issues" className="mt-4">
          <p className="panel-body text-sm" role="status">
            {issues.length ? `${issues.length.toLocaleString()} ${issues.length === 1 ? "issue" : "issues"}` : "All source entries have matching translations."}
          </p>
          {issues.length > 0 && (
            <ul className="results-list divide-y border-t">
              {issues.map(({ path, kind, detail }) => (
                <li key={path} className="grid gap-1 px-4 py-2.5 text-sm wrap-anywhere @min-[38rem]:grid-cols-[minmax(0,2fr)_minmax(6rem,1fr)_minmax(0,3fr)] @min-[38rem]:gap-4">
                  <code className="font-mono">{path}</code>
                  <span className="font-medium text-destructive">{kind}</span>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </form>
  );
}
