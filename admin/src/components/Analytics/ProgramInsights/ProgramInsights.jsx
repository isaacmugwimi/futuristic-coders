"use client";

import { useState } from "react";
import { Activity, GraduationCap, Inbox, Wallet } from "lucide-react";
import "./ProgramInsights.css";

const VIEWS = {
  students: { label: "Students", icon: GraduationCap },
  revenue: { label: "Revenue", icon: Wallet },
  attendance: { label: "Attendance", icon: Activity },
};

export default function ProgramInsights({
  programs,
  revenue,
  attendance,
  isLoading,
}) {
  const [view, setView] = useState("students");

  const rows = {
    students: programs.map((p) => ({
      id: p.id,
      title: p.title,
      value: p.students,
      text: `${p.students} students, ${p.completed} completed`,
    })),
    revenue: revenue.map((r) => ({
      id: r.id,
      title: r.title,
      value: Number(r.revenue),
      text: `KSh ${Number(r.revenue).toLocaleString("en-KE")}`,
    })),
    attendance: attendance
      .filter((a) => a.attendance_percentage !== null)
      .map((a) => ({
        id: a.id,
        title: a.title,
        value: Number(a.attendance_percentage),
        text: `${a.attendance_percentage}%`,
      }))
      .sort((a, b) => b.value - a.value),
  }[view];

  const max =
    view === "attendance" ? 100 : Math.max(1, ...rows.map((r) => r.value));

  return (
    <section className="insights">
      <header>
        <h2>Program insights</h2>
        <div className="insights__tabs">
          {Object.entries(VIEWS).map(([key, { label, icon: Icon }]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setView(key)}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
      </header>

      {isLoading && <p>Loading programs…</p>}
      {!isLoading && !rows.length && (
        <p className="insights__empty">
          <Inbox size={28} /> No data for this period.
        </p>
      )}

      <ul>
        {rows.map((row) => (
          <li key={row.id}>
            <div>
              <span>{row.title}</span>
              <strong>{row.text}</strong>
            </div>
            <div className="insights__track">
              <div style={{ width: `${(row.value / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
