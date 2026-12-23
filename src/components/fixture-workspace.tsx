"use client";

import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { fixtureTypes, formatFixtures, generateFixtures, type FixtureField } from "@/tools/fixtures";
import { CopyButton, DownloadButton, Editor, ErrorMessage, errorText, Panel } from "./tool-controls";

type FieldDraft = FixtureField & { id: number };
type OutputFormat = Parameters<typeof formatFixtures>[1];

const initialFields: FieldDraft[] = [
  { id: 0, name: "id", type: "sequence" },
  { id: 1, name: "email", type: "email" },
  { id: 2, name: "active", type: "boolean" },
];

export default function FixtureWorkspace() {
  const nextFieldId = useRef(initialFields.length);
  const [fields, setFields] = useState(initialFields);
  const [count, setCount] = useState("5");
  const [seed, setSeed] = useState("demo");
  const [format, setFormat] = useState<OutputFormat>("json");
  const [result, setResult] = useState<ReturnType<typeof generateFixtures> | null>(null);
  const [error, setError] = useState("");
  const output = useMemo(() => result ? formatFixtures(result, format) : "", [result, format]);

  function updateField(id: number, change: Partial<FixtureField>) {
    setFields((current) => current.map((field) => field.id === id ? { ...field, ...change } : field));
  }

  return (
    <form
      className="panel-grid"
      onSubmit={(event) => {
        event.preventDefault();
        try {
          setResult(generateFixtures(fields, Number(count), seed));
          setError("");
        } catch (error) {
          setResult(null);
          setError(errorText(error));
        }
      }}
    >
      <Panel label="Fixture settings">
        <FieldGroup className="panel-body gap-4">
          <ErrorMessage error={error} />
          <div className="field-row">
            <Field>
              <FieldLabel htmlFor="fixture-count">Rows</FieldLabel>
              <Input id="fixture-count" type="number" min={1} max={1000} required value={count} onChange={(event) => setCount(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="fixture-seed">Seed</FieldLabel>
              <Input id="fixture-seed" type="text" required maxLength={128} value={seed} onChange={(event) => setSeed(event.target.value)} />
            </Field>
          </div>
          <p className="text-sm text-muted-foreground">Use the same seed and field order to reproduce a fixture.</p>
          <fieldset className="grid min-w-0 gap-2">
            <legend className="mb-2 text-sm font-medium">Fields</legend>
            {fields.map(({ id, name, type }, index) => (
              <div key={id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
                <Input aria-label={`Field ${index + 1} name`} placeholder="Field name" required maxLength={80} value={name} onChange={(event) => updateField(id, { name: event.target.value })} />
                <NativeSelect aria-label={`Field ${index + 1} type`} className="w-full min-w-0" value={type} onChange={(event) => updateField(id, { type: event.target.value as FixtureField["type"] })}>
                  {Object.entries(fixtureTypes).map(([value, label]) => (
                    <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>
                  ))}
                </NativeSelect>
                <Button type="button" variant="ghost" size="icon" disabled={fields.length === 1} aria-label={`Remove field ${index + 1}`} onClick={() => setFields((current) => current.filter((field) => field.id !== id))}>
                  <Trash2 />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={fields.length >= 20}
              className="justify-self-start"
              onClick={() => {
                const id = nextFieldId.current++;
                setFields((current) => [...current, { id, name: "", type: "text" }]);
              }}
            >
              <Plus data-icon="inline-start" /> Add field
            </Button>
          </fieldset>
          <Button type="submit" className="self-start">
            <RefreshCw data-icon="inline-start" /> Generate data
          </Button>
        </FieldGroup>
      </Panel>
      <Panel
        label="Output"
        actions={
          <>
            <NativeSelect aria-label="Output format" size="sm" value={format} onChange={(event) => setFormat(event.target.value as OutputFormat)}>
              <NativeSelectOption value="json">JSON</NativeSelectOption>
              <NativeSelectOption value="csv">CSV</NativeSelectOption>
            </NativeSelect>
            <CopyButton text={output} />
            <DownloadButton text={output} filename={`fixtures.${format}`} />
          </>
        }
      >
        <Editor aria-label="Generated fixture" readOnly value={output} placeholder="Generated data will appear here…" />
        {result && <div className="panel-foot" role="status">{result.rows.length.toLocaleString()} rows generated</div>}
      </Panel>
    </form>
  );
}
