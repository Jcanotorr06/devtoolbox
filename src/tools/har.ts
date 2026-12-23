export const harFileLimit = 20 * 1024 * 1024;
export const slowRequestMilliseconds = 500;
export const largeResponseBytes = 1024 * 1024;

export const harPhases = [
  { key: "blocked", label: "Blocked", color: "var(--muted-foreground)" },
  { key: "dns", label: "DNS", color: "var(--encode)" },
  { key: "connect", label: "Connect", color: "var(--convert)" },
  { key: "send", label: "Send", color: "var(--generate)" },
  { key: "wait", label: "Wait", color: "var(--inspect)" },
  { key: "receive", label: "Receive", color: "var(--positive)" },
] as const;

type HarTiming = { phase: (typeof harPhases)[number]; duration: number };
type HarRequest = {
  id: number;
  host: string;
  path: string;
  method: string;
  status: number | undefined;
  redirect: boolean;
  size: number | undefined;
  duration: number;
  start: number | undefined;
  timings: HarTiming[];
};

export type HarPreview = {
  requests: HarRequest[];
  skipped: number;
  start: number | undefined;
  span: number;
};

export type HarView = "all" | "slow" | "redirects" | "large";

function record(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
}

function nonnegative(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function parseRequest(value: unknown, id: number): HarRequest | undefined {
  const entry = record(value);
  const request = record(entry?.request);
  const response = record(entry?.response);
  if (!entry || !request || !response || typeof request.url !== "string") return;

  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  const timings = record(entry.timings);
  const phases = harPhases.flatMap((phase) => {
    const duration = nonnegative(timings?.[phase.key]);
    return duration === undefined || duration === 0 ? [] : [{ phase, duration }];
  });
  const start = typeof entry.startedDateTime === "string" ? Date.parse(entry.startedDateTime) : NaN;
  const status = nonnegative(response.status);
  const hasRedirectUrl = typeof response.redirectURL === "string" && response.redirectURL !== "";

  return {
    id,
    host: url.host || "(no host)",
    path: url.host ? url.pathname || "/" : url.protocol,
    method: typeof request.method === "string" ? request.method : "",
    status,
    redirect: hasRedirectUrl || [301, 302, 303, 307, 308].some((code) => code === status),
    size: nonnegative(response.bodySize) ?? nonnegative(record(response.content)?.size),
    duration: nonnegative(entry.time) ?? phases.reduce((sum, phase) => sum + phase.duration, 0),
    start: Number.isFinite(start) ? start : undefined,
    timings: phases,
  };
}

export function inspectHar(source: string): HarPreview {
  let data: unknown;
  try {
    data = JSON.parse(source.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Could not parse the HAR file as JSON.");
  }

  const entries = record(record(data)?.log)?.entries;
  if (!Array.isArray(entries)) throw new Error("The HAR file needs a log.entries array.");

  const requests: HarRequest[] = [];
  let start: number | undefined;
  let end: number | undefined;
  let longestUntimed = 0;
  for (const [index, entry] of entries.entries()) {
    const request = parseRequest(entry, index);
    if (!request) continue;
    requests.push(request);
    if (request.start === undefined) {
      longestUntimed = Math.max(longestUntimed, request.duration);
      continue;
    }
    start = Math.min(start ?? request.start, request.start);
    end = Math.max(end ?? request.start, request.start + request.duration);
  }

  return {
    requests,
    skipped: entries.length - requests.length,
    start,
    span: Math.max(1, (end ?? 0) - (start ?? 0), longestUntimed),
  };
}

export function matchesHarView(request: HarRequest, view: HarView) {
  switch (view) {
    case "slow":
      return request.duration >= slowRequestMilliseconds;
    case "redirects":
      return request.redirect;
    case "large":
      return (request.size ?? 0) >= largeResponseBytes;
    case "all":
      return true;
  }
}
