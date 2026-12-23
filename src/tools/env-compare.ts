type EnvAssignment = { key: string; line: number };

type EnvFile = {
  assignments: EnvAssignment[];
  invalidLines: number[];
};

function closingQuote(text: string, quote: string, start: number): number {
  for (let index = start; index < text.length; index++) {
    if (text[index] === "\\") {
      index++;
    } else if (text[index] === quote) {
      return index;
    }
  }
  return -1;
}

export function inspectEnvFile(source: string): EnvFile {
  const assignments: EnvAssignment[] = [];
  const invalidLines: number[] = [];
  const lines = source.replace(/^\uFEFF/, "").split(/\r\n?|\n/);

  for (let index = 0; index < lines.length; index++) {
    const lineNumber = index + 1;
    const line = lines[index]!.trimStart();
    if (!line || line.startsWith("#")) continue;

    const match = /^(?:export\s+)?([A-Za-z_][\w.-]*)\s*=\s*(.*)$/.exec(line);
    const key = match?.[1];
    const value = match?.[2];
    if (key === undefined || value === undefined) {
      invalidLines.push(lineNumber);
      continue;
    }

    const quote = value[0];
    if (quote === '"' || quote === "'") {
      let closingLine = index;
      let closingText = value;
      let end = closingQuote(closingText, quote, 1);
      while (end === -1 && closingLine + 1 < lines.length) {
        closingText = lines[++closingLine]!;
        end = closingQuote(closingText, quote, 0);
      }
      if (end === -1 || !/^\s*(?:#.*)?$/.test(closingText.slice(end + 1))) {
        invalidLines.push(lineNumber);
        continue;
      }
      index = closingLine;
    }

    assignments.push({ key, line: lineNumber });
  }

  return { assignments, invalidLines };
}

export function maskEnvFile(file: EnvFile): string {
  return file.assignments.map(({ key }) => `${key}=••••••`).join("\n");
}

function keyLocations(file: EnvFile): Map<string, number[]> {
  const keys = new Map<string, number[]>();
  for (const { key, line } of file.assignments) {
    const locations = keys.get(key);
    if (locations) locations.push(line);
    else keys.set(key, [line]);
  }
  return keys;
}

export type EnvKeyGroup = {
  label: string;
  rows: { key: string; lines?: number[] }[];
};

export function compareEnvFiles(actual: EnvFile, example: EnvFile) {
  const actualKeys = keyLocations(actual);
  const expectedKeys = keyLocations(example);
  const groups: EnvKeyGroup[] = [
    {
      label: "Missing from .env",
      rows: [...expectedKeys.keys()].filter((key) => !actualKeys.has(key)).map((key) => ({ key })),
    },
    {
      label: "Extra in .env",
      rows: [...actualKeys.keys()].filter((key) => !expectedKeys.has(key)).map((key) => ({ key })),
    },
    {
      label: "Duplicates in .env",
      rows: [...actualKeys].filter(([, lines]) => lines.length > 1).map(([key, lines]) => ({ key, lines })),
    },
    {
      label: "Duplicates in .env.example",
      rows: [...expectedKeys].filter(([, lines]) => lines.length > 1).map(([key, lines]) => ({ key, lines })),
    },
  ];
  return groups.filter(({ rows }) => rows.length > 0);
}

export function envReport(groups: EnvKeyGroup[]): string {
  return groups.map(({ label, rows }) =>
    [label, ...rows.map(({ key }) => key)].join("\n"),
  ).join("\n\n");
}
