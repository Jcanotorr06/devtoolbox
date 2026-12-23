import Papa from "papaparse";

export const fixtureTypes = {
  sequence: "Sequence",
  text: "Text",
  integer: "Integer",
  decimal: "Decimal",
  boolean: "Boolean",
  date: "Date",
  email: "Example email",
} as const;

export type FixtureField = { name: string; type: keyof typeof fixtureTypes };
type FixtureValue = string | number | boolean;

function seededRandom(seed: string) {
  let state = 2166136261;
  for (let index = 0; index < seed.length; index++) {
    state = Math.imul(state ^ seed.charCodeAt(index), 16777619) >>> 0;
  }
  return (max: number) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * max);
  };
}

export function generateFixtures(
  fields: readonly FixtureField[],
  count: number,
  seed: string,
) {
  if (!Number.isInteger(count) || count < 1 || count > 1000) {
    throw new Error("Enter a row count from 1 to 1,000.");
  }
  if (!fields.length || fields.length > 20) {
    throw new Error("Add between 1 and 20 fields.");
  }
  if (!seed.trim()) throw new Error("Enter a seed for this fixture.");
  const names = fields.map(({ name }) => name.trim());
  if (names.some((name) => !name) || new Set(names).size !== names.length) {
    throw new Error("Give each field a unique, nonempty name.");
  }

  const random = seededRandom(seed);
  const generators: Record<FixtureField["type"], (row: number) => FixtureValue> = {
    sequence: (row) => row,
    text: () => `Sample ${random(100_000).toString().padStart(5, "0")}`,
    integer: () => random(1000),
    decimal: () => random(100_000) / 100,
    boolean: () => random(2) === 1,
    date: () => new Date(Date.UTC(2025, 0, 1 + random(365))).toISOString().slice(0, 10),
    email: (row) => `user-${row}-${random(100_000)}@example.com`,
  };
  const rows = Array.from({ length: count }, (_, index) =>
    fields.map(({ type }) => generators[type](index + 1)),
  );
  return { names, rows };
}

export function formatFixtures(
  { names, rows }: ReturnType<typeof generateFixtures>,
  format: "json" | "csv",
) {
  if (format === "csv") {
    return Papa.unparse({ fields: names, data: rows }, { escapeFormulae: true });
  }
  return JSON.stringify(
    rows.map((row) => Object.fromEntries(names.map((name, index) => [name, row[index]]))),
    null,
    2,
  );
}
