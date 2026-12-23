import type { ToolId } from "./catalog";
import { extraTextTransforms } from "./extra-text-transforms.ts";

type TransformResult = { text: string; note?: string; color?: string };
type TransformValue = string | TransformResult;

type TransformTool = {
  example: string;
  filename?: string;
  options: readonly { value: string; label: string; example?: string }[];
  hint?: string;
  run: (
    input: string,
    option: string,
  ) => TransformValue | Promise<TransformValue>;
};

const jsonOptions = [
  { value: "2", label: "2 spaces" },
  { value: "4", label: "4 spaces" },
  { value: "minify", label: "Minify" },
  { value: "validate", label: "Validate only" },
];
const duplex = [
  { value: "encode", label: "Encode" },
  { value: "decode", label: "Decode" },
] as const;
const sqlDialects = [
  { value: "sql", label: "Standard SQL" },
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "sqlite", label: "SQLite" },
  { value: "transactsql", label: "SQL Server" },
  { value: "bigquery", label: "BigQuery" },
] as const;

function decodeBase64(input: string, urlSafe: boolean) {
  const value = input.replace(/\s/g, "");
  const pattern = urlSafe ? /^[\w-]*={0,2}$/ : /^[a-z\d+/]*={0,2}$/i;
  if (!pattern.test(value)) throw new Error("Enter valid Base64 text.");
  const normalized = urlSafe
    ? value.replace(/-/g, "+").replace(/_/g, "/")
    : value;
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      Uint8Array.from(atob(normalized), (byte) => byte.charCodeAt(0)),
    );
  } catch {
    throw new Error("Enter valid Base64 that encodes UTF-8 text.");
  }
}

function encodeBase64(input: string, urlSafe: boolean) {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const result = btoa(binary);
  return urlSafe
    ? result.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
    : result;
}

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

async function formatJson(input: string, option: string) {
  JSON.parse(input);
  if (option === "validate") return { text: input, note: "Valid JSON" };
  if (option === "minify") {
    const text = input.replace(/"(?:\\[\s\S]|[^"\\])*"|[ \r\n\t]+/g, (token) =>
      token.startsWith('"') ? token : "",
    );
    return { text, note: "Valid JSON" };
  }
  const { applyEdits, format } = await import("jsonc-parser");
  const edits = format(input, undefined, {
    insertSpaces: true,
    tabSize: Number(option),
    eol: "\n",
  });
  return { text: applyEdits(input, edits), note: "Valid JSON" };
}

function convertTimestamp(input: string, mode: string) {
  const value = input.trim();
  let milliseconds: number;
  if (mode === "iso") {
    const iso =
      /^(\d{4}|[+-]\d{6})-(\d\d)-(\d\d)(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/i;
    const parts = value.match(iso);
    if (!parts)
      throw new Error(
        "Use an ISO date or a date and time with an explicit UTC offset.",
      );
    const calendarDate = new Date(0);
    calendarDate.setUTCFullYear(
      Number(parts[1]),
      Number(parts[2]) - 1,
      Number(parts[3]),
    );
    if (
      calendarDate.getUTCMonth() !== Number(parts[2]) - 1 ||
      calendarDate.getUTCDate() !== Number(parts[3])
    ) {
      throw new Error("Enter a valid calendar date.");
    }
    milliseconds = Date.parse(value);
  } else {
    if (
      !/^[+-]?\d+(?:\.\d{1,3})?$/.test(value) ||
      (mode === "milliseconds" && value.includes("."))
    ) {
      throw new Error("Enter a Unix timestamp in the selected unit.");
    }
    milliseconds =
      mode === "milliseconds"
        ? Number(value)
        : Math.round(Number(value) * 1000);
  }
  const date = new Date(milliseconds);
  if (Number.isNaN(date.getTime()))
    throw new Error("This date is outside the supported range.");
  return [
    "Unix seconds       " + date.getTime() / 1000,
    "Unix milliseconds  " + date.getTime(),
    "ISO 8601 (UTC)      " + date.toISOString(),
    "UTC                " + date.toUTCString(),
  ].join("\n");
}

const digits = "0123456789abcdefghijklmnopqrstuvwxyz";
const bases = [
  { value: "10", label: "Decimal (10)" },
  { value: "2", label: "Binary (2)", example: "11111111" },
  { value: "8", label: "Octal (8)", example: "377" },
  { value: "16", label: "Hexadecimal (16)", example: "ff" },
];

function convertBase(input: string, option: string) {
  const base = Number(option);
  const match = /^([+-]?)([a-z\d]+)$/i.exec(input.trim());
  if (!match?.[2] || match[2].length > 4096)
    throw new Error("Enter an integer of up to 4,096 digits.");
  const prefix = { 2: /^0b/i, 8: /^0o/i, 16: /^0x/i }[base];
  const value = prefix ? match[2].replace(prefix, "") : match[2];
  if (!value) throw new Error("Enter digits after the base prefix.");
  let number = 0n;
  for (const character of value.toLowerCase()) {
    const digit = digits.indexOf(character);
    if (digit >= base) throw new Error("A digit is outside the selected base.");
    number = number * BigInt(base) + BigInt(digit);
  }
  if (match[1] === "-") number = -number;
  return [
    "Binary       " + number.toString(2),
    "Octal        " + number.toString(8),
    "Decimal      " + number.toString(10),
    "Hexadecimal  " + number.toString(16),
  ].join("\n");
}

function inspectJwt(input: string) {
  const parts = input.trim().split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1])
    throw new Error(
      "Enter a compact JWT with a header, payload, and signature segment.",
    );
  const header: unknown = JSON.parse(decodeBase64(parts[0], true));
  const payload: unknown = JSON.parse(decodeBase64(parts[1], true));
  for (const value of [header, payload]) {
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error("JWT header and payload must be JSON objects.");
  }
  return pretty({ header, payload });
}

