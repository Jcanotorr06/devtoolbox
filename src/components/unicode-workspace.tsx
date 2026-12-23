"use client";

import { Eraser, FlaskConical } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { inspectUnicode } from "@/tools/unicode";
import { Editor, Panel } from "./tool-controls";

const example = "Cafe\u0301\u00a0☕\u200b\n👩\u200d💻";
const pageSize = 100;

export default function UnicodeWorkspace() {
  const [input, setInput] = useState("");
  const [onlyInvisible, setOnlyInvisible] = useState(false);
  const [page, setPage] = useState(0);
  const result = useMemo(() => inspectUnicode(input), [input]);
  const rows = onlyInvisible ? result.rows.filter((row) => row.invisible) : result.rows;
  const start = page * pageSize;
  const visible = rows.slice(start, start + pageSize);

  function updateInput(value: string) {
    setInput(value);
    setPage(0);
  }

  return (
    <div className="grid gap-4">
      <Panel
        label="Text"
        className="diff-inputs"
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => updateInput(example)}>
              <FlaskConical data-icon="inline-start" /> Example
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={!input} onClick={() => updateInput("")}>
              <Eraser data-icon="inline-start" /> Clear
            </Button>
          </>
        }
      >
        <Editor aria-label="Text to inspect" placeholder="Paste or type text…" value={input} onChange={(event) => updateInput(event.target.value)} />
        <div className="panel-foot" role="status">
          <span>{result.rows.length.toLocaleString()} code points</span>
          <span>{result.byteCount.toLocaleString()} UTF-8 bytes</span>
          <span>{result.invisibleCount.toLocaleString()} invisible characters</span>
        </div>
      </Panel>
      <Panel
        label="Code points"
        actions={
          <Field orientation="horizontal" className="w-auto gap-2">
            <Checkbox
              id="unicode-invisible"
              checked={onlyInvisible}
              onCheckedChange={(checked) => { setOnlyInvisible(checked); setPage(0); }}
            />
            <FieldLabel htmlFor="unicode-invisible">Invisible characters only</FieldLabel>
          </Field>
        }
      >
        {rows.length ? (
          <>
            <div className="overflow-x-auto" role="region" aria-label="Code point table" tabIndex={0}>
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Position</th>
                    <th scope="col" className="px-3 py-2 font-medium">Character</th>
                    <th scope="col" className="px-3 py-2 font-medium whitespace-nowrap">Code point</th>
                    <th scope="col" className="px-3 py-2 font-medium whitespace-nowrap">UTF-8 bytes</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {visible.map((row) => (
                    <tr key={row.position}>
                      <td className="px-3 py-2 font-mono tabular-nums">{row.position}</td>
                      <td className="px-3 py-2">
                        <bdi className="font-mono" aria-hidden={row.description ? true : undefined}>{row.symbol}</bdi>
                        {row.description && <span className="muted ml-2 text-xs">{row.description}</span>}
                      </td>
                      <td className="px-3 py-2 font-mono">{row.point}</td>
                      <td className="px-3 py-2 font-mono whitespace-nowrap">{row.bytes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > pageSize && (
              <div className="panel-foot items-center">
                <span role="status">Showing {start + 1}–{start + visible.length} of {rows.length.toLocaleString()}</span>
                <div className="control-actions">
                  <Button type="button" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
                  <Button type="button" variant="outline" size="sm" disabled={start + pageSize >= rows.length} onClick={() => setPage(page + 1)}>Next</Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="panel-body muted text-sm" role="status">
            {input ? "No invisible characters found." : "Enter text to inspect its characters."}
          </p>
        )}
      </Panel>
    </div>
  );
}
