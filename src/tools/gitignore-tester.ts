import ignore from "ignore";

function normalizePath(path: string) {
  if (path.startsWith("/") || /^[a-z]:/i.test(path) || /[\\\0]/.test(path)) return "";

  const segments: string[] = [];
  for (const segment of path.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") {
      if (!segments.length) return "";
      segments.pop();
    } else {
      segments.push(segment);
    }
  }

  if (!segments.length) return "";
  return segments.join("/") + (path.endsWith("/") ? "/" : "");
}

export function testGitignore(patterns: string, input: string) {
  const rules = patterns.split(/\r?\n/).map((pattern, index) => ({
    pattern,
    mark: String(index + 1),
  }));
  const options = { ignorecase: false };
  const matcher = ignore(options).add(rules);
  // The library reports the decisive positive rule directly. For an explicit
  // inclusion, check the negations in reverse order to recover the source line.
  const negations = rules.filter(({ pattern }) => pattern.startsWith("!")).reverse().map((rule) => ({
    rule,
    matcher: ignore(options).add(rule),
  }));

  const paths = input.split(/\r?\n/).filter(Boolean);
  if (!paths.length) throw new Error("Enter at least one path to test.");

  return paths.map((path) => {
    const relativePath = normalizePath(path);
    if (!ignore.isPathValid(relativePath)) {
      return { path, status: "Invalid path", rule: undefined } as const;
    }

    const result = matcher.test(relativePath);
    const rule = result.ignored
      ? result.rule
      : result.unignored
        ? negations.find(({ matcher }) => matcher.test(relativePath).unignored)?.rule
        : undefined;
    return { path, status: result.ignored ? "Ignored" : "Included", rule } as const;
  });
}
