"use client";

import { FlaskConical } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  harFileLimit,
  harPhases,
  inspectHar,
  matchesHarView,
  type HarPreview,
  type HarView,
} from "@/tools/har";
import { ErrorMessage, errorText, Panel } from "./tool-controls";

const example = JSON.stringify({ log: { entries: [
  {
    startedDateTime: "2026-01-01T12:00:00.000Z",
    request: { method: "GET", url: "https://example.test/" },
    response: { status: 302, bodySize: 0, redirectURL: "https://example.test/dashboard" },
    time: 145,
    timings: { blocked: 5, dns: 20, connect: 40, send: 5, wait: 70, receive: 5 },
  },
  {
    startedDateTime: "2026-01-01T12:00:00.150Z",
    request: { method: "GET", url: "https://example.test/dashboard" },
    response: { status: 200, bodySize: 18214 },
    time: 240,
    timings: { send: 5, wait: 220, receive: 15 },
  },
  {
    startedDateTime: "2026-01-01T12:00:00.400Z",
    request: { method: "GET", url: "https://cdn.example.test/hero.webp" },
    response: { status: 200, bodySize: 1874000 },
    time: 915,
    timings: { dns: 30, connect: 80, send: 10, wait: 145, receive: 650 },
  },
  {
    startedDateTime: "2026-01-01T12:00:00.420Z",
    request: { method: "GET", url: "https://example.test/api/widgets" },
    response: { status: 503, bodySize: 1800 },
    time: 690,
    timings: { blocked: 40, send: 5, wait: 635, receive: 10 },
  },
] } });

const views = [
  { id: "all", label: "All" },
  { id: "slow", label: "Slow (500 ms+)" },
  { id: "redirects", label: "Redirects" },
  { id: "large", label: "Large (1 MiB+)" },
] as const;

const pageSize = 40;

function elapsed(milliseconds: number) {
  return milliseconds >= 1000
    ? `${(milliseconds / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 })} s`
    : `${milliseconds.toLocaleString(undefined, { maximumFractionDigits: 1 })} ms`;
}

