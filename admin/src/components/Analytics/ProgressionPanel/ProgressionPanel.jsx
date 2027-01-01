"use client";

import { useState } from "react";
import { ArrowRight, Check, Copy, Mail, Phone, Route, Download } from "lucide-react";
import { useProgression } from "@/src/hooks/analytics/useAnalyticsQueries";
import { listOf, todayISO, toUiEnrollment } from "@/src/data/students";
import { useAllStudents } from "@/src/hooks/students/useStudentQueries";
import { useEnrollStudent } from "@/src/hooks/students/useStudentMutation";
import "./ProgressionPanel.css";
import EnrollModal from "../../Enrollment/EnrollModal/EnrollModal";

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

  const { data, isLoading, error, refetch } = useProgression({
    ...filters,
    fromProgramId,
    toProgramId,
  });
  const { summary, students = [] } = data?.data ?? {};
  const visible = students.filter(TABS[tab].match);
  const emails = [
    ...new Set(visible.map((s) => s.guardian_email).filter(Boolean)),
  ].join(", ");

  // Enrolling the ticked students
  const everyRow = listOf(useAllStudents({ view: "enrollments" }).data).map((r) => toUiEnrollment(r, new Map()));
  const enroll = useEnrollStudent();
  const [picked, setPicked] = useState(() => new Set());
  const [mode, setMode] = useState(null); // null | "one" | "many"
  const [nextProgram, setNextProgram] = useState("");
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState("");

  const selected = visible.filter((s) => picked.has(s.id));
  const allPicked = visible.length > 0 && selected.length === visible.length;
  const recordOf = (s) => everyRow.find((e) => e.studentId === (s.student_id ?? s.id));

  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const isOpenIn = (studentId, programId) =>
    everyRow.some(
      (e) => e.studentId === studentId && String(e.programId) === String(programId) && (e.status === "active" || e.status === "on_hold"),
    );

  const saveEnrollment = ({ studentId, programId, fee, enrolledOn, payment }) =>
    enroll.mutateAsync({
      studentId,
      data: { programId, agreedFee: fee, enrolledOn, ...(payment && { initialPayment: payment }) },
    });

  const startEnroll = () => {
    setResult("");
    setNextProgram(String(toProgramId));
    setMode(selected.length === 1 && recordOf(selected[0]) ? "one" : "many");
  };

  const finish = (message) => {
    setResult(message);
    setMode(null);
    setPicked(new Set());
    refetch();
  };

  const enrollOne = async (values) => {
    try {
      await saveEnrollment(values);
      finish("Student enrolled.");
    } catch (err) {
      setMode(null);
      setResult(err.response?.data?.message ?? err.message);
    }
  };

  const enrollMany = async () => {
    const program = programs.find((p) => String(p.id) === nextProgram);
    if (!program || busy) return;
    let done = 0;
    let skipped = 0;
    let reason = "";
    for (const [i, s] of selected.entries()) {
      setBusy(`Enrolling ${i + 1} of ${selected.length}…`);
      const record = recordOf(s);
      if (!record) {
        reason = `${s.full_name}: record not found`;
        continue;
      }
      if (isOpenIn(record.studentId, program.id)) {
        skipped += 1;
        continue;
      }
      try {
        await saveEnrollment({
          studentId: record.studentId,
          programId: program.id,
          fee: Number(program.price ?? 0),
          enrolledOn: todayISO(),
        });
        done += 1;
      } catch (err) {
        reason = err.response?.data?.message ?? err.message;
      }
    }
    setBusy("");
    finish(`${done} enrolled${skipped ? `, ${skipped} already in it` : ""}${reason ? `. Some failed: ${reason}` : "."}`);
  };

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

          {visible.length > 0 && (
            <div className="progression__enroll">
              <label>
                <input
                  type="checkbox"
                  checked={allPicked}
                  disabled={!!busy}
                  onChange={() => setPicked(allPicked ? new Set() : new Set(visible.map((s) => s.id)))}
                />
                Select all ({selected.length} selected)
              </label>
              <span role="status">{result}</span>
              <button type="button" disabled={!selected.length || !!busy} onClick={startEnroll}>
                Enroll ({selected.length})
              </button>
            </div>
          )}

          {mode === "many" && selected.length > 0 && (
            <div className="progression__enroll">
              <select value={nextProgram} onChange={(e) => setNextProgram(e.target.value)} aria-label="Program to enroll in">
                <option value="">Choose a program…</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} (KSh {Number(p.price ?? 0).toLocaleString("en-KE")})
                  </option>
                ))}
              </select>
              <button type="button" disabled={!nextProgram || !!busy} onClick={enrollMany}>
                {busy || `Enroll ${selected.length} student${selected.length === 1 ? "" : "s"}`}
              </button>
              <button type="button" disabled={!!busy} onClick={() => setMode(null)}>
                Cancel
              </button>
              <small>Each student is charged the program price, with no payment recorded.</small>
            </div>
          )}
          <ul>
            {visible.map((s) => (
              <li key={s.id}>
                <input
                  type="checkbox"
                  checked={picked.has(s.id)}
                  disabled={!!busy}
                  onChange={() => toggle(s.id)}
                  aria-label={`Select ${s.full_name}`}
                />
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

      {mode === "one" && selected[0] && recordOf(selected[0]) && (
        <EnrollModal
          student={recordOf(selected[0])}
          programs={programs}
          enrollments={everyRow}
          onSave={enrollOne}
          onClose={() => setMode(null)}
        />
      )}
    </section>
  );
}