export const categories = [
  { id: "formatters", label: "Format", tone: "mint" },
  { id: "converters", label: "Convert", tone: "blue" },
  { id: "encoders", label: "Encode", tone: "violet" },
  { id: "generators", label: "Generate", tone: "amber" },
  { id: "inspectors", label: "Inspect", tone: "rose" },
] as const;

type Category = (typeof categories)[number]["id"];

export const tools = [
  {
    id: "json",
    slug: "json-formatter",
    name: "JSON Formatter",
    category: "formatters",
    icon: "braces",
    description: "Format, minify, and validate JSON.",
    keywords: "prettify beautify lint indent",
  },
  {
    id: "base64",
    slug: "base64",
    name: "Base64 Codec",
    category: "encoders",
    icon: "binary",
    description: "Encode text to Base64 and decode it back.",
    keywords: "base64url utf8 decoder",
  },
  {
    id: "regex",
    slug: "regex-tester",
    name: "Regex Tester",
    category: "inspectors",
    icon: "regex",
    description: "Test JavaScript patterns and inspect matches as you type.",
    keywords: "regular expression capture group",
  },
  {
    id: "timestamp",
    slug: "timestamp-converter",
    name: "Timestamp Converter",
    category: "converters",
    icon: "clock",
    description: "Convert between Unix timestamps and readable dates.",
    keywords: "epoch iso utc timezone milliseconds seconds",
  },
  {
    id: "uuid",
    slug: "uuid-generator",
    name: "UUID Generator",
    category: "generators",
    icon: "fingerprint",
    description: "Generate one or many random version 4 UUIDs.",
    keywords: "guid unique identifier batch",
  },
  {
    id: "diff",
    slug: "text-diff",
    name: "Text Diff",
    category: "inspectors",
    icon: "diff",
    description: "Compare two texts and see what changed line by line.",
    keywords: "compare changes git patch",
  },
  {
    id: "jwt",
    slug: "jwt-inspector",
    name: "JWT Inspector",
    category: "inspectors",
    icon: "ticket",
    description: "Read a JSON Web Token’s header and payload.",
    keywords: "jwt decode token claims expiration",
  },
  {
    id: "url",
    slug: "url-codec",
    name: "URL Codec",
    category: "encoders",
    icon: "link",
    description: "Percent-encode and decode URL components.",
    keywords: "uri percent query form decode",
  },
  {
    id: "yaml",
    slug: "yaml-json",
    name: "YAML ↔ JSON",
    category: "converters",
    icon: "files",
    description: "Convert configuration data between YAML and JSON.",
    keywords: "yml config kubernetes translate",
  },
  {
    id: "sql",
    slug: "sql-formatter",
    name: "SQL Formatter",
    category: "formatters",
    icon: "database",
    description: "Beautify SQL queries across common database dialects.",
    keywords: "postgres mysql sqlite bigquery query indent",
  },
  {
    id: "csv",
    slug: "csv-json",
    name: "CSV ↔ JSON",
    category: "converters",
    icon: "table",
    description: "Turn tabular CSV into JSON records and back.",
    keywords: "tsv spreadsheet delimiter records",
  },
  {
    id: "url-parser",
    slug: "url-parser",
    name: "URL Parser",
    category: "inspectors",
    icon: "globe",
    description: "Break a URL into its origin, path, and query parameters.",
    keywords: "uri search params components host querystring",
  },
  {
    id: "hash",
    slug: "hash-generator",
    name: "Hash Generator",
    category: "generators",
    icon: "hash",
    description: "Compute SHA-256, SHA-384, or SHA-512 digests.",
    keywords: "sha256 sha384 sha512 checksum web crypto",
  },
  {
    id: "color",
    slug: "color-converter",
    name: "Color Converter",
    category: "converters",
    icon: "palette",
    description: "Translate colors between HEX, RGB, and HSL.",
    keywords: "css hex rgb hsl alpha palette rgba hsla",
  },
  {
    id: "base",
    slug: "number-base",
    name: "Number Base Converter",
    category: "converters",
    icon: "calculator",
    description: "Convert integers across binary, octal, decimal, and hex.",
    keywords: "bigint radix hexadecimal 0x octal binary",
  },
  {
    id: "random",
    section: "generators",
    slug: "random-string",
    name: "Random String Generator",
    category: "generators",
    icon: "shuffle",
    description: "Generate random strings with a custom character set.",
    keywords: "password secure token random password alphabet",
  },
  {
    id: "css",
    section: "converters",
    slug: "css-unit-converter",
    name: "CSS Unit Converter",
    category: "converters",
    icon: "ruler",
    description: "Convert between px and rem with a custom root size.",
    keywords: "pixel rem css font size",
  },
  {
    id: "markdown",
    section: "others",
    slug: "markdown-editor",
    name: "Markdown Editor",
    category: "formatters",
    icon: "file",
    description: "Write Markdown with a live, side-by-side preview.",
    keywords: "gfm github readme latex math preview editor",
  },
  {
    id: "email",
    section: "generators",
    slug: "email",
    name: "Temporary Email",
    category: "generators",
    icon: "mail",
    description: "Receive test messages at a disposable email address.",
    keywords: "inbox maildrop address email testing",
  },
] as const satisfies readonly {
  id: string;
  slug: string;
  section?: string;
  name: string;
  category: Category;
  icon: string;
  description: string;
  keywords: string;
}[];

export type Tool = (typeof tools)[number];
export type ToolId = Tool["id"];

export const repository = "https://github.com/Jcanotorr06/devtoolbox";

export function toolSection(tool: Tool) {
  return "section" in tool ? tool.section : "tools";
}

export function toolHref(tool: Tool) {
  return `/${toolSection(tool)}/${tool.slug}`;
}

export function toolCategory(tool: Tool) {
  return categories.find((category) => category.id === tool.category)!;
}

export function searchTools(
  query: string,
  candidates: readonly Tool[] = tools,
) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return candidates.filter((tool) => {
    const haystack =
      `${tool.name} ${tool.description} ${tool.keywords} ${toolCategory(tool).label}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}
