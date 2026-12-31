"use client";

import "./ProgramModal.css";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ChevronRight, Download, Search } from "lucide-react";
import { useProgramStudents } from "@/src/hooks/analytics/useAnalyticsQueries";
import StudentQuickView from "./StudentQuickView/StudentQuickView";
// import StudentQuickView from "./StudentQuickView";

const money = (v) => `KSh ${Number(v ?? 0).toLocaleString("en-KE")}`;
const FILTERS = {
  all: ["All", () => true],
  active: ["Active", (s) => s.status === "active"],
  completed: ["Completed", (s) => s.status === "completed"],
  owing: ["Owing fees", (s) => Number(s.balance) > 0],
};
const csvCell = (v) => {
  const t = String(v ?? "");
  return `"${(/^[=+\-@]/.test(t) ? `'${t}` : t).replaceAll('"', '""')}"`;
};

export default function ProgramModal({
  program,
  revenue,
  attendance,
  onClose,
}) {
  const { data, isLoading, error } = useProgramStudents(program.id);
  const students = data?.data ?? [];
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("name");
  const [open, setOpen] = useState(null); // the clicked student

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !open && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const rows = students
    .filter(FILTERS[filter][1])
    .filter((s) => s.full_name.toLowerCase().includes(term.toLowerCase()))
    .sort((a, b) =>
      sort === "name"
        ? a.full_name.localeCompare(b.full_name)
        : Number(b.balance) - Number(a.balance),
    );
  const rate = program.students
    ? Math.round((program.completed / program.students) * 100)
    : 0;
  const attended = attendance?.attendance_percentage;

  const download = () => {
    const lines = [
      ["Name", "Status", "Guardian phone", "Balance"],
      ...rows.map((s) => [s.full_name, s.status, s.guardian_phone, s.balance]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        ["\uFEFF" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n")],
        { type: "text/csv" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${program.title}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return createPortal(
    <div
      className="pp"
      role="dialog"
      aria-modal="true"
      aria-label={program.title}
    >
      <header className="pp__hero">
        <button type="button" onClick={onClose} autoFocus>
          <ArrowLeft size={16} /> Back to analytics
        </button>
        <h2>{program.title}</h2>
      </header>

      <main className="pp__body">
        <dl className="pp__stats">
          {[
            ["Students", program.students],
            ["Completed", `${program.completed} (${rate}%)`],
            ["Revenue", money(revenue?.revenue)],
            ["Attendance", attended == null ? "No records" : `${attended}%`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="pp__tools">
          <label>
            <Search size={16} />
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search student"
              aria-label="Search student"
            />
          </label>
          {Object.entries(FILTERS).map(([key, [label, match]]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label} ({students.filter(match).length})
            </button>
          ))}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort"
          >
            <option value="name">Sort by name</option>
            <option value="balance">Highest balance</option>
          </select>
          <button type="button" onClick={download} disabled={!rows.length}>
            <Download size={16} /> CSV
          </button>
        </div>

        {isLoading && <p>Loading students…</p>}
        {error && (
          <p role="alert">Could not load the students: {error.message}</p>
        )}
        {!isLoading && !error && !rows.length && <p>No students match.</p>}

        <ul className="pp__list">
          {rows.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => setOpen(s)}>
                <b>{s.full_name}</b>
                <span>{s.guardian_phone || "No phone"}</span>
                <span className={Number(s.balance) > 0 ? "pp__owes" : ""}>
                  {money(s.balance)}
                </span>
                <em data-status={s.status}>{s.status.replace("_", " ")}</em>
                <ChevronRight size={18} />
              </button>
            </li>
          ))}
        </ul>
      </main>

      {open && (
        <StudentQuickView
          row={open}
          program={program}
          onClose={() => setOpen(null)}
        />
      )}
    </div>,
    document.body,
  );
}
