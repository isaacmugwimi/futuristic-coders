"use client";

import "./CertificateTools.css";
import { Award, CheckCheck, Download, X } from "lucide-react";

// Excel runs cells that start with = + - @, so those get a leading quote.
const cell = (value) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

function exportCsv(list) {
  const rows = [
    ["Student", "Program", "Certificate No."],
    ...list.map((s) => [s.fullName, s.program, s.certificate?.number ?? "Not issued"]),
  ];
  const csv = "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "certificates.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function CertificateTools({ list, picked, setPicked, onIssue }) {
  const pending = list.filter((s) => !s.certificate);
  const selected = pending.filter((s) => picked.has(s.id));
  if (list.length === 0) return null;

  return (
    <div className={`ct${selected.length ? " is-active" : ""}`}>
      <span className="ct__count" aria-live="polite">
        <b key={selected.length}>{selected.length}</b> selected
      </span>

      {pending.length > 0 && (
        <button type="button" onClick={() => setPicked(new Set(pending.map((s) => s.id)))}>
          <CheckCheck size={16} aria-hidden="true" />
          Select all pending ({pending.length})
        </button>
      )}
      {selected.length > 0 && (
        <>
          <button type="button" onClick={() => setPicked(new Set())}>
            <X size={16} aria-hidden="true" />
            Clear selection
          </button>
          <button type="button" className="ct__issue" onClick={() => onIssue(selected.map((s) => s.id))}>
            <Award size={16} aria-hidden="true" />
            Issue selected
          </button>
        </>
      )}
      <button type="button" onClick={() => exportCsv(list)}>
        <Download size={16} aria-hidden="true" />
        Export CSV
      </button>
    </div>
  );
}