function bodySize(bytes: number | undefined) {
  if (bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MiB`;
}

function Waterfall({ request, preview }: { request: HarPreview["requests"][number]; preview: HarPreview }) {
  const offset = request.start === undefined ? 0 : request.start - (preview.start ?? request.start);
  const phaseTotal = request.timings.reduce((sum, timing) => sum + timing.duration, 0);
  const summary = [
    request.start === undefined ? "Start time unavailable" : `Starts at ${elapsed(offset)}`,
    `Lasts ${elapsed(request.duration)}`,
    ...request.timings.map(({ phase, duration }) => `${phase.label} ${elapsed(duration)}`),
  ].join(". ");

  return (
    <div role="img" aria-label={summary} title={summary} className="relative h-4 min-w-36 rounded-sm bg-muted">
      <span className="absolute inset-y-0 flex min-w-px overflow-hidden rounded-sm bg-muted-foreground/50" style={{
        insetInlineStart: `${offset / preview.span * 100}%`,
        width: `${request.duration / preview.span * 100}%`,
      }}>
        {request.timings.map(({ phase, duration }) => (
          <span key={phase.key} style={{ background: phase.color, width: `${duration / Math.max(request.duration, phaseTotal) * 100}%` }} />
        ))}
      </span>
    </div>
  );
}

export default function HarWorkspace() {
  const [preview, setPreview] = useState<HarPreview | null>(null);
  const [sourceName, setSourceName] = useState("");
  const [host, setHost] = useState("");
  const [status, setStatus] = useState("");
  const [view, setView] = useState<HarView>("all");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const fileRead = useRef(0);

  const statuses = useMemo(() => {
    const distinct = new Set<number>();
    for (const request of preview?.requests ?? []) {
      if (request.status !== undefined) distinct.add(request.status);
    }
    return [...distinct].sort((a, b) => a - b);
  }, [preview]);

  const rows = useMemo(() => {
    if (!preview) return [];
    const hostQuery = host.trim().toLowerCase();
    return preview.requests.filter((request) =>
      request.host.toLowerCase().includes(hostQuery) &&
      (!status || String(request.status) === status) &&
      matchesHarView(request, view),
    );
  }, [preview, host, status, view]);
  const pageCount = Math.ceil(rows.length / pageSize);
  const pageRows = rows.slice(page * pageSize, (page + 1) * pageSize);

  function show(source: string, name: string) {
    setPage(0);
    setHost("");
    setStatus("");
    setView("all");
    try {
      setPreview(inspectHar(source));
      setSourceName(name);
      setError("");
    } catch (failure) {
      setPreview(null);
      setError(errorText(failure));
    }
  }

  async function importFile(file: File) {
    const request = ++fileRead.current;
    setPreview(null);
    if (file.size > harFileLimit) {
      setReading(false);
      setError("Choose a HAR file under 20 MiB.");
      return;
    }
    setReading(true);
    setError("");
    try {
      const source = await file.text();
      if (fileRead.current === request) show(source, file.name);
    } catch {
      if (fileRead.current === request) setError("Could not read the HAR file.");
    } finally {
      if (fileRead.current === request) setReading(false);
    }
  }

  return (
    <div>
      <div className="workspace-controls">
        <Field className="max-w-96 flex-[1_1_14rem]">
          <FieldLabel htmlFor="har-file">HAR file</FieldLabel>
          <Input id="har-file" type="file" accept=".har,.json,application/json" onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }} />
        </Field>
        <Button type="button" variant="outline" onClick={() => {
          fileRead.current++;
          setReading(false);
          show(example, "Example recording");
        }}>
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
      </div>
      <ErrorMessage error={error} />
      {reading && <p role="status" className="workspace-hint muted">Reading file…</p>}
      {!reading && !preview && !error && <p className="workspace-hint muted">Choose a HAR file exported from your browser’s Network panel.</p>}
      {preview && (
        <Panel label="Request waterfall">
          <div className="panel-body flex flex-wrap items-end gap-3">
            <Field className="max-w-96 flex-[1_1_14rem]">
              <FieldLabel htmlFor="har-host">Filter by host</FieldLabel>
              <Input id="har-host" type="search" value={host} onChange={(event) => {
                setHost(event.target.value);
                setPage(0);
              }} />
            </Field>
            <Field className="w-auto">
              <FieldLabel htmlFor="har-status">Status</FieldLabel>
              <NativeSelect id="har-status" value={status} onChange={(event) => {
                setStatus(event.target.value);
                setPage(0);
              }}>
                <NativeSelectOption value="">Any status</NativeSelectOption>
                {statuses.map((code) => <NativeSelectOption key={code} value={code}>{code || "0 (no response)"}</NativeSelectOption>)}
              </NativeSelect>
            </Field>
            <div aria-label="Request categories" className="control-actions">
              {views.map(({ id, label }) => (
                <Button key={id} type="button" size="sm" variant={view === id ? "default" : "outline"} aria-pressed={view === id} onClick={() => {
                  setView(id);
                  setPage(0);
                }}>{label}</Button>
              ))}
            </div>
          </div>
          {pageRows.length ? (
            <div className="results-list border-t" tabIndex={0} role="region" aria-label="HAR request timings">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-muted">
                  <tr>
                    <th scope="col" className="px-3 py-2">Request</th>
                    <th scope="col" className="px-3 py-2">Status</th>
                    <th scope="col" className="px-3 py-2 whitespace-nowrap">Body size</th>
                    <th scope="col" className="px-3 py-2">Duration</th>
                    <th scope="col" className="w-[40%] px-3 py-2">
                      <span className="flex justify-between gap-2"><span>0 ms</span><span>{elapsed(preview.span)}</span></span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageRows.map((request) => (
                    <tr key={request.id}>
                      <th scope="row" className="max-w-80 px-3 py-2 font-mono text-xs leading-relaxed font-normal wrap-anywhere">
                        <span className="block text-muted-foreground">{request.method} {request.host}</span>
                        {request.path}
                      </th>
                      <td className="px-3 py-2 font-mono text-xs">{request.status ?? "—"}</td>
                      <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">{bodySize(request.size)}</td>
                      <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">{elapsed(request.duration)}</td>
                      <td className="px-3 py-2"><Waterfall request={request} preview={preview} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="panel-body border-t text-sm text-muted-foreground">{preview.requests.length ? "No requests match the filters." : "This recording has no readable requests."}</p>}
          {pageRows.length > 0 && (
            <ul aria-label="Waterfall legend" className="panel-foot justify-start">
              {harPhases.map((phase) => (
                <li key={phase.key} className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-xs border border-foreground/30" style={{ background: phase.color }} />{phase.label}
                </li>
              ))}
            </ul>
          )}
          <div className="panel-foot items-center">
            <span role="status" className="wrap-anywhere">
              {sourceName} · {rows.length.toLocaleString()} of {preview.requests.length.toLocaleString()} requests
              {preview.skipped > 0 && ` · ${preview.skipped.toLocaleString()} unreadable`}
            </span>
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
