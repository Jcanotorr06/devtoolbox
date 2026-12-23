export type MessageSummary = {
  id: string;
  subject: string;
  headerfrom: string;
  date: string;
};
export type Message = MessageSummary & {
  data: string | null;
  html: string | null;
};

const endpoint = "https://api.maildrop.cc/graphql";

async function request<T>(
  query: string,
  variables: Record<string, string>,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timeout = setTimeout(
    () =>
      controller.abort(
        new Error("Maildrop took too long to respond. Try again shortly."),
      ),
    12_000,
  );
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
    if (!response.ok)
      throw new Error(
        `Maildrop returned HTTP ${response.status}. Try again shortly.`,
      );
    const body: { data?: T; errors?: unknown[] } = await response.json();
    if (!body.data || body.errors?.length)
      throw new Error(
        "Maildrop couldn’t load this request. Try again shortly.",
      );
    return body.data;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", cancel);
  }
}

export async function loadInbox(mailbox: string, signal: AbortSignal) {
  const data = await request<{ inbox: MessageSummary[] | null }>(
    "query Inbox($mailbox: String!) { inbox(mailbox: $mailbox) { id subject headerfrom date } }",
    { mailbox },
    signal,
  );
  return data.inbox ?? [];
}

export async function loadMessage(
  mailbox: string,
  id: string,
  signal: AbortSignal,
) {
  const data = await request<{ message: Message | null }>(
    "query Read($mailbox: String!, $id: String!) { message(mailbox: $mailbox, id: $id) { id subject headerfrom date data html } }",
    { mailbox, id },
    signal,
  );
  if (!data.message) throw new Error("This message is no longer available.");
  return data.message;
}
