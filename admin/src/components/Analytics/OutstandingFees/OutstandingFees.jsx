"use client";

import { useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Phone,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useOutstandingFees } from "@/src/hooks/analytics/useAnalyticsQueries";
import "./OutstandingFees.css";

const money = (value) => `KSh ${Number(value).toLocaleString("en-KE")}`;

// Quote each cell and stop spreadsheet apps reading text as a formula
const csvCell = (value) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

// Turns 07XX, 01XX or +254 numbers into the 254 format WhatsApp needs
const whatsappLink = (r) => {
  const digits = String(r.guardian_phone ?? "").replace(/\D/g, "");
  const match = digits.match(/^(?:254|0)?([17]\d{8})$/);
  if (!match) return null;
  const text =
    `Hello ${r.guardian_name || "parent"}, this is Futuristic Coders. ` +
    `The fee balance for ${r.full_name} (${r.program}) is ${money(r.balance)}. ` +
    "Kindly arrange payment. Thank you.";
  return `https://wa.me/254${match[1]}?text=${encodeURIComponent(text)}`;
};

const CHIPS = {
  all: { label: "All", match: () => true },
  none: { label: "Nothing paid", match: (r) => Number(r.amount_paid) === 0 },
  partial: { label: "Partly paid", match: (r) => Number(r.amount_paid) > 0 },
};

const SORTS = {
  balance: {
    label: "Highest balance",
    compare: (a, b) => Number(b.balance) - Number(a.balance),
  },
  name: {
    label: "Name",
    compare: (a, b) => a.full_name.localeCompare(b.full_name),
  },
  oldest: {
    label: "Oldest enrollment",
    compare: (a, b) => new Date(a.enrolled_on) - new Date(b.enrolled_on),
  },
};

const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const COLUMNS = [
  "full_name",
  "program",
  "agreed_fee",
  "amount_paid",
  "balance",
  "guardian_name",
  "guardian_email",
  "guardian_phone",
];

export default function OutstandingFees() {
  const dialog = useRef(null);
  const [term, setTerm] = useState("");
  const [copied, setCopied] = useState("");
  const [chip, setChip] = useState("all");
  const [sort, setSort] = useState("balance");
  const { data, isLoading, error, refetch } = useOutstandingFees();
  const { summary, records = [] } = data?.data ?? {};

  const visible = records
    .filter(CHIPS[chip].match)
    .filter((r) =>
      `${r.full_name} ${r.program}`.toLowerCase().includes(term.toLowerCase()),
    )
    .sort(SORTS[sort].compare);
  const collected = records.reduce((sum, r) => sum + Number(r.amount_paid), 0);
  const owed = summary?.totalOutstanding ?? 0;
  const paidShare =
    collected + owed ? Math.round((collected / (collected + owed)) * 100) : 0;
  const emails = [
    ...new Set(visible.map((r) => r.guardian_email).filter(Boolean)),
  ].join(", ");

  const open = () => {
    dialog.current.showModal();
    refetch();
  };

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(emails);
      setCopied(emails);
    } catch {
      setCopied("");
    }
  };

  const download = () => {
    const lines = [
      COLUMNS,
      ...visible.map((r) => COLUMNS.map((key) => r[key])),
    ].map((row) => row.map(csvCell).join(","));
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "outstanding-fees.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <article className="analytics__card analytics__card--amber fees-card">
        <span className="analytics__icon">
          <Wallet size={22} />
        </span>
        <div>
          <p>Outstanding fees</p>
          <strong className={isLoading ? "analytics__loading" : ""}>
            {isLoading ? "" : summary ? money(summary.totalOutstanding) : "–"}
          </strong>
          {summary && (
            <small className="fees-card__note">
              {summary.studentsOwing} students owe · View
            </small>
          )}
        </div>
        <button
          type="button"
          className="fees-card__open"
          onClick={open}
          aria-label="View who still owes fees"
        />
      </article>

      <dialog ref={dialog} className="fees-modal" aria-labelledby="fees-title">
        <header>
          <div>
            <h2 id="fees-title">Who still owes</h2>
            {summary && (
              <p>
                {money(summary.totalOutstanding)} across{" "}
                {summary.unpaidEnrollments} enrollments
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialog.current.close()}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>

        {summary && (
          <div className="fees-modal__strip">
            <div>
              <span>Collected</span>
              <strong>{money(collected)}</strong>
            </div>
            <div>
              <span>Still owed</span>
              <strong>{money(owed)}</strong>
            </div>
            <progress value={paidShare} max={100} />
            <small>
              {paidShare}% of these enrollments&apos; fees collected
            </small>
          </div>
        )}

        <div className="fees-modal__chips">
          {Object.entries(CHIPS).map(([key, { label }]) => (
            <button
              key={key}
              type="button"
              aria-pressed={chip === key}
              onClick={() => setChip(key)}
            >
              {label} ({records.filter(CHIPS[key].match).length})
            </button>
          ))}
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            {Object.entries(SORTS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="fees-modal__tools">
          <label>
            <Search size={16} />
            <input
              type="search"
              placeholder="Search student or program"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
          <button type="button" onClick={copyEmails} disabled={!emails}>
            {copied && copied === emails ? (
              <Check size={16} />
            ) : (
              <Copy size={16} />
            )}{" "}
            Copy emails
          </button>
          <button type="button" onClick={download} disabled={!visible.length}>
            <Download size={16} /> CSV
          </button>
        </div>

        {error && (
          <p role="alert">
            {error.response?.data?.message ?? "Could not load the fees."}
          </p>
        )}
        {!isLoading && !error && !visible.length && (
          <p>No unpaid fees to show.</p>
        )}

        <ul>
          {visible.map((r) => (
            <li key={r.enrollment_id}>
              <span className="fees-modal__avatar">
                {initials(r.full_name)}
              </span>
              <div>
                <strong>{r.full_name}</strong>
                <span>{r.program}</span>
                <span>
                  <Phone size={13} /> {r.guardian_phone || "No phone"}
                </span>
                {whatsappLink(r) && (
                  <a
                    className="fees-modal__whatsapp"
                    href={whatsappLink(r)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={14} /> WhatsApp reminder
                  </a>
                )}
              </div>
              <div className="fees-modal__amounts">
                <strong>{money(r.balance)}</strong>
                <span>
                  Paid {money(r.amount_paid)} of {money(r.agreed_fee)}
                </span>
                <progress
                  value={Number(r.amount_paid)}
                  max={Number(r.agreed_fee)}
                />
              </div>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}
