import assert from "node:assert/strict";
import { test } from "node:test";
import { testGitignore } from "./gitignore-tester.ts";
import { checkVersions } from "./semver-playground.ts";

test("npm ranges distinguish prerelease gating, out-of-range versions, and invalid entries", () => {
  const result = checkVersions("^1.4.0 || >=2.0.0-beta.1 <2.0.0", "1.4.0, 1.5.0-beta.2\n2.0.0-beta.3 2.0.0 latest");
  assert.deepEqual(result.results.map(({ status }) => status), [
    "Matches", "Prerelease excluded", "Matches", "Outside range", "Invalid version",
  ]);
  assert.throws(() => checkVersions("latest", "1.0.0"), /valid npm version range/);
  assert.equal(checkVersions("*", "1.0.0-beta").results[0]?.status, "Prerelease excluded");
});

test("gitignore reports the decisive line and respects ignored directories and root anchoring", () => {
  const rules = "# Project ignores\r\n/dist/\r\n*.log\r\n!important.log\r\n!dist/keep.js\r\n**/temp.txt\r\n!/docs/temp.txt";
  const results = testGitignore(rules, "dist/keep.js\nsrc/dist/keep.js\nnotes.log\nimportant.log\nnotes.LOG\ndocs/temp.txt\n./src/../dist/index.js\n../outside");

  assert.deepEqual(results.map(({ status, rule }) => [status, rule?.mark]), [
    ["Ignored", "2"], ["Included", undefined], ["Ignored", "3"], ["Included", "4"],
    ["Included", undefined], ["Included", "7"], ["Ignored", "2"], ["Invalid path", undefined],
  ]);
});
