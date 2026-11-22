"use client";
import { useMemo, useState } from "react";
import "./StudentProject.css";
import ProjectModal from "./ProjectModal";
import { MOCK } from "./projectsData";
import SubmitProject from "./SubmitProjects/SubmitProject";
// import { MOCK } from "../../lib/projects-data";

const FILTERS = [
  { key: "all", label: "All Projects", icon: "" },
  { key: "scratch", label: "Scratch", icon: "🐱" },
  { key: "python", label: "Python", icon: "🐍" },
  { key: "web", label: "Web Development", icon: "</>" },
  { key: "games", label: "Games", icon: "🎮" },
  { key: "apps", label: "Apps", icon: "📱" },
];
const TYPE = {
  scratch: { label: "Scratch", icon: "🐱" },
  python: { label: "Python", icon: "🐍" },
  web: { label: "Web Dev", icon: "</>" },
};
const STATS = [
  { icon: "💻", value: "500+", label: "Student Projects" },
  { icon: "👥", value: "12", label: "Batches" },
  { icon: "🏆", value: "98%", label: "Completion Rate" },
];
const PAGE = 4;

export default function StudentProject() {
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [visible, setVisible] = useState(PAGE);
  const [open, setOpen] = useState(null);
  const [submitOpen, setSubmitOpen] = useState(false);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return MOCK.filter(
      (p) => filter === "all" || p.type === filter || p.tag === filter,
    ).filter(
      (p) =>
        !term ||
        `${p.title} ${p.student} ${p.desc}`.toLowerCase().includes(term),
    );
  }, [filter, q]);

  return (
    <main className="sp">
      <div className="sp-bg-grid"></div>
      <div className="sp-glow"></div>

      {/* ───────── HERO ───────── */}
      <section className="sp-hero sp-container">
        <div className="sp-hero-text">
          <span className="sp-pill">{"</>"} Students’ Project Portal</span>
          <h1 className="sp-title">
            Students’
            <br />
            <span className="sp-grad">Project Portal</span>
          </h1>
          <p className="sp-lead">
            A showcase of real projects built by our young coders. Explore
            games, apps, websites and creative digital solutions made by
            Futuristic Coders students.
          </p>
          <div className="sp-cta">
            <button
              className="sp-btn sp-btn-primary"
              onClick={() => setSubmitOpen(true)}
            >
              ⬆ Submit Your Project
            </button>
            <a href="#explore" className="sp-btn sp-btn-ghost">
              ▷ Browse Projects
            </a>
          </div>
          <div className="sp-stats">
            {STATS.map((s) => (
              <div key={s.label} className="sp-stat">
                <span className="sp-stat-icon">{s.icon}</span>
                <div>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sp-hero-visual" aria-hidden="true">
          <div className="sp-laptop">
            <div className="sp-screen">
              <span className="sp-score">Score: 120</span>
              <span className="sp-hearts">❤️❤️❤️</span>
              <span className="sp-ufo u1">🛸</span>
              <span className="sp-ufo u2">🛸</span>
              <span className="sp-rocket">🚀</span>
            </div>
            <div className="sp-base"></div>
          </div>
          <span className="sp-float f-code">{"</>"}</span>
          <span className="sp-float f-py">🐍</span>
          <span className="sp-float f-html">5</span>
          <span className="sp-float f-cat">🐱</span>
        </div>
      </section>

      {/* ───────── EXPLORE ───────── */}
      <section className="sp-explore sp-container" id="explore">
        <div className="sp-toolbar">
          <h2 className="sp-h2">
            <i></i>Explore Projects
          </h2>
          <div className="sp-chips">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                className={`sp-chip ${filter === f.key ? "active" : ""}`}
                onClick={() => {
                  setFilter(f.key);
                  setVisible(PAGE);
                }}
              >
                {f.icon && <span>{f.icon}</span>}
                {f.label}
              </button>
            ))}
          </div>
          <label className="sp-search">
            <span>🔍</span>
            <input
              placeholder="Search projects..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setVisible(PAGE);
              }}
            />
          </label>
        </div>

        <div className="sp-grid">
          {list.slice(0, visible).map((p) => (
            <article
              key={p.id}
              className={`sp-card t-${p.type}`}
              role="button"
              tabIndex={0}
              onClick={() => setOpen(p)}
              onKeyDown={(e) =>
                (e.key === "Enter" || e.key === " ") && setOpen(p)
              }
            >
              <div className="sp-thumb">
                <span className="sp-thumb-emoji">
                  {p.thumb || TYPE[p.type].icon}
                </span>
                {p.type === "scratch" && <span className="sp-play">▶</span>}
              </div>
              <div className="sp-card-body">
                <h3>{p.title}</h3>
                <p>{p.desc}</p>
                <div className="sp-meta">
                  <span className="sp-tag">
                    {TYPE[p.type].icon} {TYPE[p.type].label}
                  </span>
                  <span>👤 {p.student}</span>
                  <span>📅 {p.module}</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {list.length === 0 && (
          <p className="sp-empty">No projects match your search yet.</p>
        )}

        {visible < list.length && (
          <div className="sp-more">
            <button
              className="sp-btn sp-btn-ghost"
              onClick={() => setVisible(visible + PAGE)}
            >
              Load More Projects ⌄
            </button>
          </div>
        )}
      </section>
      {submitOpen && <SubmitProject onClose={() => setSubmitOpen(false)} />}
      {open && <ProjectModal p={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
