"use client";

import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import type { RegexResponse } from "@/tools/regex.worker";
import { Editor, ErrorMessage, Panel } from "./tool-controls";

type Input = { pattern: string; flags: string; text: string };
const empty = { pattern: "", flags: "g", text: "" };
const example = {
  pattern: String.raw`(?<name>[a-z]+)@(?<domain>[\w.-]+\.[a-z]+)`,
  flags: "gi",
  text: "Write to ada@example.com or grace@dev.test.",
};

export default function RegexWorkspace() {
  const [input, setInput] = useState<Input>(empty);
  const [run, setRun] = useState<{
    input: Input;
    response: RegexResponse;
  } | null>(null);
  const { pattern, flags, text } = input;

  useEffect(() => {
    if (!pattern || text.length > 200_000) return;
    let timeout: number | undefined;
    let worker: Worker | undefined;
    const debounce = window.setTimeout(() => {
      function finish(response: RegexResponse) {
        window.clearTimeout(timeout);
        worker?.terminate();
        setRun({ input, response });
      }
      try {
        worker = new Worker(
          new URL("../tools/regex.worker.ts", import.meta.url),
        );
        worker.onmessage = (event: MessageEvent<RegexResponse>) =>
          finish(event.data);
        worker.onerror = () =>
          finish({ error: "The regex worker could not run." });
        timeout = window.setTimeout(
          () =>
            finish({
              error:
                "Matching timed out. Try a simpler pattern or shorter input.",
            }),
          1800,
        );
        worker.postMessage(input);
      } catch {
        finish({ error: "The regex worker could not start." });
      }
    }, 160);
    return () => {
      window.clearTimeout(debounce);
      window.clearTimeout(timeout);
      worker?.terminate();
    };
  }, [input, pattern, text.length]);

  const response = run?.input === input ? run.response : null;
  const matches = response && "matches" in response ? response.matches : [];
  const error =
    text.length > 200_000
      ? "Use up to 200,000 characters of test text."
      : response && "error" in response
        ? response.error
        : "";

  return (
    <>
      <div className="workspace-controls">
        <FieldGroup className="grid flex-[1_1_16rem] grid-cols-[minmax(0,1fr)_5rem] gap-3">
          <Field>
            <FieldLabel htmlFor="regex-pattern">Pattern</FieldLabel>
            <Input
              id="regex-pattern"
              className="font-mono"
              spellCheck={false}
              value={pattern}
              onChange={(event) =>
                setInput({ ...input, pattern: event.target.value })
              }
              placeholder="e.g. (?<word>\w+)"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="regex-flags">Flags</FieldLabel>
            <Input
              id="regex-flags"
              className="font-mono"
              spellCheck={false}
              value={flags}
              onChange={(event) =>
                setInput({ ...input, flags: event.target.value })
              }
              placeholder="gim"
            />
          </Field>
        </FieldGroup>
        <Button
          type="button"
          variant="outline"
          onClick={() => setInput(example)}
        >
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
      </div>
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel label="Test text">
          <Editor
            aria-label="Test text"
            placeholder="Type or paste test text…"
            value={text}
            onChange={(event) =>
              setInput({ ...input, text: event.target.value })
            }
          />
        </Panel>
        <Panel label="Matches">
          <div className="panel-body results-list">
            <p className="muted" role="status">
              {!pattern
                ? "Enter a pattern to begin."
                : error
                  ? "No results"
                  : !response
                    ? "Checking pattern…"
                    : response && "truncated" in response && response.truncated
                      ? "Showing the first 250 matches"
                      : matches.length +
                        (matches.length === 1 ? " match" : " matches")}
            </p>
            {matches.map((match, index) => (
              <article className="match" key={index}>
                <p>
                  <code>{match.text || "(empty match)"}</code>
                  <span>Index {match.index}</span>
                </p>
                {match.captures.length > 0 && (
                  <dl>
                    {match.captures.map((capture, index) => (
                      <div key={index}>
                        <dt>Group {index + 1}</dt>
                        <dd>
                          <code>{capture ?? "(unmatched)"}</code>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {match.named && (
                  <dl>
                    {Object.entries(match.named).map(([name, capture]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>
                          <code>{capture ?? "(unmatched)"}</code>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
