"use client";

import { useEffect, useState } from "react";
import type { JsonInspectionResult, JsonInspectionTask } from "@/tools/json-inspection";

export function useJsonInspection(task: JsonInspectionTask | null) {
  const [result, setResult] = useState<{
    task: JsonInspectionTask;
    response: JsonInspectionResult;
  } | null>(null);

  useEffect(() => {
    if (!task) return;

    let worker: Worker | undefined;
    let timeout: number | undefined;
    function finish(response: JsonInspectionResult) {
      worker?.terminate();
      window.clearTimeout(timeout);
      if (task) setResult({ task, response });
    }

    try {
      worker = new Worker(new URL("../tools/json-inspection.worker.ts", import.meta.url));
      worker.onmessage = (event: MessageEvent<JsonInspectionResult>) => finish(event.data);
      worker.onerror = () => finish({ kind: "error", message: "The JSON inspection worker could not run." });
      timeout = window.setTimeout(() => {
        finish({ kind: "error", message: "Inspection timed out. Try a simpler expression or schema, or a smaller payload." });
      }, 5000);
      worker.postMessage(task);
    } catch {
      finish({ kind: "error", message: "The JSON inspection worker could not start." });
    }

    return () => {
      worker?.terminate();
      window.clearTimeout(timeout);
    };
  }, [task]);

  const response = result?.task === task ? result.response : null;
  return {
    response,
    error: response?.kind === "error" ? response.message : "",
    pending: task !== null && response === null,
  };
}
