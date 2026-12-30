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

test("cURL to Fetch preserves the method, repeated headers, and body", async () => {
  const result = await transformConfig("curl-fetch").run(
    [
      "curl 'https://example.com/items' \\",
      "-X PATCH -H 'x-example: one' -H 'x-example: two' \\",
      '--json \'{"name":"Ada"}\'',
    ].join("\n"),
    "",
  );
  const code = typeof result === "string" ? result : result.text;
  assert.match(code, /method: "PATCH"/);
  assert.ok(code.includes('["x-example","one"]') && code.includes('["x-example","two"]'));
  assert.ok(code.includes(`body: ${JSON.stringify('{"name":"Ada"}')}`));
  await assert.rejects(
    async () => transformConfig("curl-fetch").run("curl https://example.com --data @local.txt", ""),
    /inline/i,
  );
});

test("JSON to TypeScript merges objects nested within array samples", async () => {
  const result = await transformConfig("json-typescript").run(
    '[{"id":1,"profile":{"active":true}},{"id":"two","profile":{"city":"Panama"},"extra field":null}]',
    "",
  );
  assert.match(String(result), /id: number \| string;/);
  assert.match(String(result), /active\?: boolean;/);
  assert.match(String(result), /city\?: string;/);
  assert.match(String(result), /"extra field"\?: null;/);
});

test("text and string modes preserve order and distinguish whitespace from escapes", async () => {
  const cleaner = transformConfig("text-cleaner");
  assert.equal(await cleaner.run(" b \r\n\r\na\r\nb\r\n", "clean"), "b\r\na\r\n");
  assert.equal(await cleaner.run(" b \r\n\r\na\r\nb\r\n", "clean-sort"), "a\r\nb\r\n");
  const escaper = transformConfig("string-escaper");
  assert.equal(await escaper.run("a\t \\t", "whitespace"), "a\\t\\x20\\\\t");
  assert.equal(await escaper.run("<&>", "html"), "&lt;&amp;&gt;");
});

test("color conversion shares sRGB normalization while preserving alpha and 3-decimal precision", async () => {
  const color = transformConfig("color");
  const bare = await color.run("0000AE", "");
  assert.deepEqual(bare, {
    color: "#0000AE",
    text: "#0000AE\nrgb(0 0 174)\nhsl(240 100% 34.118%)",
  });

  const translucent = await color.run("rgba(255, 0, 0, 0.5)", "");
  assert.deepEqual(translucent, {
    color: "#FF000080",
    text: "#FF000080\nrgb(255 0 0 / 0.5)\nhsl(0 100% 50% / 0.5)",
  });

  const clipped = await color.run("color(display-p3 1 0 0)", "");
  assert.deepEqual(clipped, {
    color: "#FF0000",
    text: "#FF0000\nrgb(255 0 0)\nhsl(0 100% 50%)",
  });

  await assert.rejects(async () => color.run("color-mix(in srgb, red, blue)", ""));
});
