import assert from "node:assert/strict";
import { test } from "node:test";
import { compareEnvFiles, envReport, inspectEnvFile, maskEnvFile } from "./env-compare.ts";
import { checkTranslation, compareJson } from "./structured-comparison.ts";

test("JSON diff compares values at paths independently of object key order", () => {
  const original = '{"items":[{"price":12,"sale price":null}],"currency":"USD","meta":{"version":1,"active":true}}';
  const modified = '{"meta":{"active":true,"version":1},"currency":"USD","items":[{"price":13},{"price":3}]}';
  assert.deepEqual(compareJson(original, modified), [
    { kind: "Changed", path: "$.items[0].price", before: "12", after: "13" },
    { kind: "Removed", path: '$.items[0]["sale price"]', before: "null", after: undefined },
    { kind: "Added", path: "$.items[1]", before: undefined, after: '{"price":3}' },
  ]);
  assert.deepEqual(compareJson("{}", '{"__proto__":1}'), [
    { kind: "Added", path: "$.__proto__", before: undefined, after: "1" },
  ]);
  assert.throws(() => compareJson("{}", "{"), /Invalid modified JSON/);
});

test("JSON diff preserves exact decimals and treats equivalent numeric spellings as equal", () => {
  const original = "[9007199254740992,1e999,1e-999,1.00,100e-1,-0,12.3e1000]";
  const modified = "[9007199254740993,2e999,2e-999,1e+0,10.0,0,123e999]";
  assert.deepEqual(compareJson(original, modified), [
    { kind: "Changed", path: "$[0]", before: "9007199254740992", after: "9007199254740993" },
    { kind: "Changed", path: "$[1]", before: "1e999", after: "2e999" },
    { kind: "Changed", path: "$[2]", before: "1e-999", after: "2e-999" },
  ]);
});

test(".env comparison skips quoted continuations and never includes values in the mask or report", () => {
  const actual = inspectEnvFile([
    "\uFEFF# Local settings",
    "export KEY=private",
    'MULTILINE="secret',
    "FAKE=inside",
    'closing" # a comment',
    "KEY=hidden",
    "not an assignment with a secret",
  ].join("\r\n"));
  const reference = inspectEnvFile("KEY=\nMISSING=\nMULTILINE=\nMISSING=other");
  const groups = compareEnvFiles(actual, reference);
  assert.deepEqual(actual.invalidLines, [7]);
  assert.deepEqual(actual.assignments, [{ key: "KEY", line: 2 }, { key: "MULTILINE", line: 3 }, { key: "KEY", line: 6 }]);
  assert.deepEqual(groups.map(({ label, rows }) => [label, rows]), [
    ["Missing from .env", [{ key: "MISSING" }]],
    ["Duplicates in .env", [{ key: "KEY", lines: [2, 6] }]],
    ["Duplicates in .env.example", [{ key: "MISSING", lines: [2, 4] }]],
  ]);
  assert.equal(maskEnvFile(actual), "KEY=••••••\nMULTILINE=••••••\nKEY=••••••");
  assert.equal(envReport(groups), "Missing from .env\nMISSING\n\nDuplicates in .env\nKEY\n\nDuplicates in .env.example\nMISSING");
});

test("translation checker finds missing entries, blank text, and renamed interpolation placeholders", () => {
  const source = JSON.stringify({ nav: ["Home", "Settings"], detail: "Hi {name}, {{ count }}", title: "Title", footer: "Bye {name}" });
  const translation = JSON.stringify({ nav: [" "], detail: "{{count}} pour {name}", title: null, footer: "Salut {user}" });
  assert.deepEqual(checkTranslation(source, translation), [
    { path: "$.nav[0]", kind: "Empty", detail: "The translated string is blank." },
    { path: "$.nav[1]", kind: "Missing", detail: "Add this entry to the translation." },
    { path: "$.title", kind: "Type mismatch", detail: "Expected string, found null." },
    { path: "$.footer", kind: "Placeholders", detail: "Missing {name}. Unexpected {user}." },
  ]);
});
