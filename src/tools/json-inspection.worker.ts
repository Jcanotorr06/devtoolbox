import { inspectJson, type JsonInspectionTask } from "./json-inspection";

self.addEventListener("message", (event: MessageEvent<JsonInspectionTask>) => {
  self.postMessage(inspectJson(event.data));
});
