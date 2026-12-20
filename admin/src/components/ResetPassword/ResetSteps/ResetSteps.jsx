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

/* Which block is the current step for each stage of the page.
   "invalid" sends the person back to step 1 to request a fresh link. */
const ACTIVE_STEP = { invalid: 1, form: 4, done: 5 };

const STATUS = {
  form: { label: "Choose a password", tone: "wait" },
  done: { label: "Password updated", tone: "ok" },
  invalid: { label: "Link not valid", tone: "bad" },
};

export default function ResetSteps({ stage = "form" }) {
  const active = ACTIVE_STEP[stage] ?? 4;
  const status = STATUS[stage] ?? STATUS.form;

  return (
    <section className="rp-steps" aria-label="How resetting your password works">
      <div className="rp-steps__inner">
        <h2 className="rp-steps__headline">
          Almost there. One new password to go.
        </h2>
        <p className="rp-steps__lede">
          Choose a strong password and you are straight back to your students,
          programs and payments.
        </p>

        <div className="rp-canvas">
          <div className="rp-canvas__bar">
            <span className="rp-canvas__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="rp-canvas__title">Reset password</span>
            <span
              className={`rp-canvas__status rp-canvas__status--${status.tone}`}
              aria-live="polite"
            >
              <span className="rp-canvas__status-dot" aria-hidden="true" />
              {status.label}
            </span>
          </div>

          <div className="rp-canvas__body">
            <ol className="rp-stack">
              {STEPS.map(({ tone, hat, parts }, i) => {
                const state =
                  i < active ? "done" : i === active ? "active" : "todo";

                return (
                  <li
                    key={i}
                    className={`rp-block rp-block--${tone} rp-block--${state}${
                      hat ? " rp-block--hat" : ""
                    }`}
                    style={{ "--i": i }}
                  >
                    {parts.map((part, j) =>
                      typeof part === "string" ? (
                        <span key={j}>{part}</span>
                      ) : (
                        <span className="rp-block__pill" key={j}>
                          {part.pill}
                        </span>
                      ),
                    )}
                    {state === "done" && (
                      <span className="rp-block__check" aria-label="Done">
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

      <p className="rp-steps__footer">Innovate. Build. Lead.</p>
    </section>
  );
}
