import { Check } from "lucide-react";
import "./ResetSteps.css";

/* Strings are plain text; { pill } renders a white value slot, like a block input. */
const STEPS = [
  { tone: "orange", hat: true, parts: ["when a password is forgotten"] },
  { tone: "blue", parts: ["enter your", { pill: "email" }] },
  { tone: "violet", parts: ["send a secure", { pill: "link" }] },
  { tone: "teal", parts: ["open it within", { pill: "30 minutes" }] },
  { tone: "green", parts: ["choose a new", { pill: "password" }] },
  { tone: "pink", parts: ["return to your", { pill: "dashboard" }] },
];

/* Which block is the current step for each stage of the form */
const ACTIVE_STEP = { email: 1, sent: 3 };

export default function ResetSteps({ stage = "email" }) {
  const active = ACTIVE_STEP[stage] ?? 1;
  const sent = stage === "sent";

  return (
    <section className="fp-steps" aria-label="How resetting your password works">
      <div className="fp-steps__inner">
        <h2 className="fp-steps__headline">
          Back to your academy in a few steps.
        </h2>
        <p className="fp-steps__lede">
          We email you a secure link to choose a new password, so you can
          return to your students, programs and payments.
        </p>

        <div className="fp-canvas">
          <div className="fp-canvas__bar">
            <span className="fp-canvas__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="fp-canvas__title">Reset password</span>
            <span
              className={`fp-canvas__status${sent ? " fp-canvas__status--sent" : ""}`}
              aria-live="polite"
            >
              <span className="fp-canvas__status-dot" aria-hidden="true" />
              {sent ? "Link sent" : "Waiting for email"}
            </span>
          </div>

          <div className="fp-canvas__body">
            <ol className="fp-stack">
              {STEPS.map(({ tone, hat, parts }, i) => {
                const state =
                  i < active ? "done" : i === active ? "active" : "todo";

                return (
                  <li
                    key={i}
                    className={`fp-block fp-block--${tone} fp-block--${state}${
                      hat ? " fp-block--hat" : ""
                    }`}
                    style={{ "--i": i }}
                  >
                    {parts.map((part, j) =>
                      typeof part === "string" ? (
                        <span key={j}>{part}</span>
                      ) : (
                        <span className="fp-block__pill" key={j}>
                          {part.pill}
                        </span>
                      ),
                    )}
                    {state === "done" && (
                      <span className="fp-block__check" aria-label="Done">
                        <Check size={14} strokeWidth={3.5} aria-hidden="true" />
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      <p className="fp-steps__footer">Innovate. Build. Lead.</p>
    </section>
  );
}
