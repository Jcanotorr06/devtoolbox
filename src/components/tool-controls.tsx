"use client";

import { Check, Copy, Download } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";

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
    <section className={`tool-panel ${className}`} aria-label={label}>
      <div className="panel-heading">
        <h2>{label}</h2>
        {actions && <div className="panel-actions">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function Editor(props: ComponentProps<"textarea">) {
  return (
    <textarea
      className="editor"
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
      <button
        type="button"
        className="button small-button"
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
        {current?.success ? <Check size={15} /> : <Copy size={15} />}
        {current?.success ? "Copied" : label}
      </button>
      <span
        className={current?.success === false ? "copy-error" : "sr-only"}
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
    <button
      type="button"
      className="button small-button"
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
      <Download size={15} /> Download
    </button>
  );
}

export function ErrorMessage({ error }: { error: string }) {
  return (
    error && (
      <p className="error-message" role="alert">
        {error}
      </p>
    )
  );
}

export function errorText(error: unknown) {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}
