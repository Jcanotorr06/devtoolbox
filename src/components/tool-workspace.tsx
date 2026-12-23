"use client";

import dynamic from "next/dynamic";
import type { ToolId } from "@/tools/catalog";
import { isTransform } from "@/tools/transforms";
import { TransformWorkspace } from "./transform-workspace";

const loading = () => (
  <p className="workspace-loading muted" role="status">
    Loading tool…
  </p>
);

const Regex = dynamic(() => import("./regex-workspace"), { loading });
const Diff = dynamic(() => import("./diff-workspace"), { loading });
const Markdown = dynamic(() => import("./markdown-workspace"), { loading });
const Css = dynamic(() => import("./css-workspace"), { loading });
const Email = dynamic(() => import("./email-workspace"), { loading });
const Generator = dynamic(() => import("./generator-workspace"), { loading });

export function ToolWorkspace({ toolId }: { toolId: ToolId }) {
  if (isTransform(toolId))
    return <TransformWorkspace key={toolId} id={toolId} />;
  switch (toolId) {
    case "regex":
      return <Regex />;
    case "diff":
      return <Diff />;
    case "markdown":
      return <Markdown />;
    case "css":
      return <Css />;
    case "email":
      return <Email />;
    case "random":
    case "uuid":
      return <Generator key={toolId} id={toolId} />;
  }
}
