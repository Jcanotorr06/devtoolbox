"use client";

import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { JsonInspectionTask } from "@/tools/json-inspection";
import { CopyButton, Editor, ErrorMessage, Panel } from "./tool-controls";
import { useJsonInspection } from "./use-json-inspection";

const example = {
  kind: "query",
  expression: "$.orders[?@.total >= 50].id",
  payload: JSON.stringify({
    orders: [
      { id: "ORD-101", total: 24 },
      { id: "ORD-102", total: 68 },
      { id: "ORD-103", total: 57 },
    ],
  }, null, 2),
} as const;

export default function JsonQueryWorkspace() {
  const [expression, setExpression] = useState("");
  const [payload, setPayload] = useState("");
  const [mode, setMode] = useState("values");
  const [task, setTask] = useState<JsonInspectionTask | null>(null);
  const { response, error, pending } = useJsonInspection(task);
  const result = response?.kind === "query" ? response : null;
  const output = mode === "paths" ? result?.paths : result?.values;

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      setTask({ kind: "query", payload, expression });
    }}>
      <div className="workspace-controls">
        <Field className="flex-[1_1_18rem]">
          <FieldLabel htmlFor="jsonpath-expression">JSONPath expression</FieldLabel>
          <Input
            id="jsonpath-expression"
            className="font-mono"
            spellCheck={false}
            value={expression}
            placeholder="$.orders[*].id"
            onChange={(event) => {
              setExpression(event.target.value);
              setTask(null);
            }}
          />
        </Field>
        <div className="control-actions">
          <Button type="submit" disabled={pending}>Run query</Button>
          <Button type="button" variant="outline" onClick={() => {
            setPayload(example.payload);
            setExpression(example.expression);
            setTask({ ...example });
          }}>
            <FlaskConical data-icon="inline-start" /> Example
          </Button>
        </div>
      </div>
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel label="JSON payload">
          <Editor aria-label="JSON payload" value={payload} placeholder={'{"orders": []}'} onChange={(event) => {
            setPayload(event.target.value);
            setTask(null);
          }} />
        </Panel>
        <Panel label="Matches" actions={
          <>
            <NativeSelect aria-label="Show matches as" size="sm" value={mode} onChange={(event) => setMode(event.target.value)}>
              <NativeSelectOption value="values">Values</NativeSelectOption>
              <NativeSelectOption value="paths">Paths</NativeSelectOption>
            </NativeSelect>
            <CopyButton text={output ?? ""} />
          </>
        }>
          <Editor aria-label={mode === "paths" ? "Matching paths" : "Matching values"} readOnly value={output ?? ""} placeholder="Matches appear here" />
          <div className="panel-foot" role="status">
            {pending ? "Running query…" : result && `${result.count.toLocaleString()} ${result.count === 1 ? "match" : "matches"}`}
          </div>
        </Panel>
      </div>
    </form>
  );
}
