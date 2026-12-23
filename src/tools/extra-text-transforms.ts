const ansiEscapes: Record<string, string> = {
  a: "\u0007",
  b: "\b",
  e: "\u001B",
  E: "\u001B",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
  v: "\v",
  "\\": "\\",
  "'": "'",
  '"': '"',
  "?": "?",
};

function splitCurlCommand(command: string) {
  const windows = /(?:^|\s)\^"|\^\r?\n/.test(command);
  const input = windows
    ? command.replace(
        /\^(?:\r?\n|([\s\S]))/g,
        (_, escaped: string | undefined) => escaped ?? "",
      )
    : command;
  const tokens: string[] = [];
  let token = "";
  let started = false;
  let quote: "'" | '"' | "ansi" | undefined;

  for (let index = 0; index < input.length; index++) {
    const character = input[index]!;
    const next = input[index + 1];

    if (!quote && /\s/u.test(character)) {
      if (started) tokens.push(token);
      token = "";
      started = false;
      continue;
    }
    if (!windows && !quote && character === "$" && next === "'") {
      quote = "ansi";
      started = true;
      index++;
      continue;
    }
    if (character === '"' || (!windows && character === "'")) {
      if (!quote) {
        quote = character;
        started = true;
        continue;
      }
      if (quote === character || (quote === "ansi" && character === "'")) {
        quote = undefined;
        continue;
      }
    }
    if (windows && character === "\\" && quote === '"') {
      let end = index;
      while (input[end] === "\\") end++;
      const length = end - index;
      if (input[end] === '"') {
        token += "\\".repeat(Math.floor(length / 2));
        if (length % 2) token += '"';
        else quote = undefined;
        index = end;
      } else {
        token += "\\".repeat(length);
        index = end - 1;
      }
      continue;
    }
    if (!windows && character === "\\" && quote !== "'") {
      if (quote !== "ansi" && (next === "\n" || next === "\r")) {
        index += next === "\r" && input[index + 2] === "\n" ? 2 : 1;
        continue;
      }
      if (next === undefined)
        throw new Error("Finish the trailing escape in the cURL command.");
      if (quote === "ansi") {
        if (!Object.hasOwn(ansiEscapes, next))
          throw new Error("Use literal text or a standard Bash character escape.");
        token += ansiEscapes[next];
        index++;
        continue;
      }
      if (!quote || (quote === '"' && /["\\$`]/.test(next))) {
        token += next;
        started = true;
        index++;
        continue;
      }
    }
    if (!windows && quote !== "'" && quote !== "ansi") {
      if (
        (character === "$" && next && /[\w{([?*!@#$-]/.test(next)) ||
        character === "`"
      )
        throw new Error("Replace shell substitutions with their literal values.");
      if (!quote && /[;&|<>]/.test(character))
        throw new Error("Paste a single cURL command and quote its URL and arguments.");
    }

    token += character;
    started = true;
  }
  if (quote) throw new Error("Close the quoted argument in the cURL command.");
  if (started) tokens.push(token);
  return tokens;
}

const httpToken = /^[!#$%&'*+.^_`|~\w-]+$/;

function encodeCurlData(value: string) {
  const equals = value.indexOf("=");
  if (equals < 0 && value.includes("@"))
    throw new Error("Paste the request body inline to convert a file-based argument.");
  const name = equals > 0 ? value.slice(0, equals + 1) : "";
  const encoded = encodeURIComponent(value.slice(equals + 1))
    .replaceAll("%20", "+")
    .replace(
      /[!'()*]/g,
      (character) => "%" + character.charCodeAt(0).toString(16).toUpperCase(),
    );
  return name + encoded;
}

function curlToFetch(input: string) {
  const [command, ...args] = splitCurlCommand(input);
  if (!command || !/^curl(?:\.exe)?$/i.test(command))
    throw new Error("Paste a command starting with curl.");

  const urls: string[] = [];
  const headers: [string, string][] = [];
  const explicitHeaders = new Set<string>();
  let body = "";
  let hasData = false;
  let method: string | undefined;
  let head = false;
  let useQuery = false;
  let followRedirects = false;
  let json = false;

  function addHeader(name: string, value?: string) {
    if (!httpToken.test(name) || value?.includes("\r") || value?.includes("\n"))
      throw new Error("Use valid HTTP header names and single-line values.");
    explicitHeaders.add(name.toLowerCase());
    if (value !== undefined) headers.push([name, value]);
  }

  const argumentsIterator = args.values();
  for (const arg of argumentsIterator) {
    if (arg === "--") {
      for (const positional of argumentsIterator) urls.push(positional);
      break;
    }
    if (!arg.startsWith("-")) {
      urls.push(arg);
      continue;
    }

    const attachedLong = arg.startsWith("--") ? arg.indexOf("=") : -1;
    const attachedShort = /^-[XHdbAe].+/.test(arg) ? 2 : -1;
    const separator = Math.max(attachedLong, attachedShort);
    const option = separator < 0 ? arg : arg.slice(0, separator);
    const attachedValue =
      separator < 0
        ? undefined
        : arg.slice(separator + (attachedLong >= 0 ? 1 : 0));
    let consumedValue = false;
    function argument() {
      const value = attachedValue ?? argumentsIterator.next().value;
      if (value === undefined) throw new Error(`Enter a value for ${option}.`);
      consumedValue = true;
      return value;
    }

    switch (option) {
      case "--url":
        urls.push(argument());
        break;
      case "-X":
      case "--request":
        method = argument();
        if (!httpToken.test(method)) throw new Error("Enter a valid HTTP method.");
        break;
      case "-H":
      case "--header": {
        const header = argument();
        const colon = header.indexOf(":");
        if (colon < 0) {
          if (!header.endsWith(";"))
            throw new Error("Enter each header as a name followed by a colon and value.");
          addHeader(header.slice(0, -1), "");
        } else {
          addHeader(header.slice(0, colon), header.slice(colon + 1).trim() || undefined);
        }
        break;
      }
      case "-b":
      case "--cookie": {
        const cookie = argument();
        if (!cookie.includes("="))
          throw new Error("Enter cookie values inline as name=value.");
        addHeader("Cookie", cookie);
        break;
      }
      case "-A":
      case "--user-agent":
        addHeader("User-Agent", argument());
        break;
      case "-e":
      case "--referer":
        addHeader("Referer", argument());
        break;
      case "-d":
      case "--data":
      case "--data-ascii":
      case "--data-raw":
      case "--data-binary":
      case "--data-urlencode":
      case "--json": {
        const value = argument();
        if (
          option !== "--data-raw" &&
          option !== "--data-urlencode" &&
          value.startsWith("@")
        )
          throw new Error("Paste the request body inline to convert a file-based argument.");
        const part = option === "--data-urlencode" ? encodeCurlData(value) : value;
        if (body && option !== "--json") body += "&";
        body += part;
        hasData = true;
        if (option === "--json") json = true;
        break;
      }
      case "-G":
      case "--get":
        useQuery = true;
        break;
      case "-I":
      case "--head":
        head = true;
        break;
      case "-L":
      case "--location":
        followRedirects = true;
        break;
      case "-s":
      case "-S":
      case "-sS":
      case "--silent":
      case "--show-error":
      case "--compressed":
        break;
      default:
        throw new Error(`Unsupported cURL option: ${option}.`);
    }
    if (attachedValue !== undefined && !consumedValue)
      throw new Error(`${option} takes no value.`);
  }

  let url = urls[0];
  if (!url || urls.length !== 1) throw new Error("Enter exactly one request URL.");
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Enter an absolute HTTP or HTTPS URL.");
  }
  if (!["http:", "https:"].includes(parsed.protocol))
    throw new Error("Enter an absolute HTTP or HTTPS URL.");
  if (parsed.username || parsed.password)
    throw new Error("Use a URL without embedded credentials.");

  method ??= head ? "HEAD" : hasData && !useQuery ? "POST" : "GET";
  if (/^(?:connect|trace|track)$/i.test(method))
    throw new Error("Fetch does not support the " + method + " method.");
  if (useQuery && body) {
    const hash = url.indexOf("#");
    const prefix = hash < 0 ? url : url.slice(0, hash);
    const suffix = hash < 0 ? "" : url.slice(hash);
    const separator = prefix.endsWith("?") || prefix.endsWith("&")
      ? "" : prefix.includes("?") ? "&" : "?";
    url = prefix + separator + body + suffix;
  }
  const hasBody = hasData && !useQuery;
  if (hasBody && /^(?:get|head)$/i.test(method))
    throw new Error("Fetch requires GET and HEAD requests to have an empty body.");

  if (hasBody && !explicitHeaders.has("content-type")) {
    headers.push([
      "Content-Type",
      json ? "application/json" : "application/x-www-form-urlencoded",
    ]);
  }
  if (json && !explicitHeaders.has("accept")) headers.push(["Accept", "application/json"]);

  const options = [`  method: ${JSON.stringify(method)}`];
  if (headers.length) {
    const entries = headers.map((header) => `    ${JSON.stringify(header)},`).join("\n");
    options.push(`  headers: [\n${entries}\n  ]`);
  }
  if (hasBody) {
    const literal = JSON.stringify(body);
    const bodySource = headers.some(([name]) => name.toLowerCase() === "content-type")
      ? literal : `new TextEncoder().encode(${literal})`;
    options.push(`  body: ${bodySource}`);
  }
  if (!followRedirects) options.push('  redirect: "manual"');

  return {
    text: `const response = await fetch(${JSON.stringify(url)}, {\n${options.join(",\n")},\n});`,
    note: headers.some(([name]) =>
      /^(?:(?:cookie|host|origin|referer|user-agent|content-length|accept-encoding)$|sec-)/i.test(name),
    ) ? "Browsers control some of these headers, including cookies and request metadata." : undefined,
  };
}

type Primitive = "string" | "number" | "boolean" | "null";
type Shape = {
  primitives?: Set<Primitive>;
  object?: { samples: number; fields: Map<string, { samples: number; shape: Shape }> };
  elements?: Shape;
};

function includeSample(shape: Shape, value: unknown, depth = 0) {
  if (depth > 100) throw new Error("Use JSON with up to 100 levels of nesting.");
  if (Array.isArray(value)) {
    shape.elements ??= {};
    for (const element of value) includeSample(shape.elements, element, depth + 1);
  } else if (value !== null && typeof value === "object") {
    const object = (shape.object ??= { samples: 0, fields: new Map() });
    object.samples++;
    for (const [name, property] of Object.entries(value)) {
      let field = object.fields.get(name);
      if (!field) {
        field = { samples: 0, shape: {} };
        object.fields.set(name, field);
      }
      field.samples++;
      includeSample(field.shape, property, depth + 1);
    }
  } else {
    const primitive = value === null ? "null" : (typeof value as Primitive);
    (shape.primitives ??= new Set()).add(primitive);
  }
}

function printShape(shape: Shape, indent = ""): string {
  const types: string[] = Array.from(shape.primitives ?? []);
  if (shape.object) {
    const { fields, samples } = shape.object;
    const inner = indent + "  ";
    const properties = Array.from(fields, ([name, field]) => {
      const key = /^[$A-Z_a-z][$\w]*$/.test(name) ? name : JSON.stringify(name);
      const optional = field.samples < samples ? "?" : "";
      return `${inner}${key}${optional}: ${printShape(field.shape, inner)};`;
    });
    types.push(properties.length
      ? `{\n${properties.join("\n")}\n${indent}}`
      : "Record<string, never>");
  }
  if (shape.elements) types.push(`Array<${printShape(shape.elements, indent)}>`);
  return types.join(" | ") || "unknown";
}

function jsonToTypeScript(input: string) {
  const shape: Shape = {};
  includeSample(shape, JSON.parse(input));
  return `export type Root = ${printShape(shape)};`;
}

function cleanText(input: string, mode: string) {
  const lineBreak = /\r\n|\r|\n/;
  const ending = input.match(lineBreak)?.[0] ?? "\n";
  const hasFinalBreak = input.endsWith("\n") || input.endsWith("\r");
  const cleanAll = mode === "clean" || mode === "clean-sort";
  let lines = input.split(lineBreak);
  if (hasFinalBreak) lines.pop();
  if (cleanAll || mode === "trim") lines = lines.map((line) => line.trim());
  if (cleanAll || mode === "remove-blanks") lines = lines.filter((line) => line.trim());
  if (cleanAll || mode === "deduplicate") lines = Array.from(new Set(lines));
  if (mode === "sort" || mode === "clean-sort") lines.sort();
  return lines.join(ending) + (hasFinalBreak && lines.length ? ending : "");
}

const htmlEntities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const visibleWhitespace: Record<string, string> = {
  "\\": "\\\\",
  " ": "\\x20",
  "\r": "\\r",
  "\n": "\\n\n",
  "\t": "\\t",
  "\v": "\\v",
  "\f": "\\f",
};

function escapeString(input: string, mode: string) {
  if (mode === "html") return input.replace(/[&<>"']/g, (character) => htmlEntities[character]!);
  if (mode === "whitespace") {
    return input.replace(/[\s\\]/gu, (character) =>
      visibleWhitespace[character] ??
      `\\u${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`,
    );
  }

  const quoted = JSON.stringify(input);
  if (mode === "javascript") {
    const content = quoted.slice(1, -1)
      .replaceAll('\\"', '"')
      .replaceAll("'", "\\'")
      .replaceAll("\u2028", "\\u2028")
      .replaceAll("\u2029", "\\u2029");
    return `'${content}'`;
  }
  return quoted;
}

export const extraTextTransforms = {
  "curl-fetch": {
    example: `curl 'https://example.com/api/tasks' -H 'Content-Type: application/json' --data-raw '{"title":"Write examples"}'`,
    filename: "request.js",
    hint: "Paste a cURL command copied from DevTools. The output is a JavaScript snippet.",
    options: [],
    run: curlToFetch,
  },
  "json-typescript": {
    example: `[
  { "id": 1, "name": "Ada", "profile": { "active": true } },
  { "id": 2, "name": "Grace", "profile": { "active": false, "city": "New York" }, "tags": ["engineering"] }
]`,
    filename: "types.ts",
    options: [],
    run: jsonToTypeScript,
  },
  "text-cleaner": {
    example: "  beta    \nalpha\n\n beta\n  gamma\nalpha",
    options: [
      { value: "clean", label: "Trim, remove blanks, and deduplicate" },
      { value: "trim", label: "Trim lines" },
      { value: "remove-blanks", label: "Remove blank lines" },
      { value: "deduplicate", label: "Remove duplicates" },
      { value: "sort", label: "Sort ascending" },
      { value: "clean-sort", label: "Clean and sort" },
    ],
    run: cleanText,
  },
  "string-escaper": {
    example: 'Name\tValue\n"Title"\t<draft> & notes',
    options: [
      { value: "json", label: "JSON string" },
      { value: "javascript", label: "JavaScript string literal" },
      { value: "html", label: "HTML entities" },
      { value: "whitespace", label: "Visible whitespace" },
    ],
    run: escapeString,
  },
};
