"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import "../StudentProject.css"; // modal styles
import "./SubmitProject.css";
import ProjectModal from "../ProjectModal";

const TYPES = [
  {
    key: "scratch",
    icon: "🐱",
    label: "Scratch",
    hint: "Upload your .sb3 file or paste a link",
  },
  {
    key: "python",
    icon: "🐍",
    label: "Python",
    hint: "Paste or upload your .py code",
  },
  { key: "web", icon: "🌐", label: "Web Dev", hint: "HTML, CSS & JavaScript" },
];
const KINDS = [
  { key: "games", label: "🎮 Game" },
  { key: "apps", label: "📱 App" },
  { key: "", label: "✨ Other" },
];
const MODULES = ["Module 1", "Module 2", "Module 3", "Module 4"];
const EMOJIS = ["🎮", "🚀", "🌸", "🧮", "✅", "🎨", "🧩", "🌍", "🎂", "🤖"];
const STORE = "sp-submitted"; // MOCK: saved in the browser. Replace with your API later.

const MAX_SB3_MB = 15;

// Friendly checks only. The server must validate again.
async function checkSb3(file) {
  if (!file.name.toLowerCase().endsWith(".sb3"))
    return "That isn't a Scratch project. In Scratch use File → Save to your computer.";
  if (file.size > MAX_SB3_MB * 1024 * 1024)
    return `That file is too big. The limit is ${MAX_SB3_MB} MB.`;
  // An .sb3 is a zip file, so it must start with the letters "PK".
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x50 || head[1] !== 0x4b)
    return "This file looks damaged. Please save it from Scratch again.";
  return "";
}
const EMPTY = {
  type: "scratch",
  student: "",
  module: "Module 1",
  title: "",
  desc: "",
  tag: "games",
  thumb: "🎮",
  scratch: "",
  code: "",
  html: "",
  css: "",
  js: "",
  scratchMode: "file", // "file" | "link"
  sb3: null,
  sb3Url: "",
  consent: false,
};

