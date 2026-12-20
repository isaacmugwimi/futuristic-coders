"use client";
import { useRef, useState } from "react";
import "./ForgotPassword.css";
import ForgotForm from "./ForgotForm/ForgotForm";
import ResetSteps from "./ResetSteps/ResetSteps";

const GLYPHS = ["</>", "{ }", "01", "=>", "fn()", "#"];

/* Deterministic values (no Math.random) so server and client render the same markup. */
const PARTICLES = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37 + 11) % 100,
  size: 2 + (i % 3),
  dur: 16 + ((i * 7) % 18),
  delay: -((i * 5) % 24),
  dx: ((i * 13) % 60) - 30,
  glyph: i % 5 === 0 ? GLYPHS[(i / 5) % GLYPHS.length] : null,
}));

export default function ForgotPassword() {
  const ref = useRef(null);

  // "email" while typing, "sent" once the reset link has gone out.
  // The steps panel on the right follows this.
  const [stage, setStage] = useState("email");

  // The spotlight follows the pointer. Only CSS variables change, so nothing re-renders.
  function handlePointerMove(e) {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--fp-mx", `${e.clientX}px`);
    el.style.setProperty("--fp-my", `${e.clientY}px`);
  }

  return (
    <main className="fp" ref={ref} onPointerMove={handlePointerMove}>
      <div className="fp-live" aria-hidden="true">
        <span className="fp-live__aurora fp-live__aurora--a" />
        <span className="fp-live__aurora fp-live__aurora--b" />
        <span className="fp-live__aurora fp-live__aurora--c" />
        <span className="fp-live__grid" />
        <span className="fp-live__spot" />
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={p.glyph ? "fp-live__glyph" : "fp-live__dot"}
            style={{
              "--x": p.x,
              "--s": `${p.size}px`,
              "--d": `${p.dur}s`,
              "--delay": `${p.delay}s`,
              "--dx": `${p.dx}px`,
            }}
          >
            {p.glyph}
          </span>
        ))}
      </div>

      <ForgotForm onStageChange={setStage} />
      <ResetSteps stage={stage} />
    </main>
  );
}
