"use client";
import { useRef } from "react";
import "./SignIn.css";
import AuthForm from "./AuthForm/AuthForm";
import BlockStack from "./BlockStack/BlockStack";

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

export default function SignIn() {
  const ref = useRef(null);

  // The spotlight follows the pointer. Only CSS variables change, so nothing re-renders.
  function handlePointerMove(e) {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--mx", `${e.clientX}px`);
    el.style.setProperty("--my", `${e.clientY}px`);
  }

  return (
    <main className="signin" ref={ref} onPointerMove={handlePointerMove}>
      <div className="live" aria-hidden="true">
        <span className="live__aurora live__aurora--a" />
        <span className="live__aurora live__aurora--b" />
        <span className="live__aurora live__aurora--c" />
        <span className="live__grid" />
        <span className="live__spot" />
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={p.glyph ? "live__glyph" : "live__dot"}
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

      <AuthForm />
      <BlockStack />
    </main>
  );
}
