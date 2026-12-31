"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  GraduationCap,
  Inbox,
  TrendingUp,
  Wallet,
} from "lucide-react";
import ProgramModal from "./ProgramModal/ProgramModal";
import "./ProgramInsights.css";

const VIEWS = {
  students: { label: "Students", icon: GraduationCap, color: "#6d28d9" },
  revenue: { label: "Revenue", icon: Wallet, color: "#047857" },
  attendance: { label: "Attendance", icon: Activity, color: "#0369a1" },
  trend: { label: "Trend", icon: TrendingUp },
};

export default function ProgramInsights({
  programs,
  revenue,
  attendance,
  trend = [],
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
    trend,
  }[view];

  const isTrend = view === "trend";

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

      {!isTrend && rows.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <ResponsiveContainer
            width="100%"
            height={Math.max(220, rows.length * 48)}
          >
            <BarChart data={rows} layout="vertical" margin={{ right: 96 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis
                type="number"
                domain={view === "attendance" ? [0, 100] : [0, "auto"]}
                allowDecimals={false}
              />
              <YAxis
                type="category"
                dataKey="title"
                width={210}
                tick={{ fontSize: 13 }}
              />
              <Tooltip
                formatter={(value, name, item) => [
                  item.payload.text,
                  VIEWS[view].label,
                ]}
              />
              <Bar
                dataKey="value"
                fill={VIEWS[view].color}
                background={{ fill: "#f4f4fa", radius: 8 }}
                radius={8}
                barSize={20}
                cursor="pointer"
                onClick={(bar) => setSelectedId(bar.payload?.id ?? bar.id)}
              >
                <LabelList
                  dataKey="value"
                  position="right"
                  style={{ fontSize: 13, fontWeight: 700, fill: "#334155" }}
                  formatter={(value) =>
                    view === "revenue"
                      ? `KSh ${value.toLocaleString("en-KE")}`
                      : view === "attendance"
                        ? `${value}%`
                        : value
                  }
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {isTrend && rows.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={rows} margin={{ top: 18 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="count" allowDecimals={false} width={32} />
              <YAxis yAxisId="money" orientation="right" width={60} />
              <Tooltip />
              <Legend />
              <Line
                yAxisId="count"
                dataKey="enrollments"
                name="Enrollments"
                stroke="#8b5cf6"
                strokeWidth={3}
              />
              <Line
                yAxisId="money"
                dataKey="revenue"
                name="Revenue (KSh)"
                stroke="#d97706"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {!isTrend && rows.length > 0 && (
        <label>
          View details{" "}
          <select value="" onChange={(e) => setSelectedId(e.target.value)}>
            <option value="" disabled>
              Choose a program
            </option>
            {rows.map((row) => (
              <option key={row.id} value={row.id}>
                {row.title}
              </option>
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
