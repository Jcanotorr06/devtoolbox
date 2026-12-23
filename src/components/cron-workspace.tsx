"use client";

import { ArrowRight, FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { previewCron } from "@/tools/cron-preview";
import { CopyButton, ErrorMessage, errorText, Panel } from "./tool-controls";

const example = "0 9 * * MON-FRI";

export default function CronWorkspace() {
  const [expression, setExpression] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");
  const [zones, setZones] = useState(["UTC"]);
  const [result, setResult] = useState<ReturnType<typeof previewCron> | null>(null);
  const [error, setError] = useState("");

  function resetResult() {
    setError("");
    setResult(null);
  }

  function run(input: string) {
    resetResult();
    try {
      setResult(previewCron(input, timeZone, new Date()));
    } catch (error) {
      setError(errorText(error));
    }
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); run(expression); }}>
      <ErrorMessage error={error} />
      <div className="panel-grid items-start">
        <Panel label="Schedule">
          <FieldGroup className="panel-body">
            <Field>
              <FieldLabel htmlFor="cron-expression">Cron expression</FieldLabel>
              <Input
                id="cron-expression"
                className="font-mono"
                aria-describedby="cron-fields"
                value={expression}
                placeholder={example}
                spellCheck={false}
                autoCapitalize="none"
                onChange={(event) => { setExpression(event.target.value); resetResult(); }}
              />
              <p className="muted text-xs" id="cron-fields">Minute, hour, day of month, month, day of week</p>
            </Field>
            <Field>
              <FieldLabel htmlFor="cron-time-zone">Time zone</FieldLabel>
              <Input
                id="cron-time-zone"
                list="cron-time-zones"
                placeholder="America/New_York"
                spellCheck={false}
                autoCapitalize="none"
                value={timeZone}
                onFocus={() => {
                  if (zones.length === 1 && typeof Intl.supportedValuesOf === "function") {
                    setZones(["UTC", ...Intl.supportedValuesOf("timeZone")]);
                  }
                }}
                onChange={(event) => { setTimeZone(event.target.value); resetResult(); }}
              />
              <datalist id="cron-time-zones">
                {zones.map((zone) => <option key={zone} value={zone} />)}
              </datalist>
            </Field>
            <div className="control-actions">
              <Button type="submit">Preview schedule <ArrowRight data-icon="inline-end" /></Button>
              <Button
                variant="outline"
                type="button"
                onClick={() => { setExpression(example); run(example); }}
              >
                <FlaskConical data-icon="inline-start" /> Example
              </Button>
            </div>
          </FieldGroup>
        </Panel>
        <Panel
          label="Upcoming runs"
          actions={
            <CopyButton
              label="Copy schedule"
              text={result ? result.runs.map((run) => `${run.local} (${result.timeZone})`).join("\n") : ""}
            />
          }
        >
          <div className="panel-body text-sm" role="status">
            {result ? (
              <>
                <p className="font-semibold">{result.description}</p>
                <p className="muted mt-1">{result.runs.length} upcoming runs in {result.timeZone}</p>
                <ol className="mt-3 divide-y border-t">
                  {result.runs.map((run) => (
                    <li key={run.iso} className="py-2 font-mono tabular-nums">
                      <time dateTime={run.iso}>{run.local}</time>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="muted">Preview an expression to see the next 10 runs.</p>
            )}
          </div>
        </Panel>
      </div>
    </form>
  );
}
