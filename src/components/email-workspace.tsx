"use client";

import { Inbox, Mail, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  loadInbox,
  loadMessage,
  type Message,
  type MessageSummary,
} from "@/tools/maildrop";
import { CopyButton, ErrorMessage, errorText, Panel } from "./tool-controls";

function InboxView({ mailbox }: { mailbox: string }) {
  const [messages, setMessages] = useState<MessageSummary[]>([]);
  const [messageId, setMessageId] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [error, setError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [readAttempt, setReadAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    loadInbox(mailbox, request.signal)
      .then((items) => {
        if (!request.signal.aborted) {
          setMessages(items);
          setError("");
        }
      })
      .catch((error) => {
        if (!request.signal.aborted) setError(errorText(error));
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [mailbox, refresh]);

  useEffect(() => {
    if (!messageId) return;
    const request = new AbortController();
    loadMessage(mailbox, messageId, request.signal)
      .then((message) => {
        if (!request.signal.aborted) setMessage(message);
      })
      .catch((error) => {
        if (!request.signal.aborted) setMessageError(errorText(error));
      });
    return () => request.abort();
  }, [mailbox, messageId, readAttempt]);

  return (
    <div className="panel-grid">
      <Panel
        label="Inbox"
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              setRefresh(refresh + 1);
            }}
          >
            <RefreshCw data-icon="inline-start" /> Refresh
          </Button>
        }
      >
        <div className="panel-body">
          <ErrorMessage error={error} />
          {loading && (
            <p className="muted" role="status">
              Checking inbox…
            </p>
          )}
          {!messages.length && !loading && !error && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><Inbox /></EmptyMedia>
                <EmptyTitle>No messages yet</EmptyTitle>
                <EmptyDescription>Send a test email to the address above, then refresh.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {messages.length > 0 && (
            <ul className="message-list">
              {messages.map((item) => (
                <li key={item.id}>
                  <Button
                    variant="ghost"
                    className="message-link"
                    disabled={item.id === messageId && !messageError}
                    onClick={() => {
                      setMessage(null);
                      setMessageError("");
                      setMessageId(item.id);
                      setReadAttempt(readAttempt + 1);
                    }}
                  >
                    <strong>{item.subject || "(No subject)"}</strong>
                    <span>{item.headerfrom}</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
      <Panel label="Message">
        <div className="panel-body">
          <ErrorMessage error={messageError} />
          {message ? (
            <article className="message-preview">
              <h3>{message.subject || "(No subject)"}</h3>
              <p className="muted">{message.headerfrom}</p>
              <p className="muted">{new Date(message.date).toLocaleString()}</p>
              <pre>
                {message.data ||
                  (message.html
                    ? "HTML source\n\n" + message.html
                    : "(Empty message)")}
              </pre>
            </article>
          ) : (
            !messageError && (
              <p className="muted" role="status">
                {messageId
                  ? "Loading message…"
                  : "Select a message to read it."}
              </p>
            )
          )}
        </div>
      </Panel>
    </div>
  );
}

export default function EmailWorkspace() {
  const [mailbox, setMailbox] = useState("");
  const address = mailbox && mailbox + "@maildrop.cc";
  return (
    <>
      <p className="muted workspace-hint">
        Public inbox for test messages. Use only sample data. Powered by{" "}
        <a href="https://maildrop.cc/">Maildrop</a>.
      </p>
      <Panel
        label="Temporary address"
        className="email-address"
        actions={<CopyButton text={address} />}
      >
        <div className="panel-body">
          {address && <p className="font-mono">{address}</p>}
          <Button
            onClick={() => {
              const bytes = crypto.getRandomValues(new Uint8Array(8));
              setMailbox(
                "devtoolbox-" +
                  Array.from(bytes, (byte) =>
                    byte.toString(16).padStart(2, "0"),
                  ).join(""),
              );
            }}
          >
            <Mail data-icon="inline-start" /> {address ? "New address" : "Create inbox"}
          </Button>
        </div>
      </Panel>
      {mailbox && <InboxView key={mailbox} mailbox={mailbox} />}
    </>
  );
}
