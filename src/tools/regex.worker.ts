type RegexRequest = { pattern: string; flags: string; text: string };

export type RegexMatch = {
  index: number;
  text: string;
  captures: (string | undefined)[];
  named?: Record<string, string | undefined>;
};

export type RegexResponse =
  { matches: RegexMatch[]; truncated: boolean } | { error: string };

self.addEventListener("message", (event: MessageEvent<RegexRequest>) => {
  const { pattern, flags, text } = event.data;
  let response: RegexResponse;
  try {
    const regex = new RegExp(pattern, flags);
    const matches: RegexMatch[] = [];
    const source = regex.global
      ? text.matchAll(regex)
      : [regex.exec(text)].values();
    let truncated = false;
    for (const match of source) {
      if (!match) break;
      if (matches.length === 250) {
        truncated = true;
        break;
      }
      matches.push({
        index: match.index,
        text: match[0],
        captures: match.slice(1),
        named: match.groups,
      });
    }
    response = { matches, truncated };
  } catch (error) {
    response = {
      error:
        error instanceof Error
          ? error.message
          : "Unable to match this pattern.",
    };
  }
  self.postMessage(response);
});