function parseUrl(input: string) {
  const url = new URL(input.trim());
  return pretty({
    protocol: url.protocol,
    origin: url.origin,
    host: url.hostname,
    port: url.port,
    path: url.pathname,
    fragment: url.hash.slice(1),
    query: Array.from(url.searchParams, ([name, value]) => ({ name, value })),
  });
}

async function convertColor(input: string): Promise<TransformResult> {
  const { default: Color } = await import("colorjs.io");
  const color = new Color(input.trim());
  const rgb = color.to("srgb");
  rgb.toGamut({ method: "clip", space: "srgb" });
  const alpha = Math.min(1, Math.max(0, rgb.alpha));
  rgb.alpha = alpha;
  const decimal = (number: number) => Number(number.toFixed(3));
  const [red, green, blue] = rgb.coords.map((channel) =>
    decimal((channel ?? 0) * 255),
  );
  const [hue, saturation, lightness] = rgb
    .to("hsl")
    .coords.map((channel) => decimal(channel ?? 0));
  const hex = rgb.toString({ format: "hex", collapse: false }).toUpperCase();
  const opacity = alpha < 1 ? " / " + decimal(alpha) : "";
  return {
    color: hex,
    text: [
      hex,
      "rgb(" + [red, green, blue].join(" ") + opacity + ")",
      "hsl(" + hue + " " + saturation + "% " + lightness + "%" + opacity + ")",
    ].join("\n"),
  };
}

async function convertCsv(input: string, option: string) {
  const { default: Papa } = await import("papaparse");
  if (option === "to-csv") {
    const records: unknown = JSON.parse(input);
    if (
      !Array.isArray(records) ||
      records.some(
        (record) =>
          !record || typeof record !== "object" || Array.isArray(record),
      )
    ) {
      throw new Error("Enter a JSON array of objects.");
    }
    const rows = records as Record<string, unknown>[];
    const fields = [...new Set(rows.flatMap(Object.keys))];
    if (rows.length && fields.length === 0)
      throw new Error("Add at least one column to the records.");
    return Papa.unparse({
      fields,
      data: rows.map((row) =>
        fields.map((field) => {
          const value = Object.hasOwn(row, field) ? row[field] : null;
          return value !== null && typeof value === "object"
            ? JSON.stringify(value)
            : value;
        }),
      ),
    });
  }
  const result = Papa.parse(input, {
    delimiter: option === "tsv" ? "\t" : ",",
    skipEmptyLines: true,
  });
  const error = result.errors[0];
  if (error) throw new Error(error.message);
  const [fields, ...rows] = result.data as string[][];
  if (
    !fields?.length ||
    fields.some((field) => !field.trim()) ||
    new Set(fields).size !== fields.length
  ) {
    throw new Error("Use unique, nonempty labels in the header row.");
  }
  return pretty(
    rows.map((row, index) => {
      if (row.length !== fields.length)
        throw new Error(
          "Data row " +
            (index + 1) +
            " has a different number of columns than the header.",
        );
      return Object.fromEntries(
        fields.map((field, column) => [field, row[column]]),
      );
    }),
  );
}

