"use client";

import { useRef, useState } from "react";
import {
  Activity,
  BadgeCheck,
  ArrowLeft,
  CalendarRange,
  GraduationCap,
  Route,
  ChevronRight,
  Compass,
  RefreshCw,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAnalytics } from "@/src/hooks/analytics/useAnalyticsQueries";
import OutstandingFees from "./OutstandingFees/OutstandingFees";
import ProgramInsights from "./ProgramInsights/ProgramInsights";
import ProgressionPanel from "./ProgressionPanel/ProgressionPanel";
import ProgramModal from "./ProgramInsights/ProgramModal/ProgramModal";
import "./AnalyticsPage.css";

const BARS = [35, 55, 42, 70, 58, 85, 66, 100];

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
  const drawer = useRef(null);
  const [step, setStep] = useState("menu"); // what the drawer shows
  const [view, setView] = useState("overview"); // overview | progression
  const [programId, setProgramId] = useState(null); // program page being viewed
  const { data, isLoading, isFetching, error, refetch } = useAnalytics(filters);

  const {
    overview,
    programs = [],
    revenue = [],
    attendance = [],
    trend = [],
  } = data?.data ?? {};

  const chosen = programs.find((p) => p.id === programId);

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
      label: "Students",
      value: overview?.total_students,
      note: overview && `${overview.active_students} active`,
      icon: Users,
      tone: "violet",
    },
    {
      label: "Completed enrollments",
      value: overview?.completed_enrollments,
      note: overview && `${overview.dropped_enrollments} dropped`,
      icon: BadgeCheck,
      tone: "green",
    },
    {
      label: "Revenue received",
      value: data && `KSh ${totalRevenue.toLocaleString("en-KE")}`,
      icon: Wallet,
      tone: "blue",
    },
  ];

  // Attendance only shows once there are records.
  if (avgAttendance !== null) {
    cards.push({
      label: "Average attendance",
      value: `${avgAttendance}%`,
      icon: Activity,
      tone: "teal",
    });
  }

  const setDate = (key) => (event) => {
    setPreset("");
    setFilters((current) => {
      const next = { ...current, [key]: event.target.value };
      if (!next[key]) delete next[key];
      return next;
    });
  };

  const showView = (next) => {
    setView(next);
    document.querySelector(".dash-content")?.scrollTo(0, 0);
  };

  if (view === "progression") {
    return (
      <div className="analytics">
        <header className="ax-hero">
          <button type="button" onClick={() => showView("overview")}>
            <ArrowLeft size={16} /> Analytics
          </button>
          <div>
            <span>
              <Route size={28} />
            </span>
            <div>
              <h2>Student progression</h2>
              <p>See who moved on from one program to the next.</p>
            </div>
          </div>
        </header>
        <ProgressionPanel programs={programs} filters={filters} />
      </div>
    );
  }

  return (
    <div className="analytics">
      <header className="ab">
        <div>
          <span className="ab__live">
            <i aria-hidden="true" /> Academy pulse
          </span>
          <h2>
            Every number is a <em>future coder</em>
          </h2>
          <p>See who is joining, learning and finishing.</p>
        </div>
        <div className="ab__chart" aria-hidden="true">
          {BARS.map((height, i) => (
            <b
              key={i}
              style={{ height: `${height}%`, animationDelay: `${i * 0.18}s` }}
            />
          ))}
        </div>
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
          <button type="button" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw
              size={16}
              className={isFetching ? "analytics__spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <p className="analytics__error" role="alert">
          {error.response?.data?.message ??
            "Could not load analytics. Press Refresh to try again."}
        </p>
      )}

      <section className="analytics__cards">
        {cards.map(({ label, value, note, icon: Icon, tone }) => (
          <article
            key={label}
            className={`analytics__card analytics__card--${tone}`}
          >
            <span className="analytics__icon">
              <Icon size={20} />
            </span>
            <div>
              <p>{label}</p>
              <strong className={isLoading ? "analytics__loading" : ""}>
                {isLoading ? "" : (value ?? "–")}
              </strong>
              {note && <small>{note}</small>}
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

      <button
        type="button"
        className="ax-fab"
        onClick={() => {
          setStep("menu");
          drawer.current.showModal();
        }}
      >
        <Compass size={20} /> Explore
      </button>

      <dialog
        ref={drawer}
        className="ax-drawer"
        aria-label="Explore programs"
        onClick={(e) => e.target === drawer.current && drawer.current.close()}
      >
        <div className="ax-drawer__inner">
          <header>
            <div>
              <h2>Explore programs</h2>
              <p>What would you like to do?</p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => drawer.current.close()}
            >
              <X size={18} />
            </button>
          </header>

          {step === "menu" ? (
            <div className="ax-choices">
              <button type="button" onClick={() => setStep("programs")}>
                <GraduationCap size={26} />
                <b>Program details</b>
                <small>Students, fees and certificates</small>
              </button>
              <button
                type="button"
                onClick={() => {
                  drawer.current.close();
                  showView("progression");
                }}
              >
                <Route size={26} />
                <b>Student progression</b>
                <small>Who continued to another program</small>
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="ax-back"
                onClick={() => setStep("menu")}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <h3>Choose a program</h3>
              <ul>
                {programs.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        drawer.current.close();
                        setProgramId(p.id);
                      }}
                    >
                      <span>{p.title}</span>
                      <small>{p.students} students</small>
                      <ChevronRight size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </dialog>

      {chosen && (
        <ProgramModal
          program={chosen}
          revenue={revenue.find((r) => r.id === chosen.id)}
          attendance={attendance.find((a) => a.id === chosen.id)}
          onClose={() => setProgramId(null)}
        />
      )}
    </div>
  );
}
