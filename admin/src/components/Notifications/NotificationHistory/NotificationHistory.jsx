"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Inbox,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import "./NotificationHistory.css";

const formatDate = (value) =>
  new Date(value).toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function NotificationHistory({
  notifications,
  isLoading,
  error,
  onRetry,
  onReuse,
}) {
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("all");

  const visible = notifications.filter(
    (i) =>
      (status === "all" || i.status === status) &&
      i.subject.toLowerCase().includes(term.toLowerCase()),
  );

  return (
    <section className="notification-history">
      <header>
        <h2>Sent emails</h2>
        <button type="button" onClick={() => onRetry()} aria-label="Refresh">
          <RefreshCw size={16} />
        </button>
      </header>

      <label className="notification-history__search">
        <Search size={16} />
        <input
          type="search"
          placeholder="Search by subject"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </label>

      <div className="notification-history__filters">
        {["all", "sent", "failed"].map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => setStatus(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading && <p>Loading sent emails…</p>}
      {error && (
        <p role="alert">
          Could not load sent emails. Use the refresh button to try again.
        </p>
      )}
      {!isLoading && !error && !visible.length && (
        <p className="notification-history__empty">
          <Inbox size={32} /> No emails to show.
        </p>
      )}

      <ul>
        {visible.map((item) => (
          <li key={item.id}>
            <details>
              <summary>
                {item.status === "sent" ? (
                  <CheckCircle2
                    size={18}
                    className="notification-history__ok"
                    aria-label="Sent"
                  />
                ) : (
                  <XCircle
                    size={18}
                    className="notification-history__bad"
                    aria-label="Failed"
                  />
                )}
                <span>
                  <strong>{item.subject}</strong>
                  <small>
                    {item.recipient_count} to {item.audience},{" "}
                    {formatDate(item.created_at)}
                  </small>
                </span>
              </summary>
              <p>{item.message}</p>
              <button type="button" onClick={() => onReuse(item)}>
                <Copy size={14} /> Use again
              </button>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
