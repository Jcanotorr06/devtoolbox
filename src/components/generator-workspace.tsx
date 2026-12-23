"use client";

import { Eraser, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  characterSets,
  generateStrings,
  generateUuids,
} from "@/tools/generate";
import {
  CopyButton,
  DownloadButton,
  Editor,
  ErrorMessage,
  errorText,
  Panel,
} from "./tool-controls";

export default function GeneratorWorkspace({ id }: { id: "random" | "uuid" }) {
  const random = id === "random";
  const [count, setCount] = useState(random ? "4" : "1");
  const [length, setLength] = useState("20");
  const [separator, setSeparator] = useState("\n");
  const [customSeparator, setCustomSeparator] = useState("");
  const [selected, setSelected] = useState<string[]>([
    "Lowercase",
    "Uppercase",
    "Numbers",
  ]);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const chars = characterSets
            .filter(({ label }) => selected.includes(label))
            .map((item) => item.chars)
            .join("");
          setOutput(
            random
              ? generateStrings({
                  count,
                  length,
                  separator:
                    separator === "custom" ? customSeparator : separator,
                  chars,
                })
              : generateUuids(count),
          );
          setError("");
        } catch (error) {
          setOutput("");
          setError(errorText(error));
        }
      }}
    >
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel label="Settings">
          <FieldGroup className="panel-body">
            <div className="field-row">
              <Field>
                <FieldLabel htmlFor="generator-count">Count</FieldLabel>
                <Input
                  id="generator-count"
                  type="number"
                  min="1"
                  max="1000"
                  value={count}
                  onChange={(event) => setCount(event.target.value)}
                  required
                />
              </Field>
              {random && (
                <Field>
                  <FieldLabel htmlFor="generator-length">Length</FieldLabel>
                  <Input
                    id="generator-length"
                    type="number"
                    min="1"
                    max="1024"
                    value={length}
                    onChange={(event) => setLength(event.target.value)}
                    required
                  />
                </Field>
              )}
            </div>
            {random && (
              <>
                <Field>
                  <FieldLabel htmlFor="generator-separator">Separator</FieldLabel>
                  <NativeSelect
                    id="generator-separator"
                    value={separator}
                    onChange={(event) => setSeparator(event.target.value)}
                  >
                    <NativeSelectOption value={"\n"}>New line</NativeSelectOption>
                    <NativeSelectOption value=", ">Comma</NativeSelectOption>
                    <NativeSelectOption value=" ">Space</NativeSelectOption>
                    <NativeSelectOption value="">None</NativeSelectOption>
                    <NativeSelectOption value="custom">Custom</NativeSelectOption>
                  </NativeSelect>
                </Field>
                {separator === "custom" && (
                  <Field>
                    <FieldLabel htmlFor="generator-custom">Custom separator</FieldLabel>
                    <Input
                      id="generator-custom"
                      type="text"
                      value={customSeparator}
                      maxLength={32}
                      onChange={(event) =>
                        setCustomSeparator(event.target.value)
                      }
                    />
                  </Field>
                )}
                <FieldSet>
                  <FieldLegend variant="label">Character sets</FieldLegend>
                  <FieldGroup className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-3">
                    {characterSets.map(({ label }) => (
                      <Field orientation="horizontal" key={label}>
                        <Checkbox
                          id={`charset-${label}`}
                          checked={selected.includes(label)}
                          onCheckedChange={(checked) =>
                            setSelected(
                              checked
                                ? [...selected, label]
                                : selected.filter((value) => value !== label),
                            )
                          }
                        />
                        <FieldLabel htmlFor={`charset-${label}`}>{label}</FieldLabel>
                      </Field>
                    ))}
                  </FieldGroup>
                </FieldSet>
              </>
            )}
            <Button type="submit" className="self-start">
              <RefreshCw data-icon="inline-start" /> Generate
            </Button>
          </FieldGroup>
        </Panel>
        <Panel
          label="Output"
          actions={
            <>
              <CopyButton text={output} />
              <DownloadButton
                text={output}
                filename={random ? "random-strings.txt" : "uuids.txt"}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={!output}
                aria-label="Clear output"
                onClick={() => setOutput("")}
              >
                <Eraser />
              </Button>
            </>
          }
        >
          <Editor
            readOnly
            aria-label="Generated output"
            value={output}
            placeholder="Generated values will appear here…"
          />
        </Panel>
      </div>
    </form>
  );
}
