"use client";

import "./ProgramModal.css";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
} from "lucide-react";
import { useProgramStudents } from "@/src/hooks/analytics/useAnalyticsQueries";
import StudentQuickView from "./StudentQuickView/StudentQuickView";
import {
  certificateEligibility,
  listOf,
  todayISO,
  toUiEnrollment,
} from "@/src/data/students";
import { useAllStudents } from "@/src/hooks/students/useStudentQueries";
import {
  useEnrollStudent,
  useIssueCertificate,
} from "@/src/hooks/students/useStudentMutation";
import { usePrograms } from "@/src/hooks/programs/useProgramQueries";
// import EnrollModal from "@/src/components/EnrollmentsPage/EnrollModal/EnrollModal";
import SendCertificateModal from "@/src/components/SendCertificateModal/SendCertificateModal";
import EnrollModal from "@/src/components/Enrollment/EnrollModal/EnrollModal";

const money = (v) => `KSh ${Number(v ?? 0).toLocaleString("en-KE")}`;
const FILTERS = {
  all: ["All", () => true],
  active: ["Active", (s) => s.status === "active"],
  completed: ["Completed", (s) => s.status === "completed"],
  owing: ["Owing fees", (s) => Number(s.balance) > 0],
};
const csvCell = (v) => {
  const t = String(v ?? "");
  return `"${(/^[=+\-@]/.test(t) ? `'${t}` : t).replaceAll('"', '""')}"`;
};

export default function ProgramModal({
  program,
  revenue,
  attendance,
  onClose,
}) {
  const { data, isLoading, error } = useProgramStudents(program.id);
  const students = data?.data ?? [];
  const everyRow = listOf(useAllStudents({ view: "enrollments" }).data).map(
    (r) => toUiEnrollment(r, new Map()),
  );
  const programs = listOf(usePrograms().data).filter(
    (p) => !p.status || p.status === "published",
  );
  const enroll = useEnrollStudent();
  const [enrolling, setEnrolling] = useState(null); // null | "one" | "many"
  const [nextProgram, setNextProgram] = useState("");
  // Full records add the email and certificate number to each row.
  const all = listOf(useAllStudents({ view: "enrollments" }).data)
    .map((r) =>
      toUiEnrollment(r, new Map([[program.id, program.duration_weeks]])),
    )
    .filter((r) => r.programId === program.id);
  const full = (s) =>
    all.find((r) =>
      [r.id, r.enrollmentId, r.studentId].some(
        (id) => id && [s.id, s.enrollment_id, s.student_id].includes(id),
      ),
    );
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("name");
  const [open, setOpen] = useState(null); // the clicked student
  const [picked, setPicked] = useState(() => new Set());
  const [progress, setProgress] = useState(""); // text while issuing
  const [result, setResult] = useState("");
  const [sendList, setSendList] = useState(null);
  const issue = useIssueCertificate();
  const queryClient = useQueryClient();
  const fetching = useIsFetching() > 0;
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(8);
  const [target, setTarget] = useState(null); // the dashboard content area

  // Swap the analytics page for this one; sidebar and header stay put.
  useEffect(() => {
    const page = document.querySelector(".analytics");
    const scroller = page.parentElement;
    const top = [window.scrollY, scroller.scrollTop];
    page.style.display = "none";
    scroller.scrollTop = 0;
    window.scrollTo(0, 0);
    setTarget(scroller);
    return () => {
      page.style.display = "";
      scroller.scrollTop = top[1];
      window.scrollTo(0, top[0]);
    };
  }, []);

  useEffect(() => {
    const onKey = (e) =>
      e.key === "Escape" &&
      !open &&
      !sendList &&
      !progress &&
      !enrolling &&
      onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, sendList, progress, enrolling, onClose]);

  const rows = students
    .filter(FILTERS[filter][1])
    .filter((s) => s.full_name.toLowerCase().includes(term.toLowerCase()))
    .sort((a, b) =>
      sort === "name"
        ? a.full_name.localeCompare(b.full_name)
        : Number(b.balance) - Number(a.balance),
    );
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * size, current * size);

  // Actions cover ticked students that match the search and filter, on any page.
  const selected = rows.filter((s) => picked.has(s.id));
  const records = selected.map(full).filter(Boolean);
  const issued = records.filter((r) => r.certificate);
  const toIssue = records.filter(
    (r) => !r.certificate && certificateEligibility(r).type,
  );
  const allPicked = rows.length > 0 && selected.length === rows.length;

  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // One at a time, so the server is not flooded.
  const issueSelected = async () => {
    if (progress) return;
    setResult("");
    let done = 0;
    let failed = 0;
    for (const [i, r] of toIssue.entries()) {
      setProgress(`Issuing ${i + 1} of ${toIssue.length}…`);
      try {
        await issue.mutateAsync({
          enrollmentId: r.enrollmentId,
          data: { certificateType: certificateEligibility(r).type },
        });
        done += 1;
      } catch {
        failed += 1;
      }
    }
    setProgress("");
    setResult(`${done} issued${failed ? `, ${failed} failed` : ""}.`);
  };
  // Not allowed if they are already active or on hold in that program.
  const isOpenIn = (studentId, programId) =>
    everyRow.some(
      (e) =>
        e.studentId === studentId &&
        String(e.programId) === String(programId) &&
        (e.status === "active" || e.status === "on_hold"),
    );
  const saveEnrollment = ({ studentId, programId, fee, enrolledOn, payment }) =>
    enroll.mutateAsync({
      studentId,
      data: {
        programId,
        agreedFee: fee,
        enrolledOn,
        ...(payment && { initialPayment: payment }),
      },
    });

  const enrollOne = async (data) => {
    try {
      await saveEnrollment(data);
      setResult("Student enrolled.");
      setPicked(new Set());
    } catch (err) {
      setResult(err.response?.data?.message ?? err.message);
    }
    setEnrolling(null);
  };

  const enrollMany = async () => {
    const chosenProgram = programs.find((p) => String(p.id) === nextProgram);
    if (!chosenProgram || progress) return;
    const list = records.filter(
      (r) => !isOpenIn(r.studentId, chosenProgram.id),
    );
    let done = 0;
    let reason = "";
    for (const [i, r] of list.entries()) {
      setProgress(`Enrolling ${i + 1} of ${list.length}…`);
      try {
        await saveEnrollment({
          studentId: r.studentId,
          programId: chosenProgram.id,
          fee: Number(chosenProgram.price ?? 0),
          enrolledOn: todayISO(),
        });
        done += 1;
      } catch (err) {
        reason = err.response?.data?.message ?? err.message;
      }
    }
    const skipped = records.length - list.length;
    setProgress("");
    setResult(
      `${done} enrolled${skipped ? `, ${skipped} already in it` : ""}${reason ? `. Some failed: ${reason}` : "."}`,
    );
    setEnrolling(null);
    setPicked(new Set());
  };

  const rate = program.students
    ? Math.round((program.completed / program.students) * 100)
    : 0;
  const attended = attendance?.attendance_percentage;

  const download = () => {
    const lines = [
      ["Name", "Status", "Guardian phone", "Balance"],
      ...rows.map((s) => [s.full_name, s.status, s.guardian_phone, s.balance]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        ["\uFEFF" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n")],
        { type: "text/csv" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${program.title}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!target) return null;

  return createPortal(
    <div className="pp">
      <header className="pp__hero">
        <div className="pp__nav">
          <button type="button" onClick={onClose}>
            <ArrowLeft size={16} /> Analytics
          </button>
          <button
            type="button"
            disabled={fetching}
            onClick={() => queryClient.refetchQueries({ type: "active" })}
          >
            <RefreshCw size={16} className={fetching ? "pp__spin" : ""} />
            {fetching ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        <div className="pp__title">
          <div className="pp__ring" style={{ "--rate": `${rate}%` }}>
            <span>{rate}%</span>
          </div>
          <div>
            <small>Program overview</small>
            <h2>{program.title}</h2>
            <p>
              {program.completed} of {program.students} students completed
            </p>
          </div>
        </div>
      </header>

      <div className="pp__body">
        <dl className="pp__stats">
          {[
            ["Students", program.students],
            ["Completed", `${program.completed} (${rate}%)`],
            ["Revenue", money(revenue?.revenue)],
            [
              "Fees owed",
              money(students.reduce((sum, s) => sum + Number(s.balance), 0)),
            ],
            ["Attendance", attended == null ? "No records" : `${attended}%`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="pp__tools">
          <label>
            <Search size={16} />
            <input
              type="search"
              value={term}
              onChange={(e) => {
                setTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search student"
              aria-label="Search student"
            />
          </label>
          {Object.entries(FILTERS).map(([key, [label, match]]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key);
                setPage(1);
              }}
            >
              {label} ({students.filter(match).length})
            </button>
          ))}
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort"
          >
            <option value="name">Sort by name</option>
            <option value="balance">Highest balance</option>
          </select>
          <button type="button" onClick={download} disabled={!rows.length}>
            <Download size={16} /> CSV
          </button>
        </div>

        {isLoading && <p>Loading students…</p>}
        {error && (
          <p role="alert">Could not load the students: {error.message}</p>
        )}
        {!isLoading && !error && !rows.length && <p>No students match.</p>}

        {rows.length > 0 && (
          <div className="pp__bulk">
            <label>
              <input
                type="checkbox"
                checked={allPicked}
                onChange={() =>
                  setPicked(
                    allPicked ? new Set() : new Set(rows.map((s) => s.id)),
                  )
                }
              />
              Select all ({selected.length} selected)
            </label>
            <span role="status">{progress || result}</span>
            <button
              type="button"
              disabled={!records.length || !!progress}
              onClick={() => {
                setResult("");
                setEnrolling(records.length === 1 ? "one" : "many");
              }}
            >
              Enroll ({records.length})
            </button>
            <button
              type="button"
              onClick={issueSelected}
              disabled={!toIssue.length || !!progress}
            >
              Issue certificates ({toIssue.length})
            </button>
            <button
              type="button"
              onClick={() => setSendList(issued)}
              disabled={!issued.length || !!progress}
            >
              Send certificates ({issued.length})
            </button>
          </div>
        )}

        {enrolling === "many" && records.length > 0 && (
          <div className="pp__enroll">
            <select
              value={nextProgram}
              onChange={(e) => setNextProgram(e.target.value)}
              aria-label="Program to enroll in"
            >
              <option value="">Choose a program…</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({money(p.price)})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="pp__go"
              disabled={!nextProgram || !!progress}
              onClick={enrollMany}
            >
              {progress || `Enroll ${records.length} students`}
            </button>
            <button
              type="button"
              disabled={!!progress}
              onClick={() => setEnrolling(null)}
            >
              Cancel
            </button>
            <small>
              Each student is charged the program price, with no payment
              recorded.
            </small>
          </div>
        )}

        {rows.length > 0 && (
          <div className="pp__head" aria-hidden="true">
            <span>Student</span>
            <span>Guardian phone</span>
            <span>Email</span>
            <span>Certificate</span>
            <span>Balance</span>
            <span>Status</span>
          </div>
        )}

        <ul className="pp__list">
          {shown.map((s) => (
            <li key={s.id}>
              <input
                type="checkbox"
                checked={picked.has(s.id)}
                onChange={() => toggle(s.id)}
                aria-label={`Select ${s.full_name}`}
              />
              <button type="button" onClick={() => setOpen(s)}>
                <b>{s.full_name}</b>
                <span>{s.guardian_phone || "No phone"}</span>
                <span>{full(s)?.guardian_email || full(s)?.email || "–"}</span>
                <span>{full(s)?.certificate?.number || "Not issued"}</span>
                <span className={Number(s.balance) > 0 ? "pp__owes" : ""}>
                  {money(s.balance)}
                </span>
                <em data-status={s.status}>{s.status.replace("_", " ")}</em>
                <ChevronRight size={18} />
              </button>
            </li>
          ))}
        </ul>

        {rows.length > 0 && (
          <nav className="pp__pages" aria-label="Pagination">
            <span>
              Showing {(current - 1) * size + 1}–
              {(current - 1) * size + shown.length} of {rows.length}
            </span>
            <select
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Rows per page"
            >
              {[8, 16, 32].map((n) => (
                <option key={n} value={n}>
                  {n} per page
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              Previous
            </button>
            <b>
              {current} / {pages}
            </b>
            <button
              type="button"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </div>

      {sendList && (
        <SendCertificateModal
          students={sendList}
          initialIds={sendList.map((r) => r.id)}
          onClose={() => setSendList(null)}
        />
      )}
      {enrolling === "one" && records[0] && (
        <EnrollModal
          student={{
            studentId: records[0].studentId,
            fullName: records[0].fullName,
            studentNo: records[0].studentNo,
          }}
          programs={programs}
          enrollments={everyRow}
          onSave={enrollOne}
          onClose={() => setEnrolling(null)}
        />
      )}
      {open && (
        <StudentQuickView
          row={open}
          program={program}
          onClose={() => setOpen(null)}
        />
      )}
    </div>,
    target,
  );
}
