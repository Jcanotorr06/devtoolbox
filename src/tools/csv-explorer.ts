import Papa from "papaparse";

export type CsvRow = { record: number; cells: string[] };

export type CsvPreview = {
  headers: string[];
  headerWidth: number;
  rows: CsvRow[];
  uneven: number;
  delimiter: string;
};

export function previewCsv(input: string, delimiter: string): CsvPreview {
  if (!input.trim()) throw new Error("Enter CSV with column names in the first record.");
  const parsed = Papa.parse<string[]>(input, { delimiter, skipEmptyLines: true });
  const error = parsed.errors.find(({ code }) => code !== "UndetectableDelimiter");
  if (error) throw new Error(error.message);
  const [header, ...records] = parsed.data;
  if (!header) throw new Error("Enter CSV with column names in the first record.");
  let width = header.length;
  let uneven = 0;
  const rows = records.map((cells, index) => {
    width = Math.max(width, cells.length);
    if (cells.length !== header.length) uneven++;
    return { record: index + 2, cells };
  });
  return {
    headers: Array.from({ length: width }, (_, index) => header[index] ?? `Column ${index + 1}`),
    headerWidth: header.length,
    rows,
    uneven,
    delimiter: parsed.meta.delimiter,
  };
}

export function exportCsv(preview: CsvPreview, rows: CsvRow[], columns: number[]) {
  return Papa.unparse({
    fields: columns.map((column) => preview.headers[column] ?? ""),
    data: rows.map(({ cells }) => columns.map((column) => cells[column] ?? "")),
  }, { delimiter: preview.delimiter });
}
