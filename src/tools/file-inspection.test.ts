import assert from "node:assert/strict";
import test from "node:test";
import { inspectHar, matchesHarView } from "./har.ts";
import { filterJsonLines, inspectJsonLines } from "./json-lines.ts";
import { processXml } from "./xml-format.ts";

test("HAR inspection distinguishes redirects and computes a shared waterfall", () => {
  const preview = inspectHar(JSON.stringify({ log: { entries: [
    {
      startedDateTime: "2026-01-01T00:00:00.000Z",
      request: { url: "https://example.test/start?token=secret" },
      response: { status: 302, bodySize: 0 },
      time: 50,
      timings: { blocked: -1, wait: 50 },
    },
    {
      startedDateTime: "2026-01-01T00:00:00.060Z",
      request: { url: "https://example.test/result" },
      response: { status: 304, bodySize: -1, content: { size: 2_000_000 } },
      timings: { connect: 150, ssl: 140, receive: 550 },
    },
    null,
  ] } }));

  assert.equal(preview.skipped, 1);
  assert.equal(preview.span, 760);
  assert.equal(preview.requests[0]?.path, "/start");
  assert.deepEqual(preview.requests.filter((request) => matchesHarView(request, "redirects")).map(({ status }) => status), [302]);
  assert.equal(preview.requests.filter((request) => matchesHarView(request, "slow")).length, 1);
  assert.equal(preview.requests.filter((request) => matchesHarView(request, "large")).length, 1);
  assert.throws(() => inspectHar("{}"), /log\.entries/);
});

test("JSON Lines keeps source values and original line numbers across recoverable errors", () => {
  const preview = inspectJsonLines(
    '\uFEFF{"requestId":9007199254740993,"level":"warn"}\r\n\r\n{broken\r\n{"level":"info"}\r\nfalse\r\n',
  );

  assert.deepEqual(preview.invalidLines, [3]);
  assert.deepEqual(preview.records.map(({ number }) => number), [1, 4, 5]);
  assert.match(preview.records[0]?.source ?? "", /9007199254740993/);
  assert.deepEqual(filterJsonLines(preview, "level", "WARN").map(({ number }) => number), [1]);
  assert.deepEqual(filterJsonLines(preview, "requestId", "").map(({ number }) => number), [1]);
  assert.deepEqual(filterJsonLines(preview, "toString", ""), []);
});

test("XML formatting preserves mixed content, horizontal separators, and xml:space", () => {
  const mixed = '<p>Read <em>this</em> now.</p><p><b>Hello</b> <i>world</i></p><p><![CDATA[ <> ]]><b>yes</b></p>';
  const preserve = '<p xml:space="preserve">\n	<b>yes</b>\n</p>';
  const source = `<?xml version="1.0"?><root>\n ${mixed}${preserve}\n</root>`;
  assert.equal(processXml(source, "minify"), `<?xml version="1.0"?><root>${mixed}${preserve}</root>`);
  assert.match(processXml(source, "format"), /\n  <p><b>Hello<\/b> <i>world<\/i><\/p>\n/);
  assert.equal(processXml("<a><b/><c><?task go?><d> &amp; </d></c></a>", "format"),
    "<a>\n  <b/>\n  <c>\n    <?task go?>\n    <d> &amp; </d>\n  </c>\n</a>");
});

test("XML diagnostics report parser location and require predefined or numeric entities", () => {
  assert.throws(() => processXml("<root>\n  <item>\n</root>", "validate"), /Line 3, column \d+/);
  const dtd = '<!DOCTYPE root SYSTEM "https://example.test/example.dtd">';
  assert.equal(processXml(`${dtd}<root>&#65;</root>`, "validate"), "");
  assert.throws(() => processXml(`${dtd}<root>&custom;</root>`, "format"), /Unknown XML entity/);
});
