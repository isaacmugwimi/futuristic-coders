"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const SK = "https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/";
const TW = "https://turbowarp.org";
const safe = (s) => JSON.stringify(s).replace(/</g, "\\u003c");

// Picks the right Scratch page for a project.
// - uploaded .sb3 file (p.sb3Url) -> TurboWarp, loaded from that file
// - shared Scratch project (p.scratchId) -> Scratch embed / TurboWarp editor
// mode: "play" (stage + green flag) | "blocks" (full editor with the blocks)
function scratchSrc(p, mode) {
  if (p.sb3Url) {
    const url = encodeURIComponent(p.sb3Url);
    return mode === "blocks"
      ? `${TW}/editor?project_url=${url}`
      : `${TW}/embed.html?project_url=${url}`;
  }
  return mode === "blocks"
    ? `${TW}/${p.scratchId}/editor`
    : `https://scratch.mit.edu/projects/${p.scratchId}/embed`;
}

// Page that runs a Python or Web project inside a sandboxed iframe
function buildDoc(p) {
  if (p.type === "web")
    return `<style>${p.css || ""}</style>${p.html || ""}<script>${p.js || ""}<\/script>`;
  return `<body style="margin:0;padding:12px;background:#0d1430;color:#e2e8f0;font:14px monospace">
<div id="turtle"></div><pre id="out"></pre>
<script src="${SK}skulpt.min.js"><\/script><script src="${SK}skulpt-stdlib.js"><\/script>
<script>
const out=document.getElementById("out");
Sk.configure({output:t=>out.textContent+=t,inputfun:q=>prompt(q),inputfunTakesPrompt:true,
read:x=>{if(!Sk.builtinFiles||!Sk.builtinFiles.files[x])throw"File not found: "+x;return Sk.builtinFiles.files[x]}});
(Sk.TurtleGraphics=Sk.TurtleGraphics||{}).target="turtle";
Sk.misceval.asyncToPromise(()=>Sk.importMainWithBody("<stdin>",false,${safe(p.code || "")},true))
.catch(e=>out.textContent+="\\n"+String(e));
<\/script></body>`;
}

const LABEL = { scratch: "Scratch", python: "Python", web: "Web Dev" };

export default function ProjectModal({ p, onClose }) {
  const [tab, setTab] = useState("stage");
  const [started, setStarted] = useState(false);
  const [run, setRun] = useState(0); // bump to restart
  const stage = useRef(null);
  const isGame = p.tag === "games";
  const isScratch = p.type === "scratch";

  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = old;
    };
  }, [onClose]);

  const code =
    p.type === "python"
      ? p.code
      : p.type === "web"
        ? `<!-- HTML -->\n${p.html || ""}\n\n/* CSS */\n${p.css || ""}\n\n// JavaScript\n${p.js || ""}`
        : "";

  return createPortal(
    <div className="pm-overlay" onClick={onClose}>
      <div
        className={`pm t-${p.type}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={p.title}
      >
        <header className="pm-head">
          <div>
            <span className="pm-type">
              {LABEL[p.type]}
              {isGame ? " • Game" : ""}
            </span>
            <h3>{p.title}</h3>
            <span className="pm-by">
              👤 {p.student} &nbsp;·&nbsp; 📅 {p.module}
            </span>
          </div>
          <button className="pm-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        {/* Tabs now show for every type, including Scratch */}
        <nav className="pm-tabs">
          <button
            className={tab === "stage" ? "on" : ""}
            onClick={() => setTab("stage")}
          >
            {p.type === "web"
              ? "🌐 Preview"
              : isScratch
                ? "🏁 Play"
                : "▶ Output"}
          </button>
          <button
            className={tab === "code" ? "on" : ""}
            onClick={() => setTab("code")}
          >
            {isScratch ? "🧩 Blocks" : "</> Code"}
          </button>
        </nav>

        {tab === "stage" ? (
          <div className="pm-stage" ref={stage}>
            {!started ? (
              <button className="pm-start" onClick={() => setStarted(true)}>
                <span className="pm-start-icon">{isScratch ? "🏁" : "▶"}</span>
                <span className="pm-start-text">
                  {isGame
                    ? "Play Game"
                    : p.type === "python"
                      ? "Run Program"
                      : "Launch Project"}
                </span>
              </button>
            ) : isScratch ? (
              <iframe
                key={run}
                title={p.title}
                className="pm-frame"
                allowFullScreen
                allow="fullscreen"
                src={scratchSrc(p, "play")}
              />
            ) : (
              <iframe
                key={run}
                title={p.title}
                className="pm-frame"
                srcDoc={buildDoc(p)}
                sandbox="allow-scripts allow-modals allow-forms allow-pointer-lock"
              />
            )}
          </div>
        ) : isScratch ? (
          // Blocks tab: the Scratch editor, so visitors can see the blocks
          <div className="pm-stage">
            <iframe
              title={`${p.title} blocks`}
              className="pm-frame pm-frame--editor"
              allowFullScreen
              allow="fullscreen; autoplay"
              src={scratchSrc(p, "blocks")}
            />
          </div>
        ) : (
          <pre className="pm-code">{code}</pre>
        )}

        <footer className="pm-foot">
          <p>{p.desc}</p>
          <div className="pm-actions">
            {started && tab === "stage" && (
              <button onClick={() => setRun(run + 1)}>↻ Restart</button>
            )}
            {tab === "stage" && started && (
              <button onClick={() => stage.current?.requestFullscreen?.()}>
                ⛶ Fullscreen
              </button>
            )}
            {isScratch && p.scratchId && (
              <a
                href={`https://scratch.mit.edu/projects/${p.scratchId}/`}
                target="_blank"
                rel="noreferrer"
              >
                See blocks on Scratch ↗
              </a>
            )}
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}