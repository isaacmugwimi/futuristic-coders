"use client";

import "./StudentQuickView.css";
import { useEffect, useState } from "react";
import { Award, MessageCircle, Send, X } from "lucide-react";
import { PUBLIC_SITE_URL,certificateEligibility, listOf, toUiEnrollment } from "@/src/data/students";
import { useAllStudents } from "@/src/hooks/students/useStudentQueries";
import { useIssueCertificate } from "@/src/hooks/students/useStudentMutation";
import SendCertificateModal from "@/src/components/SendCertificateModal/SendCertificateModal";

export default function StudentQuickView({ row, program, onClose }) {
  const query = useAllStudents({ view: "enrollments" });
  const issue = useIssueCertificate();
  const [sending, setSending] = useState(false);

  // The full record, which has the emails and certificate.
  const student = listOf(query.data)
    .map((r) => toUiEnrollment(r, new Map([[program.id, program.duration_weeks]])))
    .find(
      (s) =>
        s.programId === program.id &&
        [s.id, s.enrollmentId, s.studentId].some((id) => id && [row.id, row.enrollment_id, row.student_id].includes(id)),
    );
  const eligible = student && !student.certificate ? certificateEligibility(student) : null;
  const phone = String(row.guardian_phone ?? "").replace(/\D/g, "").match(/^(?:254|0)?([17]\d{8})$/);

  const cert = student?.certificate?.number;
const message = [
  `Hello ${student?.guardian_name || "Parent/Guardian"}, this is Futuristic Coders.`,
  cert
    ? `${row.full_name}'s certificate for ${program.title} is ready. Verify it here: ${PUBLIC_SITE_URL}/verify?code=${encodeURIComponent(cert)}`
    : `We are reaching out about ${row.full_name}'s progress in ${program.title}.`,
  Number(row.balance) > 0
    ? `The fee balance is KSh ${Number(row.balance).toLocaleString("en-KE")}.`
    : "",
  "Thank you.",
].filter(Boolean).join("\n\n");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !sending && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sending, onClose]);

  return (
    <>
      <div className="sq" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <aside className="sq__panel" role="dialog" aria-label={row.full_name}>
          <button type="button" className="sq__close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
          <span className="sq__avatar">{row.full_name.trim()[0]}</span>
          <h3>{row.full_name}</h3>
          <p>{program.title}</p>

          <dl>
            {[
              ["Status", row.status.replace("_", " ")],
              ["Fee balance", `KSh ${Number(row.balance).toLocaleString("en-KE")}`],
              ["Attendance", student?.attendance == null ? "No records" : `${student.attendance}%`],
              ["Guardian", student?.guardian_name || "–"],
              ["Phone", row.guardian_phone || "–"],
              ["Email", student?.guardian_email || student?.email || "–"],
              ["Certificate", student?.certificate?.number || "Not issued"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {query.isLoading && <p>Loading details…</p>}
          {!query.isLoading && !student && <p role="alert">Couldn’t find this student’s full record.</p>}

          {student?.certificate && (
            <button type="button" className="sq__main" onClick={() => setSending(true)}>
              <Send size={16} /> Send certificate
            </button>
          )}
          {eligible?.type && (
            <button
              type="button"
              className="sq__main"
              disabled={issue.isPending}
              onClick={() => issue.mutate({ enrollmentId: student.enrollmentId, data: { certificateType: eligible.type } })}
            >
              <Award size={16} /> {issue.isPending ? "Issuing…" : "Issue certificate"}
            </button>
          )}
          {eligible && !eligible.type && <p>Not eligible yet: {eligible.reason}.</p>}
          {issue.isError && <p role="alert">{issue.error.message}</p>}

          {phone && (
            <a href={`https://wa.me/254${phone[1]}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={16} /> WhatsApp guardian
            </a>
          )}
        </aside>
      </div>

      {sending && (
        <SendCertificateModal students={[student]} initialIds={[student.id]} onClose={() => setSending(false)} />
      )}
    </>
  );
}