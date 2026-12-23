"use client";

import { Eraser, FlaskConical } from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkToc from "remark-toc";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "@/styles/markdown.css";
import { Button } from "@/components/ui/button";
import { CopyButton, DownloadButton, Editor, Panel } from "./tool-controls";

const example = [
  "# Project notes",
  "",
  "Use the preview to check how your **Markdown** renders.",
  "",
  "- [x] Write a heading",
  "- [ ] Add a code sample",
  "",
  "```js",
  "const project = { name: 'Dev Toolbox' };",
  "```",
].join("\n");

export default function MarkdownWorkspace() {
  const [markdown, setMarkdown] = useState(example);
  return (
    <>
      <div className="workspace-controls">
        <Button variant="outline" onClick={() => setMarkdown(example)}>
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
        <DownloadButton text={markdown} filename="document.md" />
      </div>
      <div className="panel-grid">
        <Panel
          label="Markdown"
          actions={
            <>
              <CopyButton text={markdown} />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setMarkdown("")}
                aria-label="Clear markdown"
                disabled={!markdown}
              >
                <Eraser />
              </Button>
            </>
          }
        >
          <Editor
            aria-label="Markdown"
            placeholder="Write Markdown…"
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
          />
        </Panel>
        <Panel label="Preview">
          <div className="panel-body markdown-preview">
            {markdown ? (
              <ReactMarkdown
                skipHtml
                remarkPlugins={[remarkGfm, remarkMath, remarkToc]}
                rehypePlugins={[rehypeKatex, rehypeHighlight]}
                components={{
                  img: ({ alt }) => (
                    <span className="image-alternative">
                      [Image: {alt || "no description"}]
                    </span>
                  ),
                }}
              >
                {markdown}
              </ReactMarkdown>
            ) : (
              <p className="muted">Your preview will appear here.</p>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
