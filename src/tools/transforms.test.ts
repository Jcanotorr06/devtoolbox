import assert from "node:assert/strict";
import { test } from "node:test";
import { transformConfig } from "./transforms.ts";

test("JSON formatting and minification preserve number literals and escaped strings", async () => {
  const json = transformConfig("json");
  const input =
    '{"id": 900719925474099312345, "label": "\\" spaced  text \\"", "measure": 1e99}';
  const minified = await json.run(input, "minify");
  assert.deepEqual(minified, {
    text: '{"id":900719925474099312345,"label":"\\" spaced  text \\"","measure":1e99}',
    note: "Valid JSON",
  });
  const formatted = await json.run(input, "2");
  assert.equal(
    typeof formatted === "string" ? formatted : formatted.text,
    '{\n  "id": 900719925474099312345,\n  "label": "\\" spaced  text \\"",\n  "measure": 1e99\n}',
  );
  await assert.rejects(async () => json.run('{"a":1,}', "minify"), SyntaxError);
});

test("Base64 and Base64URL round-trip Unicode text including a leading BOM", async () => {
  const codec = transformConfig("base64");
  const input = "\ufeffUnicode 👋";
  const standard = await codec.run(input, "encode");
  const urlSafe = await codec.run(input, "url-encode");
  assert.equal(await codec.run(String(standard), "decode"), input);
  assert.equal(await codec.run(String(urlSafe), "url-decode"), input);
  assert.match(String(urlSafe), /^[A-Za-z0-9_-]+$/);
  await assert.rejects(async () => codec.run("/w==", "decode"), /UTF-8/);
});

test("timestamp conversion rejects impossible calendar dates and honors explicit offsets", async () => {
  const timestamps = transformConfig("timestamp");
  await assert.rejects(
    async () => timestamps.run("1900-02-29", "iso"),
    /valid calendar date/,
  );
  const result = await timestamps.run("2000-02-29T01:02:03+02:00", "iso");
  assert.match(String(result), /2000-02-28T23:02:03.000Z/);
});

test("base conversion handles signed values above the safe integer range", async () => {
  const bases = transformConfig("base");
  const result = await bases.run("-0x20000000000001", "16");
  assert.match(String(result), /Decimal\s+-9007199254740993/);
  await assert.rejects(
    async () => bases.run("2", "2"),
    /outside the selected base/,
  );
});

test("CSV conversion preserves quoting and rejects structurally malformed rows", async () => {
  const csv = transformConfig("csv");
  const result = await csv.run('name,note\n"Ada, A.","a ""quote"""\n', "csv");
  assert.deepEqual(JSON.parse(String(result)), [
    { name: "Ada, A.", note: 'a "quote"' },
  ]);
  await assert.rejects(
    async () => csv.run("name,note\nAda,one,extra", "csv"),
    /different number of columns/,
  );
});
