import Ajv, { type AnySchemaObject, type ErrorObject } from "ajv";
import Ajv2019 from "ajv/dist/2019.js";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { exec, type JsonValue } from "jsonpath-rfc9535";

export type JsonInspectionTask =
  | { kind: "query"; payload: string; expression: string }
  | { kind: "schema"; payload: string; schema: string };

export type JsonInspectionResult =
  | { kind: "query"; count: number; values: string; paths: string }
  | { kind: "schema"; errors: { path: string; message: string }[] }
  | { kind: "error"; message: string };

function parseJson(input: string, label: string): JsonValue {
  if (!input.trim()) throw new Error(`Enter a ${label} to continue.`);
  try {
    return JSON.parse(input);
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : "";
    throw new Error(`Invalid ${label}.${detail}`);
  }
}

function queryPayload(payload: JsonValue, expression: string): JsonInspectionResult {
  if (!expression.trim()) throw new Error("Enter a JSONPath expression.");
  const values: JsonValue[] = [];
  const paths: string[] = [];
  exec(payload, expression.trim(), (value, path) => {
    values.push(value);
    // The library passes property names already escaped for normalized paths.
    paths.push("$" + path.map((part) => typeof part === "number" ? `[${part}]` : `['${part}']`).join(""));
  });
  return {
    kind: "query",
    count: values.length,
    values: JSON.stringify(values, null, 2),
    paths: JSON.stringify(paths, null, 2),
  };
}

function formatValidationError(error: ErrorObject) {
  const property = error.params.missingProperty
    ?? error.params.additionalProperty
    ?? error.params.unevaluatedProperty
    ?? error.params.propertyName
    ?? error.propertyName;
  const path = typeof property === "string"
    ? `${error.instancePath}/${property.replaceAll("~", "~0").replaceAll("/", "~1")}`
    : error.instancePath;
  return { path, message: error.message ?? `Failed ${error.keyword} validation.` };
}

function validatePayload(payload: JsonValue, source: string): JsonInspectionResult {
  const value = parseJson(source, "JSON Schema");
  if (typeof value !== "boolean" && (value === null || typeof value !== "object" || Array.isArray(value))) {
    throw new Error("A JSON Schema must be an object or a boolean.");
  }
  const schema = value as AnySchemaObject | boolean;
  const metadata = typeof schema === "object" ? schema : {};
  if (metadata.$async === true) throw new Error("Use a synchronous JSON Schema.");
  const options = { allErrors: true, ownProperties: true, strict: false, strictSchema: true };
  const draft = typeof metadata.$schema === "string" ? metadata.$schema.replace(/#$/, "") : metadata.$schema;
  let validator;
  switch (draft) {
    case "http://json-schema.org/draft-07/schema":
    case "https://json-schema.org/draft-07/schema":
      validator = new Ajv(options);
      if (draft.startsWith("https:") && typeof schema === "object") {
        schema.$schema = "http://json-schema.org/draft-07/schema#";
      }
      break;
    case "https://json-schema.org/draft/2019-09/schema":
      validator = new Ajv2019(options);
      break;
    case undefined:
    case "https://json-schema.org/draft/2020-12/schema":
      validator = new Ajv2020(options);
      break;
    default:
      throw new Error("Use JSON Schema Draft 7, 2019-09, or 2020-12.");
  }
  addFormats(validator);
  const validate = validator.compile(schema);
  const valid = validate(payload);
  return { kind: "schema", errors: valid ? [] : (validate.errors ?? []).map(formatValidationError) };
}

export function inspectJson(task: JsonInspectionTask): JsonInspectionResult {
  try {
    const payload = parseJson(task.payload, "JSON payload");
    return task.kind === "query"
      ? queryPayload(payload, task.expression)
      : validatePayload(payload, task.schema);
  } catch (error) {
    return { kind: "error", message: error instanceof Error ? error.message : "Unable to inspect this input." };
  }
}
