"use client";

import { Download, FlaskConical, QrCode } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Editor, ErrorMessage, Panel } from "./tool-controls";

const tooLong = "The text is too long for one QR code. Shorten it and try again.";

export default function QrWorkspace() {
  const [input, setInput] = useState("");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const revision = useRef(0);

  async function generate(value: string) {
    const current = ++revision.current;
    setImage("");
    setError("");
    if (!value.trim()) {
      setError("Enter a URL or text to encode.");
      setRunning(false);
      return;
    }
    setRunning(true);
    try {
      if (value.length > 6000) throw new Error(tooLong);
      const { default: QRCode } = await import("qrcode");
      const png = await QRCode.toDataURL(value, { errorCorrectionLevel: "M", margin: 4, scale: 8 });
      if (revision.current === current) setImage(png);
    } catch (failure) {
      if (revision.current === current) {
        const message = failure instanceof Error ? failure.message : "Could not generate a PNG.";
        setError(message.includes("too big to be stored") ? tooLong : message);
      }
    } finally {
      if (revision.current === current) setRunning(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void generate(input);
      }}
    >
      <div className="workspace-controls">
        <Button type="submit" disabled={running}>
          <QrCode data-icon="inline-start" /> Generate QR code
        </Button>
        <Button type="button" variant="outline" onClick={() => {
          const example = "https://example.com/?source=qr";
          setInput(example);
          void generate(example);
        }}>
          <FlaskConical data-icon="inline-start" /> Example
        </Button>
      </div>
      <ErrorMessage error={error} />
      <div className="panel-grid">
        <Panel label="URL or text">
          <Editor
            aria-label="URL or text"
            aria-describedby="qr-network-hint"
            placeholder="https://example.com/"
            value={input}
            onChange={(event) => {
              revision.current++;
              setInput(event.target.value);
              setImage("");
              setError("");
              setRunning(false);
            }}
          />
          <p id="qr-network-hint" className="panel-foot">For a local dev site, use a network address your phone can reach.</p>
        </Panel>
        <Panel label="QR code" actions={
          image ? (
            <a className={buttonVariants({ variant: "outline", size: "sm" })} href={image} download="qr-code.png">
              <Download data-icon="inline-start" /> Download PNG
            </a>
          ) : (
            <Button type="button" variant="outline" size="sm" disabled>
              <Download data-icon="inline-start" /> Download PNG
            </Button>
          )
        }>
          <div className="grid min-h-56 flex-1 place-items-center bg-editor p-4 sm:min-h-78">
            {image ? (
              <Image src={image} unoptimized alt="Generated QR code" width={320} height={320} className="h-auto w-full max-w-80 [image-rendering:pixelated]" />
            ) : (
              <p className="text-center text-sm text-muted-foreground" role="status">{running ? "Generating QR code…" : "Your QR code will appear here."}</p>
            )}
          </div>
          {image && <p className="panel-foot" role="status">QR code ready to scan or download</p>}
        </Panel>
      </div>
    </form>
  );
}
