import assert from "node:assert/strict";
import { test } from "node:test";
import Papa from "papaparse";
import { analyzeContrast } from "./contrast.ts";
import { previewCron } from "./cron-preview.ts";
import { formatFixtures, generateFixtures } from "./fixtures.ts";
import { inspectJson } from "./json-inspection.ts";
import { inspectUnicode } from "./unicode.ts";

test("fixture generation reproduces the same typed rows and CSV columns", () => {
  const fields = [{ name: "id", type: "sequence" }, { name: "amount, usd", type: "decimal" }] as const;
  const first = generateFixtures(fields, 3, "team-demo");
  assert.deepEqual(first, generateFixtures(fields, 3, "team-demo"));
  assert.notDeepEqual(first, generateFixtures(fields, 3, "another-seed"));
  assert.equal(JSON.parse(formatFixtures(first, "json"))[0].id, 1);
  assert.deepEqual(Papa.parse(formatFixtures(first, "csv")).data[0], ["id", "amount, usd"]);
});

test("cron preview accounts for daylight saving changes and skips past runs", () => {
  const from = new Date("2026-03-06T14:01:00.000Z");
  const result = previewCron("0 9 * * MON-FRI", "America/New_York", from);
  assert.equal(result.runs.length, 10);
  assert.equal(result.runs[0]?.iso, "2026-03-09T13:00:00.000Z");
});

test("Unicode inspection identifies invisible code points beside an astral character", () => {
  const result = inspectUnicode("A\u200B\u{1F600}");
  assert.equal(result.rows.length, 3);
  assert.equal(result.byteCount, 8);
  assert.equal(result.rows[1]?.invisible, true);
  assert.equal(result.rows[2]?.bytes, "F0 9F 98 80");
});

test("contrast uses the visible colors after compositing transparency", () => {
  assert.ok(Math.abs(analyzeContrast("#000", "#fff").ratio - 21) < 0.001);
  assert.ok(analyzeContrast("rgb(0 0 0 / 0.5)", "#fff").ratio < 5);
  assert.equal(analyzeContrast("transparent", "#abc").ratio, 1);
  assert.equal(
    analyzeContrast("0000AE", "#fff").textColor,
    analyzeContrast("#0000AE", "#fff").textColor,
  );
  assert.equal(
    analyzeContrast("color(display-p3 1 0 0)", "#fff").textColor,
    analyzeContrast("#ff0000", "#fff").textColor,
  );
  assert.throws(() => analyzeContrast("not-a-color", "#fff"), /valid text color/);
});

test("JSONPath filters return both values and paths with escaped property names", () => {
  const result = inspectJson({
    kind: "query",
    payload: JSON.stringify({ "team's": [{ id: 1 }, { id: 2 }] }),
    expression: `$["team's"][?@.id > 1].id`,
  });
  assert.equal(result.kind, "query");
  assert.equal(result.count, 1);
  assert.deepEqual(JSON.parse(result.values), [2]);
  assert.deepEqual(JSON.parse(result.paths), ["$['team\\'s'][1]['id']"]);
});

test("JSON Schema reports field-level errors and uses local references", () => {
  const result = inspectJson({
    kind: "schema",
    payload: '{"age":-2}',
    schema: '{"type":"object","required":["name"],"properties":{"age":{"$ref":"#/$defs/age"}},"$defs":{"age":{"type":"integer","minimum":0}}}',
  });
  assert.equal(result.kind, "schema");
  assert.deepEqual(result.errors.map(({ path }) => path).sort(), ["/age", "/name"]);
});
