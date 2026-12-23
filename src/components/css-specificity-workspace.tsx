"use client";

import { useState } from "react";
import { compare } from "specificity";
import { describeSpecificity } from "@/tools/css-specificity";
import { Button } from "@/components/ui/button";
import { Editor, ErrorMessage, errorText, Panel } from "./tool-controls";

const levels = [
  { key: "A", label: "IDs" },
  { key: "B", label: "Classes, attributes, pseudo-classes" },
  { key: "C", label: "Types and pseudo-elements" },
] as const;

const exampleA = "article :is(.notice, #alert)";
const exampleB = "article:where(#page) .notice:not([hidden])";

// Skip quoted strings, comments, and escapes when looking for context-dependent selector syntax.
const contextualSelector = /\\(?:[0-9a-f]{1,6}[\t\n\f\r ]?|[^\r\n])|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\/\*[\s\S]*?\*\/|(&|::slotted\(|:host(?:-context)?\()/gi;

function calculate(selector: string) {
  if (!selector.trim()) return { result: null, error: "" };
  try {
    if ([...selector.matchAll(contextualSelector)].some((match) => match[1])) {
      throw new Error("Enter a standalone selector without nesting or shadow root functions.");
    }
    if (typeof window !== "undefined" && !CSS.supports(`selector(${selector})`)) {
      throw new Error("Enter one valid CSS selector supported by your browser.");
    }
    return { result: describeSpecificity(selector), error: "" };
  } catch (error) {
    return { result: null, error: errorText(error) };
  }
}

function SelectorPanel({ label, value, onChange, calculation }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  calculation: ReturnType<typeof calculate>;
}) {
  const { result, error } = calculation;
  return (
    <Panel label={label}>
      <Editor aria-label={label} aria-invalid={Boolean(error)} value={value} placeholder="article .summary" onChange={(event) => onChange(event.target.value)} className="min-h-28!" />
      <div className="panel-body border-t">
        <ErrorMessage error={error} />
        {result ? (
          <dl className="grid grid-cols-3 divide-x rounded-lg border bg-card" aria-label={`${label} specificity`}>
            {levels.map(({ key, label: level }) => (
              <div key={key} className="min-w-0 px-2 py-3 sm:px-3">
                <dt className="text-xs leading-snug font-medium text-muted-foreground">{level}</dt>
                <dd className="mt-1 font-mono text-xl text-primary">{result.total[key]}</dd>
                {result.parts.filter((part) => part.level === key).map((part, index) => (
                  <dd key={index} className="mt-1 text-xs wrap-anywhere"><code>{part.text}</code></dd>
                ))}
              </div>
            ))}
          </dl>
        ) : !error && <p className="text-sm text-muted-foreground">Enter a selector to see its score.</p>}
      </div>
    </Panel>
  );
}

export default function CssSpecificityWorkspace() {
  const [first, setFirst] = useState(exampleA);
  const [second, setSecond] = useState(exampleB);
  const a = calculate(first);
  const b = calculate(second);
  const comparison = a.result && b.result ? compare(a.result.total, b.result.total) : null;
  let winner = "Enter two selectors to compare their specificity.";
  if (comparison !== null) {
    winner = comparison === 0 ? "The two selectors have equal specificity."
      : `Selector ${comparison > 0 ? "A" : "B"} has higher specificity.`;
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium" role="status">{winner}</p>
        <Button variant="outline" size="sm" type="button" onClick={() => { setFirst(exampleA); setSecond(exampleB); }}>Load example</Button>
      </div>
      <div className="panel-grid items-start">
        <SelectorPanel label="Selector A" value={first} onChange={setFirst} calculation={a} />
        <SelectorPanel label="Selector B" value={second} onChange={setSecond} calculation={b} />
      </div>
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        Compare the counts from left to right. <code>:where()</code> contributes zero. <code>:is()</code>, <code>:not()</code>, and <code>:has()</code> take the score of their most specific argument.
      </p>
    </>
  );
}
