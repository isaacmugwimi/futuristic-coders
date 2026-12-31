"use client";

import "./SendCertificateModal.css";
import { useState } from "react";
import { createPortal } from "react-dom";
import { toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";
import { Send } from "lucide-react";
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

export default function SendCertificateModal({
  students,
  initialIds,
  onClose,
}) {
  const [picked, setPicked] = useState(() => new Set(initialIds));
  const [choice, setChoice] = useState("parent");
  const [current, setCurrent] = useState(null); // student being drawn
  const [progress, setProgress] = useState(null); // { done, total }
  const [failures, setFailures] = useState([]);

  const statuses = useEmailStatuses().data?.data ?? [];
  const sendEmail = useSendCertificateEmail();
  const sending = progress !== null && progress.done < progress.total;

  const chosen = students.filter((s) => picked.has(s.id));
  const ready = chosen.filter((s) => recipientsFor(s, choice).length > 0);
  const emails = ready.reduce(
    (sum, s) => sum + recipientsFor(s, choice).length,
    0,
  );

  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const sentTo = (s) =>
    statuses
      .filter(
        (r) => r.certificate_no === s.certificate.number && r.status === "sent",
      )
      .map((r) => r.recipient_type);

  async function send() {
    const queue = ready;
    setFailures([]);
    setProgress({ done: 0, total: queue.length });

    for (let i = 0; i < queue.length; i += 1) {
      const s = queue[i];
      try {
        setCurrent(s);
        await wait(100); // let React draw it
        const node = document.querySelector(".scm-stage .cv-cert");
        console.log("1. Making PDF for", s.fullName);
        const pdfBase64 = await buildPdf(node);
        console.log(
          "2. Sending. Size in KB:",
          Math.round(pdfBase64.length / 1024),
        );
        const response = await sendEmail.mutateAsync({
          certificateNo: s.certificate.number,
          recipient: choice,
          pdfBase64: await buildPdf(node),
        });
        console.log("3. Server replied", response);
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
      subtitle={`${ready.length} ready · ${emails} email(s)`}
      onClose={sending ? () => {} : onClose}
      footer={
        <button
          type="button"
          className="scm-send"
          disabled={sending || ready.length === 0}
          onClick={send}
        >
          <Send size={16} aria-hidden="true" />
          {sending
            ? `Sending ${progress.done + 1} of ${progress.total}…`
            : "Send"}
        </button>
      }
    >
      <fieldset className="scm-choices" disabled={sending}>
        <legend>Send to</legend>
        {CHOICES.map((c) => (
          <label key={c.value}>
            <input
              type="radio"
              name="scm-recipient"
              checked={choice === c.value}
              onChange={() => setChoice(c.value)}
            />
            {c.label}
          </label>
        ))}
      </fieldset>

      <button
        type="button"
        className="scm-all"
        disabled={sending}
        onClick={() =>
          setPicked(
            chosen.length === students.length
              ? new Set()
              : new Set(students.map((s) => s.id)),
          )
        }
      >
        {chosen.length === students.length ? "Clear all" : "Select all"}
      </button>

      <ul className="scm-list">
        {students.map((s) => {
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
                  <small className={to.length ? "" : "scm-missing"}>
                    {to.length
                      ? to.map(([, email]) => email).join(", ")
                      : "No email, will be skipped"}
                  </small>
                  {sent.length > 0 && (
                    <small className="scm-sent">
                      Already sent to {sent.join(" and ")}
                    </small>
                  )}
                </span>
              </label>
            </li>
          );
        })}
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
