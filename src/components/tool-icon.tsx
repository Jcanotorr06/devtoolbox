import {
  Binary,
  Braces,
  Calculator,
  CalendarClock,
  ChartBar,
  Clock3,
  CodeXml,
  Contrast,
  Database,
  Eraser,
  FileCheck,
  FileText,
  Files,
  Fingerprint,
  FlaskConical,
  GitBranch,
  GitCompareArrows,
  Globe2,
  Hash,
  Image,
  Languages,
  Link2,
  Mail,
  Package,
  Palette,
  QrCode,
  Quote,
  Regex,
  Ruler,
  ScanText,
  Search,
  Shuffle,
  Table2,
  Terminal,
  Ticket,
} from "lucide-react";
import type { Tool } from "@/tools/catalog";
import { cn } from "@/lib/utils";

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
  terminal: Terminal,
  code: CodeXml,
  "calendar-clock": CalendarClock,
  search: Search,
  "file-check": FileCheck,
  eraser: Eraser,
  quotes: Quote,
  "scan-text": ScanText,
  contrast: Contrast,
  flask: FlaskConical,
  "qr-code": QrCode,
  package: Package,
  waterfall: ChartBar,
  "git-branch": GitBranch,
  languages: Languages,
  image: Image,
};

export function ToolIcon({ tool, compact = false }: { tool: Tool; compact?: boolean }) {
  const Icon = icons[tool.icon];
  return (
    <span
      className={cn("tool-icon inline-grid shrink-0 place-items-center", compact ? "[&_svg]:size-4" : "size-9 rounded-lg bg-tool-tint [&_svg]:size-5")}
      data-category={tool.category}
      aria-hidden="true"
    >
      <Icon strokeWidth={1.8} />
    </span>
  );
}
