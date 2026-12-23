"use client";

import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { JsonInspectionTask } from "@/tools/json-inspection";
import { Editor, ErrorMessage, Panel } from "./tool-controls";
import { useJsonInspection } from "./use-json-inspection";

const example = {
  kind: "schema",
  schema: JSON.stringify({
    type: "object",
    required: ["name", "email"],
    properties: {
      name: { type: "string", minLength: 1 },
      email: { type: "string", format: "email" },
      age: { type: "integer", minimum: 0 },
    },
  }, null, 2),
  payload: JSON.stringify({ name: "Ada", email: "ada.example.com", age: -1 }, null, 2),
} as const;

export default function JsonSchemaWorkspace() {
  const [schema, setSchema] = useState("");
  const [payload, setPayload] = useState("");
  const [task, setTask] = useState<JsonInspectionTask | null>(null);
  const { response, error, pending } = useJsonInspection(task);
  const issues = response?.kind === "schema" ? response.errors : null;

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      setTask({ kind: "schema", schema, payload });
    }}>
      <div className="workspace-controls">
        <Button type="submit" disabled={pending}>Validate</Button>
        <Button type="button" variant="outline" onClick={() => {
          setSchema(example.schema);
          setPayload(example.payload);
          setTask({ ...example });
        }}>
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
      </div>
      <p className="muted workspace-hint">Supports Draft 7, 2019-09, and 2020-12. The default is 2020-12.</p>
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel label="JSON Schema">
          <Editor aria-label="JSON Schema" value={schema} placeholder={'{"type": "object"}'} onChange={(event) => {
            setSchema(event.target.value);
            setTask(null);
          }} />
        </Panel>
        <Panel label="JSON payload">
          <Editor aria-label="JSON payload" value={payload} placeholder={'{"name": "Ada"}'} onChange={(event) => {
            setPayload(event.target.value);
            setTask(null);
          }} />
        </Panel>
      </div>
      {(pending || issues) && (
        <Panel label="Validation result" className="mt-4">
          <p className="panel-body text-sm" role="status">
            {pending ? "Validating…" : issues?.length ? `${issues.length.toLocaleString()} ${issues.length === 1 ? "error" : "errors"}` : "The payload matches the schema."}
          </p>
          {issues && issues.length > 0 && (
            <ul className="results-list divide-y border-t">
              {issues.map(({ path, message }, index) => (
                <li key={index} className="grid gap-1 px-4 py-2 text-sm wrap-anywhere @min-[38rem]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @min-[38rem]:gap-4">
                  <code className="font-mono text-destructive">{path || "(root)"}</code>
                  <span>{message}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </form>
  );
}
