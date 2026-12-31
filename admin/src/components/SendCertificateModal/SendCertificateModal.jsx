"use client";

import "./SendCertificateModal.css";
import { useState } from "react";
import { createPortal } from "react-dom";
import { toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";
import { Mail, Search, Send } from "lucide-react";
import { CertificateArtwork, Dialog } from "../CertificateView/CertificateView";
import { useEmailStatuses } from "@/src/hooks/students/useStudentQueries";
import { useSendCertificateEmail } from "@/src/hooks/students/useStudentMutation";

const CHOICES = [
  { value: "parent", label: "Parent" },
  { value: "student", label: "Student" },
  { value: "both", label: "Both" },
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The addresses this choice would use (the backend looks them up again).
const recipientsFor = (s, choice) => {
  const all = [
    ["parent", s.guardian_email],
    ["student", s.email],
  ].filter(([type, email]) => email && (choice === "both" || choice === type));

  return all.filter(
    ([, email], i) =>
      all.findIndex(([, e]) => e.toLowerCase() === email.toLowerCase()) === i,
  );
};

// Turns the certificate drawn off screen into a base64 A4 landscape PDF.
async function buildPdf(node) {
  const images = [...node.querySelectorAll("img")];
  images.forEach((img) => (img.loading = "eager"));
  await Promise.all(images.map((img) => img.decode()));
  await document.fonts.ready;

  const options = { pixelRatio: 1.5, quality: 0.92, backgroundColor: "#fff" };
  await toJpeg(node, options); // first pass warms up fonts and images
  const picture = await toJpeg(node, options);

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  pdf.addImage(picture, "JPEG", 0, 6, 297, 198);
  return pdf.output("datauristring").split("base64,")[1];
}

export default function SendCertificateModal({ students, initialIds, onClose }) {
  const [picked, setPicked] = useState(() => new Set(initialIds));
  const [choice, setChoice] = useState("parent");
  const [current, setCurrent] = useState(null); // student being drawn
  const [progress, setProgress] = useState(null); // { done, total }
  const [failures, setFailures] = useState([]);

  const [search, setSearch] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [sentNow, setSentNow] = useState([]); // sent since this popup opened

  const statusQuery = useEmailStatuses();
  const statuses = [...(statusQuery.data?.data ?? []), ...sentNow];
  const sendEmail = useSendCertificateEmail();
  const sending = progress !== null && progress.done < progress.total;

  const chosen = students.filter((s) => picked.has(s.id));
  const ready = chosen.filter((s) => recipientsFor(s, choice).length > 0);
  const emails = ready.reduce(
    (sum, s) => sum + recipientsFor(s, choice).length,
    0,
  );

  const toggle = (id) => {
    setConfirming(false);
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sentTo = (s) =>
    statuses
      .filter(
        (r) =>
          r.certificate_no === s.certificate.number && r.status === "sent",
      )
      .map((r) => r.recipient_type);

  // Has any address we are about to use already received this certificate?
  const alreadyGot = (s) => {
    const emailOf = { parent: s.guardian_email, student: s.email };
    const got = sentTo(s).map((type) => emailOf[type]?.toLowerCase());
    return recipientsFor(s, choice).some(([, email]) =>
      got.includes(email.toLowerCase()),
    );
  };
  const repeats = ready.filter(alreadyGot);

  const q = search.trim().toLowerCase();
  const visible = students.filter((s) =>
    `${s.fullName} ${s.program} ${s.certificate.number}`
      .toLowerCase()
      .includes(q),
  );
  const allVisiblePicked =
    visible.length > 0 && visible.every((s) => picked.has(s.id));

  const toggleAll = () => {
    setConfirming(false);
    setPicked((prev) => {
      const next = new Set(prev);
      visible.forEach((s) =>
        allVisiblePicked ? next.delete(s.id) : next.add(s.id),
      );
      return next;
    });
  };

  // Ask first if it was sent before, or if we couldn't check.
  function handleSend() {
    if (repeats.length > 0 || statusQuery.isError) setConfirming(true);
    else send();
  }

  async function send() {
    setConfirming(false);
    const queue = ready;
    setFailures([]);
    setProgress({ done: 0, total: queue.length });

    for (let i = 0; i < queue.length; i += 1) {
      const s = queue[i];
      try {
        setCurrent(s);
        await wait(100); // let React draw it
        const node = document.querySelector(".scm-stage .cv-cert");
        const response = await sendEmail.mutateAsync({
          certificateNo: s.certificate.number,
          recipient: choice,
          pdfBase64: await buildPdf(node),
        });
        setSentNow((list) => [
          ...list,
          ...response.data
            .filter((r) => r.status !== "failed")
            .map((r) => ({
              certificate_no: s.certificate.number,
              recipient_type: r.type,
              status: "sent",
            })),
        ]);
        const failed = response.data.filter((r) => r.status === "failed");
        if (failed.length) {
          setFailures((f) => [
            ...f,
            ...failed.map((r) => `${s.fullName} (${r.type}): ${r.error}`),
          ]);
          // No point continuing once Resend's limit is reached.
          if (failed.some((r) => /quota/i.test(r.error))) break;
        }
      } catch (err) {
        const message = err?.response?.data?.message ?? err.message;
        setFailures((f) => [...f, `${s.fullName}: ${message}`]);
      }
      setProgress({ done: i + 1, total: queue.length });
      await wait(600); // stay under the sending rate limit
    }

    setCurrent(null);
    setProgress((p) => ({ ...p, total: p.done }));
  }

  return (
    <Dialog
      title="Email certificates"
      onClose={sending ? () => {} : onClose}
      footer={
        confirming ? (
          <div className="scm-confirm" role="alert">
            <p>
              <strong>Send again?</strong>{" "}
              {repeats.length > 0
                ? `Already sent for: ${repeats
                    .map((s) => `${s.fullName} (${s.program})`)
                    .join(", ")}.`
                : "We couldn't check whether these were sent before."}
            </p>
            <div>
              <button
                type="button"
                className="scm-no"
                onClick={() => setConfirming(false)}
              >
                No, don&apos;t send
              </button>
              <button type="button" className="scm-send" onClick={send}>
                Yes, send again
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="scm-send"
            disabled={sending || statusQuery.isLoading || ready.length === 0}
            onClick={handleSend}
          >
            <Send size={16} aria-hidden="true" />
            {sending
              ? `Sending ${progress.done + 1} of ${progress.total}…`
              : `Send ${emails} email${emails === 1 ? "" : "s"}`}
          </button>
        )
      }
    >
      <div className="scm-banner">
        <span>
          <Mail size={24} aria-hidden="true" />
        </span>
        <div>
          <strong>Share the achievement</strong>
          <p>
            {chosen.length} selected, {ready.length} ready to send
          </p>
        </div>
      </div>

      <fieldset className="scm-choices" disabled={sending}>
        <legend>Send to</legend>
        {CHOICES.map((c) => (
          <label key={c.value}>
            <input
              type="radio"
              name="scm-recipient"
              checked={choice === c.value}
              onChange={() => {
                setConfirming(false);
                setChoice(c.value);
              }}
            />
            <span>{c.label}</span>
          </label>
        ))}
      </fieldset>

      <div className="scm-tools">
        <label className="scm-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or program"
            aria-label="Search students"
          />
        </label>
        <button
          type="button"
          className="scm-all"
          disabled={sending || visible.length === 0}
          onClick={toggleAll}
        >
          {allVisiblePicked ? "Clear all" : "Select all"}
        </button>
      </div>

      <ul className="scm-list">
        {visible.map((s) => {
          const to = recipientsFor(s, choice);
          const sent = sentTo(s);
          return (
            <li key={s.id}>
              <label>
                <input
                  type="checkbox"
                  checked={picked.has(s.id)}
                  disabled={sending}
                  onChange={() => toggle(s.id)}
                />
                <span>
                  <strong>{s.fullName}</strong>
                  <small>{s.program}</small>
                  <small className={to.length ? "" : "scm-missing"}>
                    {to.length
                      ? to.map(([, email]) => email).join(", ")
                      : "No email, will be skipped"}
                  </small>
                </span>
                <em className={sent.length ? "scm-sent" : "scm-new"}>
                  {sent.length
                    ? `Sent to ${[...new Set(sent)].join(" and ")}`
                    : "Not sent"}
                </em>
              </label>
            </li>
          );
        })}
        {visible.length === 0 && <li>No student matches.</li>}
      </ul>

      {progress && !sending && (
        <p role="status" className="scm-done">
          Finished. {failures.length} problem(s).
        </p>
      )}
      {failures.length > 0 && (
        <ul className="scm-errors">
          {failures.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}

      {current &&
        createPortal(
          <div className="scm-stage" aria-hidden="true">
            <CertificateArtwork key={current.id} student={current} />
          </div>,
          document.body,
        )}
    </Dialog>
  );
}