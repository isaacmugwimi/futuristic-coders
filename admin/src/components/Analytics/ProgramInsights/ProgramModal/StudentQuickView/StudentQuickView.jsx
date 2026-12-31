"use client";

import "./StudentQuickView.css";
import { useEffect, useState } from "react";
import { Award, MessageCircle, Pencil, Send, X } from "lucide-react";
import {
  PUBLIC_SITE_URL,
  certificateEligibility,
  listOf,
  toUiEnrollment,
} from "@/src/data/students";
import { useAllStudents } from "@/src/hooks/students/useStudentQueries";
import { usePrograms } from "@/src/hooks/programs/useProgramQueries";
import {
  useIssueCertificate,
  useRecordPayment,
  useUpdateEnrollment,
  useUpdateEnrollmentStatus,
  useUpdateStudent,
} from "@/src/hooks/students/useStudentMutation";
import { StudentFormModal } from "@/src/components/StudentModals/StudentModals";
import SendCertificateModal from "@/src/components/SendCertificateModal/SendCertificateModal";

// Drop empty values so the backend keeps what it has.
const compact = (o) =>
  Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== "" && v != null),
  );

export default function StudentQuickView({ row, program, onClose }) {
  const query = useAllStudents({ view: "enrollments" });
  const issue = useIssueCertificate();
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saveError, setSaveError] = useState("");
  const programs = listOf(usePrograms().data);
  const updateStudent = useUpdateStudent();
  const updateEnrollment = useUpdateEnrollment();
  const updateStatus = useUpdateEnrollmentStatus();
  const recordPayment = useRecordPayment();

  // The full record, which has the emails and certificate.
  const student = listOf(query.data)
    .map((r) =>
      toUiEnrollment(r, new Map([[program.id, program.duration_weeks]])),
    )
    .find(
      (s) =>
        s.programId === program.id &&
        [s.id, s.enrollmentId, s.studentId].some(
          (id) =>
            id && [row.id, row.enrollment_id, row.student_id].includes(id),
        ),
    );
  const eligible =
    student && !student.certificate ? certificateEligibility(student) : null;
  const phone = String(row.guardian_phone ?? "")
    .replace(/\D/g, "")
    .match(/^(?:254|0)?([17]\d{8})$/);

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
  ]
    .filter(Boolean)
    .join("\n\n");

  // The shape the update form expects.
  const formStudent = student && {
    ...student,
    id: student.studentId ?? student.id,
    ageGroup: student.ageGroup ?? student.age_group,
    guardianName: student.guardianName ?? student.guardian_name,
    guardianPhone: student.guardianPhone ?? student.guardian_phone,
    guardianEmail: student.guardianEmail ?? student.guardian_email,
  };

  // Same rules as saving on the Students page.
  async function save(data) {
    setSaveError("");
    const old = formStudent;
    const enrollmentId = old.enrollmentId;
    const pick = [
      "fullName",
      "email",
      "phone",
      "guardianName",
      "guardianPhone",
      "guardianEmail",
      "ageGroup",
      "county",
      "notes",
    ];
    try {
      await updateStudent.mutateAsync({
        id: old.id,
        data: compact(Object.fromEntries(pick.map((k) => [k, data[k]]))),
      });
      const statusChanged = data.status && data.status !== old.status;
      if (statusChanged)
        await updateStatus.mutateAsync({
          id: enrollmentId,
          status: data.status,
        });
      const changes = {};
      const fee = data.fee ?? data.agreedFee;
      if (fee !== undefined && fee !== "" && Number(fee) !== old.fee)
        changes.agreedFee = Number(fee);
      if (
        data.progress !== undefined &&
        data.progress !== "" &&
        Number(data.progress) !== old.progress &&
        !(statusChanged && data.status === "completed")
      )
        changes.progress = Number(data.progress);
      if (
        data.finalScore != null &&
        data.finalScore !== "" &&
        Number(data.finalScore) !== old.finalScore
      )
        changes.finalScore = Number(data.finalScore);
      if (data.enrolledOn && data.enrolledOn !== old.enrolledOn)
        changes.enrolledOn = data.enrolledOn;
      if (Object.keys(changes).length)
        await updateEnrollment.mutateAsync({ id: enrollmentId, data: changes });
      if (data.payment)
        await recordPayment.mutateAsync({
          enrollmentId,
          data: compact(data.payment),
        });
      setEditing(false);
    } catch (err) {
      setEditing(false);
      setSaveError(err.message);
    }
  }

  useEffect(() => {
    const onKey = (e) =>
      e.key === "Escape" && !sending && !editing && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sending, editing, onClose]);

  return (
    <>
      <div
        className="sq"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <aside className="sq__panel" role="dialog" aria-label={row.full_name}>
          <button
            type="button"
            className="sq__close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
          <span className="sq__avatar">{row.full_name.trim()[0]}</span>
          <h3>{row.full_name}</h3>
          <p>{program.title}</p>

          <dl>
            {[
              ["Status", row.status.replace("_", " ")],
              [
                "Fee balance",
                `KSh ${Number(row.balance).toLocaleString("en-KE")}`,
              ],
              [
                "Attendance",
                student?.attendance == null
                  ? "No records"
                  : `${student.attendance}%`,
              ],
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
          {!query.isLoading && !student && (
            <p role="alert">Couldn’t find this student’s full record.</p>
          )}

          {student && (
            <button
              type="button"
              className="sq__edit"
              onClick={() => setEditing(true)}
            >
              <Pencil size={16} /> Update student
            </button>
          )}
          {saveError && <p role="alert">Could not save: {saveError}</p>}

          {student?.certificate && (
            <button
              type="button"
              className="sq__main"
              onClick={() => setSending(true)}
            >
              <Send size={16} /> Send certificate
            </button>
          )}
          {eligible?.type && (
            <button
              type="button"
              className="sq__main"
              disabled={issue.isPending}
              onClick={() =>
                issue.mutate({
                  enrollmentId: student.enrollmentId,
                  data: { certificateType: eligible.type },
                })
              }
            >
              <Award size={16} />{" "}
              {issue.isPending ? "Issuing…" : "Issue certificate"}
            </button>
          )}
          {eligible && !eligible.type && (
            <p>Not eligible yet: {eligible.reason}.</p>
          )}
          {issue.isError && <p role="alert">{issue.error.message}</p>}

          {phone && (
            <a
              href={`https://wa.me/254${phone[1]}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} /> WhatsApp guardian
            </a>
          )}
        </aside>
      </div>

      {editing && (
        <StudentFormModal
          student={formStudent}
          programs={programs}
          ageGroups={[
            ...new Set(programs.map((p) => p.age_group).filter(Boolean)),
          ]}
          onSave={save}
          onClose={() => setEditing(false)}
        />
      )}

      {sending && (
        <SendCertificateModal
          students={[student]}
          initialIds={[student.id]}
          onClose={() => setSending(false)}
        />
      )}
    </>
  );
}
