import "./BlockStack.css";

/* Strings are plain text; { pill } renders a white value slot, like a block input. */
const BLOCKS = [
  { tone: "orange", hat: true, parts: ["when an admin signs in"] },
  { tone: "blue", parts: ["open the", { pill: "dashboard" }] },
  { tone: "violet", parts: ["track progress of", { pill: "students" }] },
  { tone: "teal", parts: ["keep", { pill: "programs" }, "up to date"] },
  { tone: "green", parts: ["collect", { pill: "payments" }] },
  { tone: "pink", parts: ["issue", { pill: "certificates" }] },
];

export default function BlockStack() {
  return (
    <section className="blocks" aria-label="What you can do in the admin portal">
      <div className="blocks__inner">
        <h1 className="blocks__headline">
          Everything your academy runs on, snapped together.
        </h1>
        <p className="blocks__lede">
          One portal for the people, the lessons and the money behind every
          class.
        </p>

        <div className="canvas">
          <div className="canvas__bar">
            <span className="canvas__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="canvas__title">My academy</span>
            <span className="canvas__status">
              <span className="canvas__status-dot" aria-hidden="true" />
              Running
            </span>
          </div>

          <div className="canvas__body">
            <ol className="stack">
              {BLOCKS.map(({ tone, hat, parts }, i) => (
                <li
                  key={i}
                  className={`block block--${tone}${hat ? " block--hat" : ""}`}
                  style={{ "--i": i }}
                >
                  {parts.map((part, j) =>
                    typeof part === "string" ? (
                      <span key={j}>{part}</span>
                    ) : (
                      <span className="block__pill" key={j}>
                        {part.pill}
                      </span>
                    ),
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <p className="blocks__footer">Innovate. Build. Lead.</p>
    </section>
  );
}
