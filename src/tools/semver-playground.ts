import semver from "semver";

export function checkVersions(expression: string, input: string) {
  if (!expression.trim()) throw new Error("Enter a version range.");

  let range: semver.Range;
  try {
    range = new semver.Range(expression);
  } catch {
    throw new Error("Enter a valid npm version range, such as ^1.4.0 or >=2 <3.");
  }

  const versions = input.split(/[\s,]+/).filter(Boolean);
  if (!versions.length) throw new Error("Enter at least one version to check.");

  const results = versions.map((version) => {
    const parsed = semver.parse(version);
    if (!parsed) return { version, status: "Invalid version" } as const;
    if (range.test(parsed)) return { version, status: "Matches" } as const;

    const withinBounds = range.set.some((set) => set.every((comparator) => comparator.test(parsed)));
    return {
      version,
      status: withinBounds ? "Prerelease excluded" : "Outside range",
    } as const;
  });

  return { range: range.range || "*", results };
}
