import { SaxesParser } from "saxes";

export type XmlMode = "format" | "minify" | "validate";

type Markup = { kind: "markup"; start: number; end: number };
type Element = {
  kind: "element";
  start: number;
  openEnd: number;
  closeStart: number;
  end: number;
  preserve: boolean;
  hasText: boolean;
  hasElements: boolean;
  children: XmlNode[];
};
type XmlNode = Markup | Element;

function readXml(source: string, collectMarkup: boolean) {
  const document: XmlNode[] = [];
  const parents: Element[] = [];
  let cursor = 0;
  const parser = new SaxesParser({ xmlns: true });

  function parent() {
    return parents[parents.length - 1];
  }

  function recordStart() {
    const start = source.indexOf("<", cursor);
    const current = parent();
    if (current) {
      const text = source.slice(cursor, start);
      // A horizontal text run can be the only word separator between inline elements.
      if (/[^\x20\t\r\n]/.test(text) || /^[ \t]+$/.test(text)) current.hasText = true;
    }
    cursor = parser.position;
    return start;
  }

  function addNode(node: XmlNode) {
    (parent()?.children ?? document).push(node);
  }

  function addMarkup() {
    addNode({ kind: "markup", start: recordStart(), end: cursor });
  }

  if (collectMarkup) {
    parser.on("xmldecl", addMarkup);
    parser.on("doctype", addMarkup);
    parser.on("comment", addMarkup);
    parser.on("processinginstruction", addMarkup);
    parser.on("cdata", () => {
      const current = parent();
      if (current) current.hasText = true;
      addMarkup();
    });
    parser.on("opentag", (tag) => {
      const start = recordStart();
      const current = parent();
      if (current) current.hasElements = true;
      const space = tag.attributes["xml:space"]?.value;
      const node: Element = {
        kind: "element",
        start,
        openEnd: cursor,
        closeStart: cursor,
        end: cursor,
        preserve: space === "preserve" || (space !== "default" && current?.preserve === true),
        hasText: false,
        hasElements: false,
        children: [],
      };
      addNode(node);
      if (!tag.isSelfClosing) parents.push(node);
    });
    parser.on("closetag", (tag) => {
      if (tag.isSelfClosing) return;
      const closeStart = recordStart();
      const node = parents.pop();
      if (node) {
        node.closeStart = closeStart;
        node.end = cursor;
      }
    });
  }

  try {
    parser.write(source).close();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read the XML.";
    const location = /^(\d+):(\d+): (.+)$/s.exec(message);
    if (location) {
      const [, line, column, reason] = location;
      if (reason === "undefined entity.") {
        throw new Error(`Line ${line}, column ${Number(column) || 1}. Unknown XML entity. Use a predefined XML entity or a numeric character reference.`);
      }
      throw new Error(`Line ${line}, column ${Number(column) || 1}. ${reason}`);
    }
    throw error;
  }

  return document;
}

function renderXml(source: string, document: XmlNode[], mode: "format" | "minify", indent: string) {
  const parts: string[] = [];
  const newline = mode === "format" ? "\n" : "";
  let outputLength = 0;

  function append(text: string, depth: number) {
    if (parts.length === 0) {
      parts.push(text);
      outputLength += text.length;
      return;
    }

    const indentation = mode === "format" ? indent.length * depth : 0;
    outputLength += newline.length + indentation + text.length;
    if (outputLength > 10 * 1024 * 1024) {
      throw new Error("The XML output would exceed 10 MiB. Try a smaller indentation or use Minify.");
    }
    parts.push(newline + (mode === "format" ? indent.repeat(depth) : "") + text);
  }

  type Frame = { nodes: XmlNode[]; next: number; closing?: Element };
  const frames: Frame[] = [{ nodes: document, next: 0 }];
  while (frames.length) {
    const frame = frames[frames.length - 1]!;
    const node = frame.nodes[frame.next++];
    const depth = frames.length - 1;

    if (!node) {
      if (frame.closing) append(source.slice(frame.closing.closeStart, frame.closing.end), depth - 1);
      frames.pop();
    } else if (node.kind === "element" && node.hasElements && !node.hasText && !node.preserve) {
      append(source.slice(node.start, node.openEnd), depth);
      frames.push({ nodes: node.children, next: 0, closing: node });
    } else {
      append(source.slice(node.start, node.end), depth);
    }
  }

  return parts.join("");
}

export function processXml(source: string, mode: XmlMode, indent = "  ") {
  if (source.length > 5 * 1024 * 1024) throw new Error("Use an XML document under 5 million characters.");
  const document = readXml(source, mode !== "validate");
  return mode === "validate" ? "" : renderXml(source, document, mode, indent);
}