export const transforms = {
  ...extraTextTransforms,
  json: {
    example:
      '{"project":"Dev Toolbox","browserOnly":true,"tools":["format","convert","generate"]}',
    options: jsonOptions,
    run: formatJson,
  },
  base64: {
    example: "Hello, developer! 👋",
    options: [
      duplex[0],
      { ...duplex[1], example: "SGVsbG8sIGRldmVsb3BlciEg8J+Riw==" },
      { value: "url-encode", label: "Encode Base64URL" },
      {
        value: "url-decode",
        label: "Decode Base64URL",
        example: "SGVsbG8sIGRldmVsb3BlciEg8J-Riw",
      },
    ],
    run: (input, mode) =>
      mode.endsWith("decode")
        ? decodeBase64(input, mode.startsWith("url-"))
        : encodeBase64(input, mode.startsWith("url-")),
  },
  url: {
    example: "hello world + coffee ☕",
    options: [
      duplex[0],
      { ...duplex[1], example: "hello%20world%20%2B%20coffee%20%E2%98%95" },
      { value: "form-encode", label: "Encode form value" },
      {
        value: "form-decode",
        label: "Decode form value",
        example: "hello+world+%2B+coffee",
      },
    ],
    run: (input, mode) => {
      if (mode === "form-decode")
        return decodeURIComponent(input.replace(/\+/g, " "));
      if (mode === "form-encode")
        return new URLSearchParams({ value: input }).toString().slice(6);
      return mode === "decode"
        ? decodeURIComponent(input)
        : encodeURIComponent(input);
    },
  },
  "url-parser": {
    example: "https://example.com/api/items?tag=css&tag=js#results",
    options: [],
    run: parseUrl,
  },
  jwt: {
    example:
      "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJkZW1vIiwiaWF0IjoxNzAwMDAwMDAwfQ.",
    options: [],
    hint: "Decoded claims are unverified.",
    run: inspectJwt,
  },
  timestamp: {
    example: "1700000000",
    options: [
      { value: "seconds", label: "Unix seconds" },
      {
        value: "milliseconds",
        label: "Unix milliseconds",
        example: "1700000000000",
      },
      { value: "iso", label: "ISO 8601", example: "2023-11-14T22:13:20Z" },
    ],
    run: convertTimestamp,
  },
  base: { example: "255", options: bases, run: convertBase },
  color: { example: "#B5F269", options: [], run: convertColor },
  csv: {
    example: 'name,role\n"Ada Lovelace",developer\nGrace Hopper,engineer',
    options: [
      { value: "csv", label: "CSV → JSON" },
      {
        value: "tsv",
        label: "TSV → JSON",
        example: "name\trole\nAda\tdeveloper",
      },
      {
        value: "to-csv",
        label: "JSON → CSV",
        example: '[{"name":"Ada","role":"developer"}]',
      },
    ],
    run: convertCsv,
  },
  yaml: {
    example:
      "project: Dev Toolbox\nlocal: true\ntools:\n  - format\n  - convert",
    options: [
      { value: "to-json", label: "YAML → JSON" },
      {
        value: "to-yaml",
        label: "JSON → YAML",
        example: '{"project":"Dev Toolbox","local":true}',
      },
    ],
    run: async (input, mode) => {
      const yaml = await import("yaml");
      return mode === "to-yaml"
        ? yaml.stringify(JSON.parse(input))
        : pretty(yaml.parse(input, { maxAliasCount: 50 }));
    },
  },
  sql: {
    example:
      "select u.id,u.name,count(o.id) as orders from users u left join orders o on o.user_id=u.id where u.active=true group by u.id,u.name order by orders desc;",
    options: sqlDialects,
    run: async (input, mode) => {
      const { format } = await import("sql-formatter");
      const language =
        sqlDialects.find(({ value }) => value === mode)?.value ?? "sql";
      return format(input, { language, keywordCase: "upper" });
    },
  },
  hash: {
    example: "Dev Toolbox",
    options: [
      { value: "SHA-256", label: "SHA-256" },
      { value: "SHA-384", label: "SHA-384" },
      { value: "SHA-512", label: "SHA-512" },
    ],
    run: async (input, mode) => {
      if (!crypto.subtle)
        throw new Error("Hashing requires HTTPS or localhost.");
      const buffer = await crypto.subtle.digest(
        mode,
        new TextEncoder().encode(input),
      );
      return Array.from(new Uint8Array(buffer), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
    },
  },
} satisfies Partial<Record<ToolId, TransformTool>>;

export function transformConfig(id: keyof typeof transforms): TransformTool {
  return transforms[id];
}

export function isTransform(id: ToolId): id is keyof typeof transforms {
  return Object.hasOwn(transforms, id);
}
