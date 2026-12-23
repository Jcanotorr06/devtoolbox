import { parseTree, type Node, type ParseError } from "jsonc-parser";
import type { JsonValue } from "jsonpath-rfc9535";

type JsonObject = Record<string, JsonValue>;

function parseJson(input: string, label: string): JsonValue {
  const source = input.trim();
  if (!source) throw new Error(`Enter ${label}.`);
  try {
    return JSON.parse(source);
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : "";
    throw new Error(`Invalid ${label}.${detail}`);
  }
}

function isObject(value: JsonValue | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function propertyPath(path: string, key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key)
    ? `${path}.${key}`
    : `${path}[${JSON.stringify(key)}]`;
}

type JsonDiffEntry = {
  path: string;
  before: Node | undefined;
  after: Node | undefined;
};

export type JsonChange = {
  path: string;
  before: string | undefined;
  after: string | undefined;
  kind: "Added" | "Removed" | "Changed";
};

function readJsonTree(source: string, label: string): Node {
  if (!source.trim()) throw new Error(`Enter ${label}.`);
  const errors: ParseError[] = [];
  const tree = parseTree(source, errors, { disallowComments: true });
  const firstError = errors[0];
  if (firstError) {
    const lines = source.slice(0, firstError.offset).split(/\r\n?|\n/);
    throw new Error(`Invalid ${label} at line ${lines.length}, column ${lines.at(-1)!.length + 1}.`);
  }
  if (!tree) throw new Error(`Invalid ${label}.`);
  return tree;
}

function jsonFields(node: Node): Map<string, Node> {
  const fields = new Map<string, Node>();
  for (const property of node.children ?? []) {
    const [key, value] = property.children ?? [];
    if (typeof key?.value === "string" && value) fields.set(key.value, value);
  }
  return fields;
}

// Normalize the coefficient and exponent without converting the number to a float.
function decimalValue(literal: string): string {
  const negative = literal.startsWith("-");
  const [coefficient = "", exponent = "0"] = literal.slice(negative ? 1 : 0).split(/[eE]/);
  const [whole = "", fraction = ""] = coefficient.split(".");
  const digits = (whole + fraction).replace(/^0+/, "");
  if (!digits) return "0";
  const significant = digits.replace(/([1-9])0+$/, "$1");
  const scale = BigInt(exponent) + BigInt(digits.length - significant.length - fraction.length);
  return `${negative ? "-" : ""}${significant}e${scale}`;
}

function sourceAt(source: string, node: Node | undefined): string | undefined {
  return node && source.slice(node.offset, node.offset + node.length);
}

export function compareJson(original: string, modified: string): JsonChange[] {
  const changes: JsonChange[] = [];
  const pending: JsonDiffEntry[] = [{
    path: "$",
    before: readJsonTree(original, "original JSON"),
    after: readJsonTree(modified, "modified JSON"),
  }];

  while (pending.length) {
    const { path, before, after } = pending.pop()!;
    if (before?.type === "array" && after?.type === "array") {
      const originalItems = before.children ?? [];
      const modifiedItems = after.children ?? [];
      for (let index = Math.max(originalItems.length, modifiedItems.length) - 1; index >= 0; index--) {
        pending.push({ path: `${path}[${index}]`, before: originalItems[index], after: modifiedItems[index] });
      }
      continue;
    }

    if (before?.type === "object" && after?.type === "object") {
      const originalFields = jsonFields(before);
      const modifiedFields = jsonFields(after);
      const keys = Array.from(new Set([...originalFields.keys(), ...modifiedFields.keys()]));
      for (const key of keys.reverse()) {
        pending.push({
          path: propertyPath(path, key),
          before: originalFields.get(key),
          after: modifiedFields.get(key),
        });
      }
      continue;
    }

    const beforeText = sourceAt(original, before);
    const afterText = sourceAt(modified, after);
    if (beforeText === afterText) continue;
    if (before?.type === "number" && after?.type === "number") {
      if (decimalValue(beforeText!) === decimalValue(afterText!)) continue;
    } else if (before?.type === after?.type && before?.value === after?.value) {
      continue;
    }
    const kind = before === undefined ? "Added" : after === undefined ? "Removed" : "Changed";
    changes.push({ path, before: beforeText, after: afterText, kind });
  }
  return changes;
}

function jsonType(value: JsonValue): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function placeholders(value: string): Set<string> {
  const tokens = /(?<!\{)\{\{\s*([\w.-]+)\s*\}\}(?!\})|(?<!\{)\{\s*([\w.-]+)\s*\}(?!\})/g;
  const names = new Set<string>();
  for (const match of value.matchAll(tokens)) {
    const name = match[1] ?? match[2];
    if (name !== undefined) names.add(name);
  }
  return names;
}

export type TranslationIssue = {
  path: string;
  kind: "Missing" | "Empty" | "Type mismatch" | "Placeholders";
  detail: string;
};

type TranslationEntry = {
  path: string;
  before: JsonValue | undefined;
  after: JsonValue | undefined;
};

export function checkTranslation(source: string, translation: string): TranslationIssue[] {
  const before = parseJson(source, "source locale JSON");
  const after = parseJson(translation, "translated locale JSON");
  if (!isObject(before)) throw new Error("The source locale must be a JSON object.");
  if (!isObject(after)) throw new Error("The translated locale must be a JSON object.");

  const issues: TranslationIssue[] = [];
  const pending: TranslationEntry[] = [{ path: "$", before, after }];
  while (pending.length) {
    const item = pending.pop()!;
    const { path, before, after } = item;
    if (before === undefined) continue;
    if (after === undefined) {
      issues.push({ path, kind: "Missing", detail: "Add this entry to the translation." });
      continue;
    }

    const type = jsonType(before);
    if (type !== jsonType(after)) {
      issues.push({ path, kind: "Type mismatch", detail: `Expected ${type}, found ${jsonType(after)}.` });
      continue;
    }

    if (isObject(before) && isObject(after)) {
      for (const key of Object.keys(before).reverse()) {
        pending.push({
          path: propertyPath(path, key),
          before: before[key],
          after: Object.hasOwn(after, key) ? after[key] : undefined,
        });
      }
    } else if (Array.isArray(before) && Array.isArray(after)) {
      for (let index = before.length - 1; index >= 0; index--) {
        pending.push({ path: `${path}[${index}]`, before: before[index], after: after[index] });
      }
    } else if (typeof before === "string" && typeof after === "string") {
      if (!after.trim()) {
        issues.push({ path, kind: "Empty", detail: "The translated string is blank." });
        continue;
      }
      const expected = placeholders(before);
      const actual = placeholders(after);
      const missing = [...expected].filter((name) => !actual.has(name));
      const unexpected = [...actual].filter((name) => !expected.has(name));
      if (missing.length || unexpected.length) {
        const detail = [
          missing.length ? `Missing ${missing.map((name) => `{${name}}`).join(", ")}.` : "",
          unexpected.length ? `Unexpected ${unexpected.map((name) => `{${name}}`).join(", ")}.` : "",
        ].filter(Boolean).join(" ");
        issues.push({ path, kind: "Placeholders", detail });
      }
    }
  }
  return issues;
}
