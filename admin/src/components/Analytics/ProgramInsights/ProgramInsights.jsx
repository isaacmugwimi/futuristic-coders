"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useState } from "react";
import { Activity, GraduationCap, Inbox, Wallet } from "lucide-react";
// import ProgramModal from "./ProgramModal";
import "./ProgramInsights.css";
import ProgramModal from "./ProgramModal/ProgramModal";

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
  const [selectedId, setSelectedId] = useState(null);
  const selected = programs.find((p) => p.id === selectedId);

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

      {rows.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <ResponsiveContainer
            width="100%"
            height={Math.max(220, rows.length * 56)}
          >
            <BarChart data={rows} layout="vertical" margin={{ right: 24 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis
                type="number"
                domain={view === "attendance" ? [0, 100] : [0, "auto"]}
                allowDecimals={false}
              />
              <YAxis
                type="category"
                dataKey="title"
                width={150}
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                formatter={(value, name, item) => [
                  item.payload.text,
                  VIEWS[view].label,
                ]}
              />
              <Bar
                dataKey="value"
                fill="#6d28d9"
                radius={[0, 8, 8, 0]}
                barSize={22}
                cursor="pointer"
                onClick={(bar)=>setSelectedId(bar.payload?.id ?? bar.id)}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {rows.length > 0 && (
  <label>
    View details{" "}
    <select value="" onChange={(e) => setSelectedId(e.target.value)}>
      <option value="" disabled>Choose a program</option>
      {rows.map((row) => (
        <option key={row.id} value={row.id}>{row.title}</option>
      ))}
    </select>
  </label>
)}

{selected && (
  <ProgramModal
    program={selected}
    revenue={revenue.find((r) => r.id === selected.id)}
    attendance={attendance.find((a) => a.id === selected.id)}
    onClose={() => setSelectedId(null)}
  />
)}
    </section>
  );
}
