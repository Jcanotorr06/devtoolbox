"use client";

import { useState } from "react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CopyButton, ErrorMessage, Panel } from "./tool-controls";

export default function CssWorkspace() {
  const [amount, setAmount] = useState("16");
  const [unit, setUnit] = useState<"px" | "rem">("px");
  const [root, setRoot] = useState("16");
  const base = Number(root);
  const validRoot = Number.isFinite(base) && base > 0;
  const target = unit === "px" ? Number(amount) / base : Number(amount) * base;
  const result =
    validRoot && amount !== "" && Number.isFinite(target)
      ? String(Number(target.toPrecision(12)))
      : "";

  return (
    <Panel label="Conversion">
      <FieldGroup className="panel-body">
        <Field data-invalid={!validRoot}>
          <FieldLabel htmlFor="css-root">Root font size (px)</FieldLabel>
          <Input
            id="css-root"
            aria-invalid={!validRoot}
            type="number"
            min="0"
            step="any"
            value={root}
            onChange={(event) => setRoot(event.target.value)}
          />
        </Field>
        <ErrorMessage
          error={validRoot ? "" : "Enter a root font size greater than zero."}
        />
        <div className="field-row">
          <Field>
            <FieldLabel htmlFor="css-pixels">Pixels (px)</FieldLabel>
            <Input
              id="css-pixels"
              type="number"
              step="any"
              value={unit === "px" ? amount : result}
              onChange={(event) => {
                setUnit("px");
                setAmount(event.target.value);
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="css-rem">Root em (rem)</FieldLabel>
            <Input
              id="css-rem"
              type="number"
              step="any"
              value={unit === "rem" ? amount : result}
              onChange={(event) => {
                setUnit("rem");
                setAmount(event.target.value);
              }}
            />
          </Field>
        </div>
        <div className="control-actions">
          <CopyButton
            text={result && result + (unit === "px" ? "rem" : "px")}
            label="Copy conversion"
          />
        </div>
      </FieldGroup>
    </Panel>
  );
}
