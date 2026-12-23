export const jsonLinesFileLimit = 10 * 1024 * 1024;

type JsonLine = {
  number: number;
  source: string;
  fields: Record<string, unknown> | undefined;
};

export type JsonLinesPreview = {
  records: JsonLine[];
  invalidLines: number[];
  fields: string[];
};

export function inspectJsonLines(input: string): JsonLinesPreview {
  const fields = new Set<string>();
  const records: JsonLine[] = [];
  const invalidLines: number[] = [];
  const lines = input.replace(/^\uFEFF/, "").split(/\r?\n/);

  for (const [index, source] of lines.entries()) {
    if (/^[\t\r ]*$/.test(source)) continue;
    try {
      const value: unknown = JSON.parse(source);
      const object = value !== null && typeof value === "object" && !Array.isArray(value)
        ? value as Record<string, unknown>
        : undefined;
      if (object) {
        for (const key of Object.keys(object)) fields.add(key);
      }
      records.push({ number: index + 1, source, fields: object });
    } catch {
      invalidLines.push(index + 1);
    }
  }

  return { records, invalidLines, fields: [...fields].sort() };
}

export function filterJsonLines(preview: JsonLinesPreview, field: string | undefined, query: string) {
  const search = query.trim().toLowerCase();
  if (field === undefined && !search) return preview.records;

  return preview.records.filter((record) => {
    if (field === undefined) return record.source.toLowerCase().includes(search);
    if (!record.fields || !Object.hasOwn(record.fields, field)) return false;
    if (!search) return true;
    const value = record.fields[field];
    const text = typeof value === "string" ? value : JSON.stringify(value);
    return text?.toLowerCase().includes(search) ?? false;
  });
}
