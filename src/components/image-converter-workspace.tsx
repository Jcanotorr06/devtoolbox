"use client";

import { Download } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { decodeImage, encodeImage, imageFormats, resizeDimensions, type Dimensions, type ImageFormat } from "@/tools/image-conversion";
import { ErrorMessage, errorText, Panel } from "./tool-controls";

type Source = Dimensions & { file: File; url: string };
type Output = Dimensions & { bytes: number; format: ImageFormat; filename: string; url: string };

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / 1024 ** 2).toFixed(2)} MiB`;
}

function sizeDifference(original: number, converted: number) {
  if (!original || original === converted) return "";
  const change = (converted - original) / original * 100;
  if (Math.abs(change) < 0.1) return "Size changed by less than 0.1%";
  return `${Number(Math.abs(change).toFixed(1))}% ${change > 0 ? "larger" : "smaller"}`;
}

function ImagePreview({ image, alt }: { image: Dimensions & { url: string }; alt: string }) {
  return (
    <div className="grid min-h-44 place-items-center border-y bg-editor p-3 [background-image:repeating-conic-gradient(var(--muted)_0_25%,transparent_0_50%)] [background-size:16px_16px]">
      <Image src={image.url} width={image.width} height={image.height} alt={alt} unoptimized className="h-auto max-h-76 w-auto max-w-full" />
    </div>
  );
}

export default function ImageConverterWorkspace() {
  const [source, setSource] = useState<Source | null>(null);
  const [output, setOutput] = useState<Output | null>(null);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [keepRatio, setKeepRatio] = useState(true);
  const [format, setFormat] = useState<ImageFormat>("image/png");
  const [quality, setQuality] = useState(85);
  const [pending, setPending] = useState<"opening" | "converting" | null>(null);
  const [error, setError] = useState("");
  const revision = useRef(0);

  const sourceUrl = source?.url;
  const outputUrl = output?.url;
  useEffect(() => () => { if (sourceUrl) URL.revokeObjectURL(sourceUrl); }, [sourceUrl]);
  useEffect(() => () => { if (outputUrl) URL.revokeObjectURL(outputUrl); }, [outputUrl]);
  useEffect(() => () => { revision.current++; }, []);

  function resetOutput() {
    revision.current++;
    setOutput(null);
    setError("");
    setPending(null);
  }

  async function openFile(file: File) {
    resetOutput();
    setSource(null);
    setWidth("");
    setHeight("");
    setPending("opening");
    const current = revision.current;
    const url = URL.createObjectURL(file);
    try {
      const image = await decodeImage(url);
      if (revision.current !== current) {
        URL.revokeObjectURL(url);
        return;
      }
      const { naturalWidth, naturalHeight } = image;
      setSource({ file, url, width: naturalWidth, height: naturalHeight });
      setWidth(String(naturalWidth));
      setHeight(String(naturalHeight));
    } catch {
      URL.revokeObjectURL(url);
      if (revision.current === current) setError("Could not open this file as an image. Choose an image format your browser supports.");
    } finally {
      if (revision.current === current) setPending(null);
    }
  }

  function changeWidth(value: string) {
    resetOutput();
    setWidth(value);
    if (keepRatio && source && Number(value) > 0) {
      setHeight(String(Math.max(1, Math.round(Number(value) * source.height / source.width))));
    }
  }

  function changeHeight(value: string) {
    resetOutput();
    setHeight(value);
    if (keepRatio && source && Number(value) > 0) {
      setWidth(String(Math.max(1, Math.round(Number(value) * source.width / source.height))));
    }
  }

  async function convert() {
    if (!source) return;
    resetOutput();
    const dimensions = resizeDimensions(width, height);
    if (!dimensions) {
      setError("Enter a positive whole number for both output dimensions.");
      return;
    }
    if (dimensions.width > 32767 || dimensions.height > 32767 || dimensions.width * dimensions.height > 64_000_000) {
      setError("Set both dimensions below 32,768 pixels and keep the output within 64 megapixels.");
      return;
    }

    const current = revision.current;
    setPending("converting");
    try {
      const image = await decodeImage(source.url);
      if (revision.current !== current) return;
      const blob = await encodeImage(image, dimensions, format, quality / 100);
      if (revision.current !== current) return;
      const basename = source.file.name.replace(/\.[^.]+$/, "") || "image";
      setOutput({ ...dimensions, format, bytes: blob.size, url: URL.createObjectURL(blob), filename: `${basename}-converted.${imageFormats[format].extension}` });
    } catch (failure) {
      if (revision.current === current) setError(errorText(failure));
    } finally {
      if (revision.current === current) setPending(null);
    }
  }

  return (
    <>
      <ErrorMessage error={error} />
      <div className="panel-grid items-start">
        <Panel label="Source image">
          <div className="panel-body">
            <Field>
              <FieldLabel htmlFor="image-source">Choose an image</FieldLabel>
              <Input id="image-source" type="file" accept="image/*" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void openFile(file);
              }} />
            </Field>
          </div>
          {source ? (
            <>
              <ImagePreview image={source} alt="Source image preview" />
              <p className="panel-foot"><span className="wrap-anywhere">{source.file.name}</span><span>{source.width} × {source.height} px · {fileSize(source.file.size)}</span></p>
            </>
          ) : <p className="panel-foot" role="status">{pending === "opening" ? "Opening image…" : "Image files are processed in your browser."}</p>}
        </Panel>
        <Panel label="Convert image" actions={output && (
          <a className={buttonVariants({ variant: "outline", size: "sm" })} href={output.url} download={output.filename}>
            <Download data-icon="inline-start" /> Download {imageFormats[output.format].label}
          </a>
        )}>
          <form onSubmit={(event) => { event.preventDefault(); void convert(); }}>
            <FieldGroup className="panel-body">
              <Field>
                <FieldLabel htmlFor="image-format">Output format</FieldLabel>
                <NativeSelect id="image-format" value={format} disabled={!source} onChange={(event) => { resetOutput(); setFormat(event.target.value as ImageFormat); }}>
                  {Object.entries(imageFormats).map(([mime, { label }]) => <NativeSelectOption key={mime} value={mime}>{label}</NativeSelectOption>)}
                </NativeSelect>
              </Field>
              <div className="field-row">
                <Field>
                  <FieldLabel htmlFor="image-width">Width (px)</FieldLabel>
                  <Input id="image-width" type="number" min="1" step="1" value={width} disabled={!source} required onChange={(event) => changeWidth(event.target.value)} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="image-height">Height (px)</FieldLabel>
                  <Input id="image-height" type="number" min="1" step="1" value={height} disabled={!source} required onChange={(event) => changeHeight(event.target.value)} />
                </Field>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="image-keep-ratio" checked={keepRatio} disabled={!source} onCheckedChange={(checked) => {
                  if (checked && source && Number(width) > 0) {
                    resetOutput();
                    setHeight(String(Math.max(1, Math.round(Number(width) * source.height / source.width))));
                  }
                  setKeepRatio(checked);
                }} />
                <FieldLabel htmlFor="image-keep-ratio">Keep aspect ratio</FieldLabel>
              </div>
              {format !== "image/png" && (
                <Field>
                  <FieldLabel htmlFor="image-quality">Quality ({quality}%)</FieldLabel>
                  <input id="image-quality" type="range" min={1} max={100} value={quality} disabled={!source} className="w-full accent-primary" onChange={(event) => { resetOutput(); setQuality(Number(event.target.value)); }} />
                </Field>
              )}
              <div className="control-actions">
                <Button type="submit" disabled={!source || pending === "converting"}>Convert image</Button>
                <span className="text-sm text-muted-foreground" role="status">{pending === "converting" ? "Converting image…" : output ? "Conversion complete." : ""}</span>
              </div>
            </FieldGroup>
          </form>
          {output && (
            <>
              <ImagePreview image={output} alt="Converted image preview" />
              <p className="panel-foot"><span>{output.width} × {output.height} px · {fileSize(output.bytes)}</span><span>{source && sizeDifference(source.file.size, output.bytes)}</span></p>
            </>
          )}
          <p className="panel-foot">Animated images export as a single frame.{format === "image/jpeg" && " JPEG fills transparent areas with white."}</p>
        </Panel>
      </div>
    </>
  );
}