// Overlay + panel used by the form (same look as the project portal)
function Shell({ onClose, children }) {
  return createPortal(
    <div className="pm-overlay sf-overlay" onClick={onClose}>
      <div
        className="sf sf-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Submit a project"
      >
        <button className="pm-x sf-x" onClick={onClose} aria-label="Close">
          ✕
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}

const scratchId = (v) =>
  (v.match(/projects\/(\d+)/) || v.match(/^\s*(\d{6,})\s*$/) || [])[1] || "";

export default function SubmitProject({ onClose }) {
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState({});
  const [preview, setPreview] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const k = (e) => e.key === "Escape" && !preview && onClose();
    window.addEventListener("keydown", k);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = old;
    };
  }, [preview, onClose]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function onFiles(e) {
    const files = [...e.target.files];
    const next = { ...f };
    for (const file of files) {
      const text = await file.text();
      const ext = file.name.split(".").pop().toLowerCase();
      if (f.type === "python" && ext === "py") next.code = text;
      if (f.type === "web" && ["html", "htm"].includes(ext)) next.html = text;
      if (f.type === "web" && ext === "css") next.css = text;
      if (f.type === "web" && ext === "js") next.js = text;
    }
    setF(next);
    e.target.value = "";
  }
  async function onSb3(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const problem = await checkSb3(file);
    if (problem) {
      setErr((x) => ({ ...x, scratch: problem }));
      return;
    }

    if (f.sb3Url) URL.revokeObjectURL(f.sb3Url);
    setF((cur) => ({ ...cur, sb3: file, sb3Url: URL.createObjectURL(file) }));
    setErr((x) => ({ ...x, scratch: "" }));
  }

  function removeSb3() {
    if (f.sb3Url) URL.revokeObjectURL(f.sb3Url);
    setF({ ...f, sb3: null, sb3Url: "" });
  }

  function draft() {
    return {
      id: "u" + Date.now(),
      status: "pending",
      submitted: "Just now",
      type: f.type,
      student: f.student.trim(),
      module: f.module,
      title: f.title.trim() || "Untitled project",
      desc: f.desc.trim(),
      tag: f.tag,
      thumb: f.thumb,
      scratchId:
        f.type === "scratch" && f.scratchMode === "link"
          ? scratchId(f.scratch)
          : "",
      sb3Url: f.type === "scratch" && f.scratchMode === "file" ? f.sb3Url : "",
      code: f.code,
      html: f.html,
      css: f.css,
      js: f.js,
    };
  }

  function validate() {
    const e = {};
    if (!f.student.trim()) e.student = "Please enter your name";
    if (!f.title.trim()) e.title = "Give your project a title";
    if (f.desc.trim().length < 10)
      e.desc = "Tell us a little about it (at least 10 characters)";
    if (f.type === "scratch") {
      if (f.scratchMode === "file" && !f.sb3)
        e.scratch = "Choose your Scratch project file (.sb3)";
      if (f.scratchMode === "link" && !scratchId(f.scratch))
        e.scratch =
          "Paste a valid link like scratch.mit.edu/projects/123456789";
    }
    if (!f.consent)
      e.consent =
        "A parent or guardian must agree before we can show this project";
    if (f.type === "python" && !f.code.trim()) e.code = "Add your Python code";
    if (f.type === "web" && !f.html.trim()) e.html = "Add your HTML";
    setErr(e);
    return Object.keys(e).length === 0;
  }

  function submit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    try {
      const old = JSON.parse(localStorage.getItem(STORE) || "[]");
      const { sb3Url, ...record } = draft();
      localStorage.setItem(
        STORE,
        JSON.stringify([{ ...record, sb3Name: f.sb3?.name ?? "" }, ...old]),
      );
    } catch {}
    setDone(true);
  }

  function reset() {
    setF(EMPTY);
    setErr({});
    setDone(false);
  }

  if (done)
    return (
      <Shell onClose={onClose}>
        <div className="sf-done">
          <div className="sf-done-icon">🎉</div>
          <h1>Project sent!</h1>
          <p>
            Thanks {f.student.split(" ")[0]}! Your teacher will review{" "}
            <b>{f.title}</b>. Once approved, it will appear in the Project
            Portal.
          </p>
          <div className="sf-row-btns">
            <button className="sf-btn sf-primary" onClick={reset}>
              Submit another
            </button>
            <button className="sf-btn sf-ghost" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </Shell>
    );

  const canPreview =
    f.type === "scratch"
      ? f.scratchMode === "file"
        ? !!f.sb3
        : !!scratchId(f.scratch)
      : f.type === "python"
        ? !!f.code.trim()
        : !!f.html.trim();

  return (
    <>
      <Shell onClose={onClose}>
        <span className="sf-pill">{"</>"} Submit a Project</span>
        <h1 className="sf-title">
          Share Your <span className="sf-grad">Project</span>
        </h1>
        <p className="sf-lead">
          Fill in the details below. Your teacher will check your project before
          it goes live on the portal.
        </p>

        <form className="sf-card" onSubmit={submit} noValidate>
          <h2 className="sf-step">
            <i>1</i> What did you build with?
          </h2>
          <div className="sf-types">
            {TYPES.map((t) => (
              <button
                type="button"
                key={t.key}
                className={`sf-type ${f.type === t.key ? "on" : ""}`}
                onClick={() => {
                  setF({ ...f, type: t.key });
                  setErr({});
                }}
              >
                <span>{t.icon}</span>
                <b>{t.label}</b>
                <small>{t.hint}</small>
              </button>
            ))}
          </div>

          <h2 className="sf-step">
            <i>2</i> About you & your project
          </h2>
          <div className="sf-grid">
            <label>
              Your name
              <input
                value={f.student}
                onChange={set("student")}
                placeholder="e.g. Talia M."
              />
              {err.student && <em>{err.student}</em>}
            </label>
            <label>
              Module
              <select value={f.module} onChange={set("module")}>
                {MODULES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Project title
            <input
              value={f.title}
              onChange={set("title")}
              placeholder="e.g. Space Defender"
              maxLength={60}
            />
            {err.title && <em>{err.title}</em>}
          </label>
          <label>
            Short description
            <textarea
              rows={3}
              value={f.desc}
              onChange={set("desc")}
              maxLength={160}
              placeholder="What does your project do? How do you use it?"
            />
            <small>{f.desc.length}/160</small>
            {err.desc && <em>{err.desc}</em>}
          </label>

          <div className="sf-label">What kind of project is it?</div>
          <div className="sf-kinds">
            {KINDS.map((k) => (
              <button
                type="button"
                key={k.key}
                className={f.tag === k.key ? "on" : ""}
                onClick={() => setF({ ...f, tag: k.key })}
              >
                {k.label}
              </button>
            ))}
          </div>
          <div className="sf-label">Pick a cover icon</div>
          <div className="sf-emojis">
            {EMOJIS.map((e) => (
              <button
                type="button"
                key={e}
                className={f.thumb === e ? "on" : ""}
                onClick={() => setF({ ...f, thumb: e })}
              >
                {e}
              </button>
            ))}
          </div>

          <h2 className="sf-step">
            <i>3</i> Add your project
          </h2>
          {f.type === "scratch" && (
            <>
              <div className="sf-kinds">
                <button
                  type="button"
                  className={f.scratchMode === "file" ? "on" : ""}
                  onClick={() => {
                    setF({ ...f, scratchMode: "file" });
                    setErr({});
                  }}
                >
                  ⬆ Upload .sb3 file
                </button>
                <button
                  type="button"
                  className={f.scratchMode === "link" ? "on" : ""}
                  onClick={() => {
                    setF({ ...f, scratchMode: "link" });
                    setErr({});
                  }}
                >
                  🔗 Paste link
                </button>
              </div>

              {f.scratchMode === "file" ? (
                <>
                  {f.sb3 ? (
                    <div className="sf-filechip">
                      <span>🐱 {f.sb3.name}</span>
                      <small>{(f.sb3.size / 1024 / 1024).toFixed(1)} MB</small>
                      <button type="button" onClick={removeSb3}>
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className="sf-upload">
                      ⬆ Choose your .sb3 file
                      <input
                        type="file"
                        accept=".sb3"
                        onChange={onSb3}
                        hidden
                      />
                    </label>
                  )}
                  <small>
                    In Scratch click <b>File → Save to your computer</b>.
                    Maximum {MAX_SB3_MB} MB.
                  </small>
                  {err.scratch && <em>{err.scratch}</em>}
                </>
              ) : (
                <label>
                  Scratch project link
                  <input
                    value={f.scratch}
                    onChange={set("scratch")}
                    placeholder="https://scratch.mit.edu/projects/123456789"
                  />
                  <small>
                    In Scratch, click <b>Share</b> first so the project is
                    public, then copy its link.
                  </small>
                  {err.scratch && <em>{err.scratch}</em>}
                </label>
              )}
            </>
          )}
          {f.type === "python" && (
            <>
              <label className="sf-upload">
                ⬆ Upload a .py file
                <input type="file" accept=".py" onChange={onFiles} hidden />
              </label>
              <label>
                Python code
                <textarea
                  className="sf-mono"
                  rows={11}
                  value={f.code}
                  onChange={set("code")}
                  spellCheck={false}
                  placeholder={"import turtle\nt = turtle.Turtle()\n..."}
                />
                {err.code && <em>{err.code}</em>}
              </label>
            </>
          )}
          {f.type === "web" && (
            <>
              <label className="sf-upload">
                ⬆ Upload .html / .css / .js files
                <input
                  type="file"
                  accept=".html,.htm,.css,.js"
                  multiple
                  onChange={onFiles}
                  hidden
                />
              </label>
              <label>
                HTML
                <textarea
                  className="sf-mono"
                  rows={7}
                  value={f.html}
                  onChange={set("html")}
                  spellCheck={false}
                  placeholder="<h1>Hello!</h1>"
                />
                {err.html && <em>{err.html}</em>}
              </label>
              <div className="sf-grid">
                <label>
                  CSS
                  <textarea
                    className="sf-mono"
                    rows={6}
                    value={f.css}
                    onChange={set("css")}
                    spellCheck={false}
                  />
                </label>
                <label>
                  JavaScript
                  <textarea
                    className="sf-mono"
                    rows={6}
                    value={f.js}
                    onChange={set("js")}
                    spellCheck={false}
                  />
                </label>
              </div>
            </>
          )}
          <label className="sf-consent">
            <input
              type="checkbox"
              checked={f.consent}
              onChange={(e) => setF({ ...f, consent: e.target.checked })}
            />
            <span>
              A parent or guardian agrees that this project and the student's
              name may be shown on the Futuristic Coders website.
            </span>
          </label>
          {err.consent && <em>{err.consent}</em>}

          <div className="sf-actions">
            <button
              type="button"
              className="sf-btn sf-ghost"
              disabled={!canPreview}
              onClick={() => setPreview(draft())}
            >
              ▷ Preview my project
            </button>
            <button type="submit" className="sf-btn sf-primary">
              ⬆ Submit for review
            </button>
          </div>
        </form>
      </Shell>
      {preview && <ProjectModal p={preview} onClose={() => setPreview(null)} />}
    </>
  );
}
