"use client";

import { useState } from "react";
import {
  Activity,
  BadgeCheck,
  BarChart3,
  CalendarRange,
  RefreshCw,
  UserMinus,
  UserRoundCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useAnalytics } from "@/src/hooks/analytics/useAnalyticsQueries";
import OutstandingFees from "./OutstandingFees/OutstandingFees";
import ProgramInsights from "./ProgramInsights/ProgramInsights";
import ProgressionPanel from "./ProgressionPanel/ProgressionPanel";
import "./AnalyticsPage.css";

const toDate = (date) => date.toLocaleDateString("en-CA"); // YYYY-MM-DD

const PRESETS = [
  { label: "All time", range: () => ({}) },
  {
    label: "Last 30 days",
    range: () => {
      const start = new Date();
      start.setDate(start.getDate() - 29);
      return { from: toDate(start), to: toDate(new Date()) };
    },
  },
  {
    label: "This year",
    range: () => ({
      from: `${new Date().getFullYear()}-01-01`,
      to: toDate(new Date()),
    }),
  },
];

export default function AnalyticsPage() {
  const [filters, setFilters] = useState({});
  const [preset, setPreset] = useState("All time");
  const { data, isLoading, isFetching, error, refetch } = useAnalytics(filters);

  const {
    overview,
    programs = [],
    revenue = [],
    attendance = [],
    trend = [],
  } = data?.data ?? {};

  const totalRevenue = revenue.reduce(
    (sum, row) => sum + Number(row.revenue),
    0,
  );
  const rated = attendance.filter((row) => row.attendance_percentage !== null);
  const avgAttendance = rated.length
    ? Math.round(
        rated.reduce((sum, row) => sum + Number(row.attendance_percentage), 0) /
          rated.length,
      )
    : null;

  const cards = [
    {
      label: "Total students",
      value: overview?.total_students,
      icon: Users,
      tone: "violet",
    },
    {
      label: "Active students",
      value: overview?.active_students,
      icon: UserRoundCheck,
      tone: "blue",
    },
    {
      label: "Completed enrollments",
      value: overview?.completed_enrollments,
      icon: BadgeCheck,
      tone: "green",
    },
    {
      label: "Dropped enrollments",
      value: overview?.dropped_enrollments,
      icon: UserMinus,
      tone: "rose",
    },
    {
      label: "Revenue received",
      value: data && `KSh ${totalRevenue.toLocaleString("en-KE")}`,
      icon: Wallet,
      tone: "amber",
    },
    {
      label: "Average program attendance",
      value: avgAttendance === null ? null : `${avgAttendance}%`,
      icon: Activity,
      tone: "teal",
    },
  ];

  const setDate = (key) => (event) => {
    setPreset("");
    setFilters((current) => {
      const next = { ...current, [key]: event.target.value };
      if (!next[key]) delete next[key];
      return next;
    });
  };

  return (
    <div className="analytics">
      <header className="analytics__hero">
        <div className="analytics__title">
          <span>
            <BarChart3 size={28} />
          </span>
          <div>
            <h1>Analytics</h1>
            <p>See how your students join, progress and pay.</p>
          </div>
        </div>
        <button type="button" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw
            size={16}
            className={isFetching ? "analytics__spin" : ""}
          />
          Refresh
        </button>
      </header>

      <div className="analytics__filters">
        <div className="analytics__presets">
          {PRESETS.map(({ label, range }) => (
            <button
              key={label}
              type="button"
              aria-pressed={preset === label}
              onClick={() => {
                setPreset(label);
                setFilters(range());
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="analytics__dates">
          <CalendarRange size={18} />
          <input
            type="date"
            aria-label="From date"
            value={filters.from ?? ""}
            onChange={setDate("from")}
          />
          <span>to</span>
          <input
            type="date"
            aria-label="To date"
            value={filters.to ?? ""}
            onChange={setDate("to")}
          />
        </div>
      </div>

      {error && (
        <p className="analytics__error" role="alert">
          {error.response?.data?.message ??
            "Could not load analytics. Press Refresh to try again."}
        </p>
      )}

      <section className="analytics__cards">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <article
            key={label}
            className={`analytics__card analytics__card--${tone}`}
          >
            <span className="analytics__icon">
              <Icon size={22} />
            </span>
            <div>
              <p>{label}</p>
              <strong className={isLoading ? "analytics__loading" : ""}>
                {isLoading ? "" : (value ?? "–")}
              </strong>
            </div>
          </article>
        ))}

        <OutstandingFees />
      </section>

      <ProgramInsights
        programs={programs}
        revenue={revenue}
        attendance={attendance}
        trend={trend}
        isLoading={isLoading}
      />

      <ProgressionPanel programs={programs} filters={filters} />
    </div>
  );
}