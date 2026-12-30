export const categories = [
  { id: "formatters", label: "Format" },
  { id: "converters", label: "Convert" },
  { id: "encoders", label: "Encode" },
  { id: "generators", label: "Generate" },
  { id: "inspectors", label: "Inspect" },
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
  {
    id: "curl-fetch",
    slug: "curl-to-fetch",
    name: "cURL to Fetch",
    category: "converters",
    icon: "terminal",
    description: "Convert a cURL command into a JavaScript fetch snippet.",
    keywords: "http request headers body devtools api javascript",
  },
  {
    id: "json-typescript",
    slug: "json-to-typescript",
    name: "JSON to TypeScript",
    category: "converters",
    icon: "code",
    description: "Infer TypeScript types from JSON and detect optional fields.",
    keywords: "interface api response types ts schema inference",
  },
  {
    id: "cron",
    slug: "cron-preview",
    name: "Cron Preview",
    category: "inspectors",
    icon: "calendar-clock",
    description: "Explain a cron expression and preview its next 10 runs in a time zone.",
    keywords: "crontab schedule expression timezone recurring jobs automation",
  },
  {
    id: "json-query",
    slug: "json-query",
    name: "JSON Query Playground",
    category: "inspectors",
    icon: "search",
    description: "Run a JSONPath query and copy matching values or paths.",
    keywords: "jsonpath query extract filter rfc9535 selector",
  },
  {
    id: "json-schema",
    slug: "json-schema-validator",
    name: "JSON Schema Validator",
    category: "inspectors",
    icon: "file-check",
    description: "Validate a JSON payload and see which fields fail the schema.",
    keywords: "draft 2020-12 ajv validation api contract data jsonschema",
  },
  {
    id: "text-cleaner",
    slug: "text-cleaner",
    name: "Text Cleaner",
    category: "formatters",
    icon: "eraser",
    description: "Trim, sort, and deduplicate lines or remove blank lines.",
    keywords: "whitespace remove duplicates unique sort line cleanup",
  },
  {
    id: "string-escaper",
    slug: "string-escaper",
    name: "String Escaper",
    category: "encoders",
    icon: "quotes",
    description: "Escape text for JSON, JavaScript, or HTML and reveal whitespace.",
    keywords: "escape quotes string literal newline entity whitespace",
  },
  {
    id: "csv-explorer",
    slug: "csv-explorer",
    name: "CSV Explorer",
    category: "inspectors",
    icon: "table",
    description: "Preview a CSV, flag irregular rows, and export filtered columns and rows.",
    keywords: "spreadsheet table headers filter select columns export csv",
  },
  {
    id: "unicode",
    slug: "unicode-inspector",
    name: "Unicode Inspector",
    category: "inspectors",
    icon: "scan-text",
    description: "Inspect code points, UTF-8 bytes, and invisible characters.",
    keywords: "emoji utf8 zero width space control codepoint surrogate",
  },
  {
    id: "contrast",
    slug: "color-contrast-checker",
    name: "Color Contrast Checker",
    category: "inspectors",
    icon: "contrast",
    description: "Preview two colors, measure their contrast, and copy the CSS.",
    keywords: "accessibility foreground background text color ratio css wcag",
  },
  {
    id: "fixture",
    slug: "fixture-generator",
    name: "Fixture Generator",
    category: "generators",
    icon: "flask",
    description: "Generate repeatable JSON or CSV test records from fields and a seed.",
    keywords: "mock fake sample data random seeded deterministic testing",
  },
  {
    id: "qr",
    slug: "qr-code-generator",
    name: "QR Code Generator",
    category: "generators",
    icon: "qr-code",
    description: "Turn a URL or text into a scannable QR code and download a PNG.",
    keywords: "qrcode barcode scan mobile link image png",
  },
  {
    id: "json-diff",
    slug: "json-diff",
    name: "JSON Diff",
    category: "inspectors",
    icon: "diff",
    description: "Compare JSON values by field and see what changed at each path.",
    keywords: "compare objects payload structural changes before after",
  },
  {
    id: "env-compare",
    slug: "env-compare",
    name: ".env Compare",
    category: "inspectors",
    icon: "files",
    description: "Compare .env files for missing, extra, and duplicate keys.",
    keywords: "dotenv environment variables .env.example config secrets compare",
  },
  {
    id: "semver",
    slug: "semver-playground",
    name: "npm SemVer Playground",
    category: "inspectors",
    icon: "package",
    description: "Check which versions satisfy an npm range and see how prereleases are handled.",
    keywords: "semantic versioning package dependency match caret tilde comparator beta",
  },
  {
    id: "har",
    slug: "har-inspector",
    name: "HAR Inspector",
    category: "inspectors",
    icon: "waterfall",
    description: "Inspect a browser network export, filter requests, and view their timing waterfall.",
    keywords: "http archive network devtools status host slow requests redirects size performance waterfall",
  },
  {
    id: "json-lines",
    slug: "json-lines-explorer",
    name: "JSON Lines Explorer",
    category: "inspectors",
    icon: "scan-text",
    description: "Filter JSON Lines records and find malformed lines in logs and data files.",
    keywords: "jsonl ndjson newline delimited json logs errors requestid",
  },
  {
    id: "gitignore",
    slug: "gitignore-tester",
    name: ".gitignore Tester",
    category: "inspectors",
    icon: "git-branch",
    description: "Test paths against .gitignore patterns and see which rule matches.",
    keywords: "git ignore glob patterns paths file directory negate exception check-ignore",
  },
  {
    id: "translation-check",
    slug: "translation-file-checker",
    name: "Translation File Checker",
    category: "inspectors",
    icon: "languages",
    description: "Compare locale files for missing keys, empty translations, and placeholder differences.",
    keywords: "i18n l10n localization internationalization translations compare json messages",
  },
  {
    id: "css-specificity",
    slug: "css-specificity-calculator",
    name: "CSS Specificity Calculator",
    category: "inspectors",
    icon: "calculator",
    description: "Compare CSS selectors and see what contributes to their specificity.",
    keywords: "cascade selector id class type pseudo scope is where not has",
  },
  {
    id: "css-clamp",
    slug: "css-clamp-generator",
    name: "CSS clamp() Generator",
    category: "generators",
    icon: "ruler",
    description: "Generate fluid CSS sizes between two viewport widths and preview the result.",
    keywords: "fluid typography responsive spacing font size viewport vw interpolation",
  },
  {
    id: "xml",
    slug: "xml-formatter",
    name: "XML Formatter",
    category: "formatters",
    icon: "code",
    description: "Format and minify XML or find well-formedness errors by line and column.",
    keywords: "xml markup pretty print beautify indent lint validate normalize",
  },
  {
    id: "image-converter",
    slug: "image-converter",
    name: "Image Converter",
    category: "converters",
    icon: "image",
    description: "Resize images locally and export PNG, JPEG, or WebP.",
    keywords: "picture photo jpg dimensions width height resize quality compression canvas",
  },
  {
    id: "color-shades",
    slug: "color-shades-generator",
    name: "Color Shades Generator",
    category: "generators",
    icon: "palette",
    description: "Generate tints and shades for an opaque CSS color and copy HEX, RGB, HSL, or CSS variables.",
    keywords: "color palette tints shades lighter darker mix css variables hex rgb hsl",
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
  const term = query.trim().toLowerCase().replace(/\s+/g, " ");
  const words = term.split(" ");
  const matches = candidates.filter((tool) => {
    const haystack =
      `${tool.name} ${tool.description} ${tool.keywords} ${toolCategory(tool).label}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
  if (!term) return matches;

  function rank(tool: Tool) {
    const name = tool.name.toLowerCase();
    if (name === term) return 2;
    return name.startsWith(term) ? 1 : 0;
  }

  return matches.sort((first, second) => rank(second) - rank(first));
}
