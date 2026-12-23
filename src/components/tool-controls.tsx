"use client";

import { Check, CircleAlert, Copy, Download } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function Panel({
  label,
  actions,
  children,
  className = "",
}: {
  label: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card role="region" aria-label={label} className={cn("min-w-0 gap-0 border py-0 ring-0", className)}>
      <CardHeader className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-none border-b px-3 py-2 sm:px-4">
        <CardTitle><h2>{label}</h2></CardTitle>
        {actions && <div className="flex flex-wrap items-center gap-1">{actions}</div>}
      </CardHeader>
      <CardContent className="flex min-w-0 flex-1 flex-col p-0">
        {children}
      </CardContent>
    </Card>
  );
}

export function Editor({ className, ...props }: ComponentProps<typeof Textarea>) {
  return (
    <Textarea
      className={cn("editor", className)}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      {...props}
    />
  );
}

export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [feedback, setFeedback] = useState<{
    text: string;
    success: boolean;
  } | null>(null);
  const current = feedback?.text === text ? feedback : null;
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!text}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setFeedback({ text, success: true });
          } catch {
            setFeedback({ text, success: false });
          }
        }}
      >
        {current?.success ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
        {current?.success ? "Copied" : label}
      </Button>
      <span
        className={current?.success === false ? "max-w-55 text-xs text-destructive" : "sr-only"}
        role="status"
      >
        {current
          ? current.success
            ? "Copied to clipboard."
            : "Clipboard unavailable. Select the text to copy it."
          : ""}
      </span>
    </>
  );
}

export function DownloadButton({
  text,
  filename,
}: {
  text: string;
  filename: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={!text}
      onClick={() => {
        const url = URL.createObjectURL(
          new Blob([text], { type: "text/plain;charset=utf-8" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}
    >
      <Download data-icon="inline-start" /> Download
    </Button>
  );
}

export function ErrorMessage({ error }: { error: string }) {
  return (
    error && (
      <Alert variant="destructive" className="mb-3 wrap-anywhere">
        <CircleAlert />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  );
}

export function errorText(error: unknown) {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}
