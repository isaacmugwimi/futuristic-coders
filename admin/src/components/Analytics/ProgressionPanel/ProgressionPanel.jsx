"use client";

import { useState } from "react";
import { ArrowRight, Check, Copy, Mail, Phone, Route, Download } from "lucide-react";
import { useProgression } from "@/src/hooks/analytics/useAnalyticsQueries";
import "./ProgressionPanel.css";

const TABS = {
  followUp: {
    label: "To follow up",
    match: (s) => s.completed && !s.continued,
  },
  continued: { label: "Continued", match: (s) => s.continued },
  all: { label: "Everyone", match: () => true },
};

const csvCell = (value) => {
  let text = String(value ?? "");
  // Stops Excel running formulas or dropping the 0 in phone numbers
  if (/^[=+\-@0]/.test(text)) text = `\t${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadCsv = (students, fileName) => {
  const rows = [
    ["Student", "Parent", "Parent email", "Parent phone", "Completed", "Continued"],
    ...students.map((s) => [
      s.full_name,
      s.guardian_name,
      s.guardian_email,
      s.guardian_phone,
      s.completed ? "Yes" : "No",
      s.continued ? "Yes" : "No",
    ]),
  ];

  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

export default function ProgressionPanel({ programs, filters }) {
  const [fromProgramId, setFrom] = useState("");
  const [toProgramId, setTo] = useState("");
  const [tab, setTab] = useState("followUp");
  const [copied, setCopied] = useState("");

  const { data, isLoading, error } = useProgression({
    ...filters,
    fromProgramId,
    toProgramId,
  });
  const { summary, students = [] } = data?.data ?? {};
  const visible = students.filter(TABS[tab].match);
  const emails = [
    ...new Set(visible.map((s) => s.guardian_email).filter(Boolean)),
  ].join(", ");

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(emails);
      setCopied(emails);
    } catch {
      setCopied("");
    }
  };

  const picker = (label, value, onChange, other) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose a program</option>
        {programs.map((p) => (
          <option key={p.id} value={p.id} disabled={p.id === other}>
            {p.title}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="progression">
      <h2>
        <Route size={20} /> Student progression
      </h2>

      <div className="progression__pickers">
        {picker("Started with", fromProgramId, setFrom, toProgramId)}
        <ArrowRight size={22} />
        {picker("Continued to", toProgramId, setTo, fromProgramId)}
      </div>

      {(!fromProgramId || !toProgramId) && (
        <p>Choose two programs to compare them.</p>
      )}
      {isLoading && <p>Comparing…</p>}
      {error && (
        <p role="alert">
          {error.response?.data?.message ?? "Could not compare the programs."}
        </p>
      )}

      {summary && (
        <>
          <dl className="progression__stats">
            <div>
              <dt>Enrolled</dt>
              <dd>{summary.enrolled}</dd>
            </div>
            <div>
              <dt>Completed</dt>
              <dd>{summary.completed}</dd>
            </div>
            <div>
              <dt>Continued</dt>
              <dd>{summary.continued}</dd>
            </div>
            <div>
              <dt>Continue rate</dt>
              <dd>
                {summary.enrolled
                  ? Math.round((summary.continued / summary.enrolled) * 100)
                  : 0}
                %
              </dd>
            </div>
          </dl>

          <div className="progression__bar">
            <div>
              {Object.entries(TABS).map(([key, { label }]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={tab === key}
                  onClick={() => setTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" onClick={copyEmails} disabled={!emails}>
              {copied && copied === emails ? (
                <Check size={16} />
              ) : (
                <Copy size={16} />
              )}
              {copied && copied === emails ? "Copied" : "Copy parent emails"}
            </button>
            <button type="button" disabled={!visible.length} onClick={()=>downloadCsv(visible,`students-${tab}.csv`)} >
              <Download size={16}/> Export CSV
            </button>
          </div>

          {!visible.length && <p>No students in this list.</p>}
          <ul>
            {visible.map((s) => (
              <li key={s.id}>
                <span className="progression__avatar">
                  {s.full_name.charAt(0)}
                </span>
                <strong>{s.full_name}</strong>
                <span>
                  <Mail size={14} /> {s.guardian_email || "No email"}
                </span>
                <span>
                  <Phone size={14} /> {s.guardian_phone || "No phone"}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
