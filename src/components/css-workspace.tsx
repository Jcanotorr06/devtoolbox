"use client";

import { useState } from "react";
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
      <div className="panel-body settings">
        <label className="field">
          Root font size (px)
          <input
            type="number"
            min="0"
            step="any"
            value={root}
            onChange={(event) => setRoot(event.target.value)}
          />
        </label>
        <ErrorMessage
          error={validRoot ? "" : "Enter a root font size greater than zero."}
        />
        <div className="field-row">
          <label className="field">
            Pixels (px)
            <input
              type="number"
              step="any"
              value={unit === "px" ? amount : result}
              onChange={(event) => {
                setUnit("px");
                setAmount(event.target.value);
              }}
            />
          </label>
          <label className="field">
            Root em (rem)
            <input
              type="number"
              step="any"
              value={unit === "rem" ? amount : result}
              onChange={(event) => {
                setUnit("rem");
                setAmount(event.target.value);
              }}
            />
          </label>
        </div>
        <div className="control-actions">
          <CopyButton
            text={result && result + (unit === "px" ? "rem" : "px")}
            label="Copy conversion"
          />
        </div>
      </div>
    </Panel>
  );
}
