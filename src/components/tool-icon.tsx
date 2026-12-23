import {
  Binary,
  Braces,
  Calculator,
  Clock3,
  Database,
  FileText,
  Files,
  Fingerprint,
  GitCompareArrows,
  Globe2,
  Hash,
  Link2,
  Mail,
  Palette,
  Regex,
  Ruler,
  Shuffle,
  Table2,
  Ticket,
} from "lucide-react";
import { type Tool, toolCategory } from "@/tools/catalog";

const icons = {
  braces: Braces,
  binary: Binary,
  regex: Regex,
  clock: Clock3,
  fingerprint: Fingerprint,
  diff: GitCompareArrows,
  ticket: Ticket,
  link: Link2,
  files: Files,
  database: Database,
  table: Table2,
  globe: Globe2,
  hash: Hash,
  palette: Palette,
  calculator: Calculator,
  shuffle: Shuffle,
  ruler: Ruler,
  file: FileText,
  mail: Mail,
};

export function ToolIcon({ tool }: { tool: Tool }) {
  const Icon = icons[tool.icon];
  return (
    <span
      className="tool-icon"
      data-tone={toolCategory(tool).tone}
      aria-hidden="true"
    >
      <Icon size={19} strokeWidth={1.8} />
    </span>
  );
}
