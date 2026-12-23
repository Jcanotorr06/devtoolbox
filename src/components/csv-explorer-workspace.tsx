"use client";

import { Download, FlaskConical } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { exportCsv, previewCsv, type CsvPreview } from "@/tools/csv-explorer";
import { Editor, ErrorMessage, errorText, Panel } from "./tool-controls";

const example = `name,email,role
Ada,ada@example.com,Engineer
Grace,grace@example.com,Architect
Linus,linus@example.com
Katherine,katherine@example.com,Analyst`;

const pageSize = 50;

export default function CsvExplorerWorkspace() {
  const [input, setInput] = useState("");
  const [delimiter, setDelimiter] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [visible, setVisible] = useState<number[]>([]);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const [reading, setReading] = useState(false);
  const fileRead = useRef(0);

  const rows = useMemo(() => {
    const search = filter.trim().toLowerCase();
    if (!preview) return [];
    if (!search) return preview.rows;
    return preview.rows.filter(({ cells }) => cells.some((cell) => cell.toLowerCase().includes(search)));
  }, [preview, filter]);
  const pageCount = Math.ceil(rows.length / pageSize);
  const pageRows = rows.slice(page * pageSize, (page + 1) * pageSize);

  function parse(source: string, separator: string) {
    setError("");
    setFilter("");
    setPage(0);
    try {
      const next = previewCsv(source, separator);
      setVisible(next.headers.map((_, index) => index));
      setPreview(next);
    } catch (error) {
      setPreview(null);
      setError(errorText(error));
    }
  }

  function cancelRead() {
    fileRead.current++;
    setReading(false);
  }

  async function importFile(file: File) {
    const request = ++fileRead.current;
    setReading(true);
    setError("");
    try {
      const source = await file.text();
      if (fileRead.current !== request) return;
      setInput(source);
      parse(source, delimiter);
    } catch {
      if (fileRead.current === request) setError("Could not read the CSV file.");
    } finally {
      if (fileRead.current === request) setReading(false);
    }
  }

  function download() {
    if (!preview || !visible.length) return;
    const content = exportCsv(preview, rows, visible);
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "csv-export.csv";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      cancelRead();
      parse(input, delimiter);
    }}>
      <div className="workspace-controls">
        <Field className="flex-[1_1_14rem] max-w-96">
          <FieldLabel htmlFor="csv-file">CSV file</FieldLabel>
          <Input id="csv-file" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }} />
        </Field>
        <Field className="w-auto">
          <FieldLabel htmlFor="csv-delimiter">Delimiter</FieldLabel>
          <NativeSelect id="csv-delimiter" value={delimiter} onChange={(event) => {
            const next = event.target.value;
            cancelRead();
            setDelimiter(next);
            if (preview) parse(input, next);
            else setError("");
          }}>
            <NativeSelectOption value="">Auto-detect</NativeSelectOption>
            <NativeSelectOption value=",">Comma</NativeSelectOption>
            <NativeSelectOption value={"\t"}>Tab</NativeSelectOption>
            <NativeSelectOption value=";">Semicolon</NativeSelectOption>
          </NativeSelect>
        </Field>
        <div className="control-actions">
          <Button type="submit">Preview</Button>
          <Button type="button" variant="outline" onClick={() => {
            cancelRead();
            setInput(example);
            setDelimiter("");
            parse(example, "");
          }}>
            <FlaskConical data-icon="inline-start" /> Example
          </Button>
        </div>
      </div>
      <ErrorMessage error={error} />
      <Panel label="CSV input">
        <Editor aria-label="CSV input" value={input} placeholder="Paste CSV with column names in the first record" className="sm:min-h-40!" onChange={(event) => {
          cancelRead();
          setInput(event.target.value);
          setPreview(null);
          setError("");
        }} />
        {reading && <p className="panel-foot" role="status">Reading file…</p>}
      </Panel>
      {preview && (
        <Panel label="Table preview" className="mt-4" actions={
          <Button type="button" size="sm" variant="outline" disabled={!visible.length} onClick={download}>
            <Download data-icon="inline-start" /> Download CSV
          </Button>
        }>
          <div className="flex flex-wrap items-end gap-3 p-3 sm:px-4">
            <Field className="flex-[1_1_16rem]">
              <FieldLabel htmlFor="csv-filter">Filter rows</FieldLabel>
              <Input
                id="csv-filter"
                type="search"
                value={filter}
                placeholder="Search any column"
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
                onChange={(event) => {
                  setFilter(event.target.value);
                  setPage(0);
                }}
              />
            </Field>
            <p className="text-sm text-muted-foreground" role="status">
              {rows.length.toLocaleString()} of {preview.rows.length.toLocaleString()} rows
            </p>
          </div>
          <details className="border-t px-3 py-2 text-sm sm:px-4">
            <summary className="cursor-pointer select-none">Columns ({visible.length} of {preview.headers.length})</summary>
            <div className="control-actions mt-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setVisible(preview.headers.map((_, index) => index))}>Select all</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setVisible([])}>Clear selection</Button>
            </div>
            <div className="grid max-h-48 grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3 overflow-auto p-2">
              {preview.headers.map((header, index) => (
                <Field orientation="horizontal" key={index}>
                  <Checkbox id={`csv-column-${index}`} checked={visible.includes(index)} onCheckedChange={(checked) => {
                    setVisible((current) => checked
                      ? [...current, index].sort((a, b) => a - b)
                      : current.filter((column) => column !== index));
                  }} />
                  <FieldLabel htmlFor={`csv-column-${index}`} className="wrap-anywhere">{header || `Column ${index + 1}`}</FieldLabel>
                </Field>
              ))}
            </div>
          </details>
          {preview.uneven > 0 && (
            <p className="border-t px-3 py-2 text-sm text-destructive sm:px-4" role="status">
              {preview.uneven.toLocaleString()} {preview.uneven === 1 ? "row has" : "rows have"} a different number of cells than the header ({preview.headerWidth}).
            </p>
          )}
          {visible.length === 0 || pageRows.length === 0 ? (
            <p className="panel-body border-t text-sm text-muted-foreground">
              {visible.length === 0 ? "Select columns to show in the table." : "No rows to show."}
            </p>
          ) : (
            <div className="results-list border-t" tabIndex={0} role="region" aria-label="CSV data">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    <th scope="col" className="px-3 py-2">Record</th>
                    {visible.map((column) => (
                      <th key={column} scope="col" className="px-3 py-2 wrap-anywhere">{preview.headers[column] || `Column ${column + 1}`}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageRows.map(({ record, cells }) => (
                    <tr key={record}>
                      <th scope="row" className="px-3 py-2 align-top font-normal text-muted-foreground">
                        {record}
                        {cells.length !== preview.headerWidth && <span className="block text-xs whitespace-nowrap text-destructive">{cells.length} cells</span>}
                      </th>
                      {visible.map((column) => (
                        <td key={column} className="px-3 py-2 align-top font-mono text-xs wrap-anywhere whitespace-pre-wrap">{cells[column] ?? ""}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {visible.length > 0 && pageCount > 1 && (
            <div className="panel-foot items-center">
              <span role="status">Page {page + 1} of {pageCount}</span>
              <div className="control-actions">
                <Button type="button" size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button type="button" size="sm" variant="outline" disabled={page + 1 === pageCount} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </div>
          )}
        </Panel>
      )}
    </form>
  );
}
