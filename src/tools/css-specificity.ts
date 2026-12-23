import { calculateWithDetails } from "specificity";

export function describeSpecificity(source: string) {
  // CSS normalizes these line endings before tokenizing. Keep the slices aligned with the parser.
  const selector = source.replace(/\r\n?|\f/g, "\n");
  const { total, contributingParts } = calculateWithDetails(selector);
  const lines = selector.split("\n");
  const lineOffsets = [0];
  for (const line of lines) lineOffsets.push(lineOffsets.at(-1)! + line.length + 1);
  const parts = contributingParts.map(({ level, start, end }) => ({
    level,
    text: selector.slice(lineOffsets[start.line - 1]! + start.column - 1, lineOffsets[end.line - 1]! + end.column - 1),
  }));
  return { total, parts };
}
