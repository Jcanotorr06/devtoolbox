"use client";

import { FlaskConical } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { filterJsonLines, inspectJsonLines, jsonLinesFileLimit, type JsonLinesPreview } from "@/tools/json-lines";
import { DownloadButton, Editor, ErrorMessage, Panel } from "./tool-controls";

const example = `{"level":"info","requestId":"r-101","message":"Started request"}
{"level":"warn","requestId":"r-101","message":"Cache miss"}
{"level":"error","requestId":"r-102","message":"Timeout"}
{"level":"warn","message":}
{"level":"info","requestId":"r-103","message":"Completed request"}`;
const pageSize = 40;

export default function JsonLinesWorkspace() {
  const [input, setInput] = useState("");
  const [preview, setPreview] = useState<JsonLinesPreview | null>(null);
  const [field, setField] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const fileRead = useRef(0);

  const rows = useMemo(() => (
    preview ? filterJsonLines(preview, preview.fields[Number.parseInt(field, 10)], query) : []
  ), [preview, field, query]);
  const pageCount = Math.ceil(rows.length / pageSize);
  const pageRows = rows.slice(page * pageSize, (page + 1) * pageSize);
  const output = useMemo(() => rows.map(({ source }) => source).join("\n"), [rows]);

  function cancelRead() {
    fileRead.current++;
    setReading(false);
  }

  function parse(source: string) {
    setPage(0);
    setField("");
    setQuery("");
    if (source.length > jsonLinesFileLimit) {
      setPreview(null);
      setError("Use a smaller input. The explorer accepts up to 10 MiB in files or 10 million pasted characters.");
      return;
    }
    setPreview(inspectJsonLines(source));
    setError("");
  }

  async function importFile(file: File) {
    const request = ++fileRead.current;
    setPreview(null);
    if (file.size > jsonLinesFileLimit) {
      setReading(false);
      setError("Choose a JSON Lines file under 10 MiB.");
      return;
    }
    setReading(true);
    setError("");
    try {
      const source = await file.text();
      if (fileRead.current !== request) return;
      setInput(source);
      parse(source);
    } catch {
      if (fileRead.current === request) setError("Could not read the JSON Lines file.");
    } finally {
      if (fileRead.current === request) setReading(false);
    }
  }

  return (
    <div>
      <div className="workspace-controls">
        <Field className="max-w-96 flex-[1_1_14rem]">
          <FieldLabel htmlFor="json-lines-file">JSON Lines file</FieldLabel>
          <Input id="json-lines-file" type="file" accept=".jsonl,.ndjson,.log,.txt,application/x-ndjson" onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }} />
        </Field>
        <div className="control-actions">
          <Button type="button" disabled={!input.trim()} onClick={() => {
            cancelRead();
            parse(input);
          }}>Inspect records</Button>
          <Button type="button" variant="outline" onClick={() => {
            cancelRead();
            setInput(example);
            parse(example);
          }}>
            <FlaskConical data-icon="inline-start" /> Example
          </Button>
        </div>
      </div>
      <ErrorMessage error={error} />
      <Panel label="JSON Lines input">
        <Editor aria-label="JSON Lines input" value={input} placeholder="Paste one JSON value per line" className="sm:min-h-40!" onChange={(event) => {
          cancelRead();
          setInput(event.target.value);
          setError("");
          setPreview(null);
        }} onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            cancelRead();
            parse(input);
          }
        }} />
        {reading && <p className="panel-foot" role="status">Reading file…</p>}
      </Panel>
      {preview && (
        <Panel label="Records" className="mt-4" actions={<DownloadButton text={output} filename="filtered.jsonl" />}>
          {preview.invalidLines.length > 0 && (
            <div className="border-b px-3 py-2 text-sm text-destructive sm:px-4" role="status">
              {preview.invalidLines.length.toLocaleString()} {preview.invalidLines.length === 1 ? "line has" : "lines have"} invalid JSON.{" "}
              {preview.invalidLines.length === 1 ? "Line " : "Lines "}
              {preview.invalidLines.slice(0, 50).join(", ")}
              {preview.invalidLines.length > 50 ? ", …" : "."}
              {preview.invalidLines.length > 50 && (
                <details className="mt-1">
                  <summary className="cursor-pointer">Show all invalid line numbers</summary>
                  <p className="max-h-40 overflow-auto py-1">{preview.invalidLines.join(", ")}</p>
                </details>
              )}
            </div>
          )}
          <div className="panel-body flex flex-wrap items-end gap-3">
            <Field className="w-auto min-w-0 max-w-full">
              <FieldLabel htmlFor="json-lines-field">Search field</FieldLabel>
              <NativeSelect id="json-lines-field" className="max-w-full" value={field} onChange={(event) => {
                setField(event.target.value);
                setPage(0);
              }}>
                <NativeSelectOption value="">Entire record</NativeSelectOption>
                {preview.fields.map((key, index) => <NativeSelectOption key={key} value={index}>{key || "(empty key)"}</NativeSelectOption>)}
              </NativeSelect>
            </Field>
            <Field className="max-w-96 flex-[1_1_12rem]">
              <FieldLabel htmlFor="json-lines-search">Contains</FieldLabel>
              <Input id="json-lines-search" type="search" value={query} onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }} />
            </Field>
          </div>
          {pageRows.length ? (
            <div className="results-list border-t" tabIndex={0} role="region" aria-label="JSON Lines records">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    <th scope="col" className="w-16 px-3 py-2">Line</th>
                    <th scope="col" className="px-3 py-2">JSON value</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageRows.map((record) => (
                    <tr key={record.number}>
                      <th scope="row" className="px-3 py-2 align-top font-normal text-muted-foreground">{record.number}</th>
                      <td className="px-3 py-2 font-mono text-xs wrap-anywhere whitespace-pre-wrap">{record.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="panel-body border-t text-sm text-muted-foreground">
              {preview.records.length ? "No records match the filters." : "No valid JSON records to show."}
            </p>
          )}
          <div className="panel-foot items-center">
            <span role="status">{rows.length.toLocaleString()} of {preview.records.length.toLocaleString()} valid records</span>
            {pageCount > 1 && (
              <div className="control-actions">
                <Button type="button" size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
                <span>Page {page + 1} of {pageCount}</span>
                <Button type="button" size="sm" variant="outline" disabled={page + 1 === pageCount} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            )}
          </div>
        </Panel>
      )}
    </div>
  );
}
