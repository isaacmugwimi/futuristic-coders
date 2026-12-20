"use client";
import { Suspense, useRef, useState } from "react";
import "./ResetPassword.css";
import ResetForm from "./ResetForm/ResetForm";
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

export default function ResetPassword() {
  const ref = useRef(null);

  // "form" while choosing a password, "done" after success,
  // "invalid" when the link is missing, expired or already used.
  // The steps panel on the right follows this.
  const [stage, setStage] = useState("form");

  // The spotlight follows the pointer. Only CSS variables change, so nothing re-renders.
  function handlePointerMove(e) {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rp-mx", `${e.clientX}px`);
    el.style.setProperty("--rp-my", `${e.clientY}px`);
  }

  return (
    <main className="rp" ref={ref} onPointerMove={handlePointerMove}>
      <div className="rp-live" aria-hidden="true">
        <span className="rp-live__aurora rp-live__aurora--a" />
        <span className="rp-live__aurora rp-live__aurora--b" />
        <span className="rp-live__aurora rp-live__aurora--c" />
        <span className="rp-live__grid" />
        <span className="rp-live__spot" />
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={p.glyph ? "rp-live__glyph" : "rp-live__dot"}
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

      {/* useSearchParams (inside ResetForm) needs a Suspense boundary in the App Router */}
      <Suspense fallback={<section className="rp-placeholder" aria-hidden="true" />}>
        <ResetForm onStageChange={setStage} />
      </Suspense>

      <ResetSteps stage={stage} />
    </main>
  );
}
