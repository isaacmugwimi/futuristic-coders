"use client";

import "./CertificatesPage.css";
// import CertificateTools from "./CertificateTools";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Award,
  BadgeCheck,
  CircleCheck,
  CircleX,
  Copy,
  Eye,
  GraduationCap,
  Handshake,
  Hourglass,
  Download,
  ScanSearch,
  Search,
  X,
} from "lucide-react";

import {
  CERTIFICATE_TYPES,
  PUBLIC_SITE_URL,
  STATUS_META,
  certificateEligibility,
  formatDate,
  honorsFor,
  listOf,
  toUiEnrollment,
} from "@/src/data/students";

import {
  CertificateArtwork,
  CertificateModal,
  Dialog,
} from "../CertificateView/CertificateView";
import SendCertificateModal from "../SendCertificateModal/SendCertificateModal";

import {
  useAllStudents,
  useVerifyCertificate,
} from "@/src/hooks/students/useStudentQueries";
import { usePrograms } from "@/src/hooks/programs/useProgramQueries";
import { useIssueCertificate } from "@/src/hooks/students/useStudentMutation";
import QueryState, { isBlocked } from "../QueryState/QueryState";
import CertificateTools from "./CertificateTools/CertificateTools";

/**
 * CertificatesPage.jsx
 * Two certificates:
 *   - Completion: for students who finished the program
 *   - Participation: for students who didn't finish but have paid in full and are no longer learning
 * Lists who is eligible, issues certificates, opens/prints them and verifies a number.
 * /dashboard/certificates?student=<id> jumps straight to that student.
 * Everything comes from the backend through the React Query hooks.
 */

const typeOf = (student) => student.certificate?.type ?? "completion";

const errorMessage = (err, fallback) =>
  err?.response?.data?.message ?? err?.message ?? fallback;

export default function CertificatesPage() {
  const studentsQuery = useAllStudents({ view: "enrollments" });
  const studentsResponse = studentsQuery.data;
  const { data: programsResponse } = usePrograms();
  const issueMutation = useIssueCertificate();

  const paramId = useSearchParams().get("student");

  const [tabChoice, setTabChoice] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [program, setProgram] = useState("all"); // a program ID
  const [viewId, setViewId] = useState(null);
  const [issueIds, setIssueIds] = useState(null);
  const [issuing, setIssuing] = useState(false);
  const [issuedCount, setIssuedCount] = useState(0);
  const [emailIds, setEmailIds] = useState(null); // null = popup closed
  const [dismissed, setDismissed] = useState(false); // closed a popup that was opened from the URL
  const [verifyInput, setVerifyInput] = useState("");
  const [verifyNumber, setVerifyNumber] = useState(""); // the number last submitted
  const [toast, setToast] = useState(null);
  const [picked, setPicked] = useState(() => new Set());
  const [showTools, setShowTools] = useState(false);

  // Checks the submitted number against the backend (public endpoint).
  const verifyQuery = useVerifyCertificate(verifyNumber);

  const showToast = useCallback(
    (message, tone = "success") => setToast({ id: Date.now(), message, tone }),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  /* ---------------- data ---------------- */
  const programs = useMemo(() => listOf(programsResponse), [programsResponse]);

  const students = useMemo(() => {
    const weeksByProgram = new Map(
      programs.map((p) => [p.id, p.duration_weeks]),
    );
    return listOf(studentsResponse)
      .map((row) => toUiEnrollment(row, weeksByProgram))
      .filter((s) => s.enrollmentId); // a student with no enrollment has no certificate
  }, [studentsResponse, programs]);

  /* ---------------- who gets which certificate ---------------- */
  const eligibility = useMemo(
    () => new Map(students.map((s) => [s.id, certificateEligibility(s)])),
    [students],
  );

  const lists = useMemo(() => {
    const belongs = (s, type) =>
      s.certificate ? typeOf(s) === type : eligibility.get(s.id).type === type;
    return {
      completion: students.filter((s) => belongs(s, "completion")),
      participation: students.filter((s) => belongs(s, "participation")),
    };
  }, [students, eligibility]);

  const urlStudent =
    students.find((s) => s.id === paramId) ??
    students.find((s) => s.studentId === paramId) ??
    null;
  const urlType = urlStudent
    ? urlStudent.certificate
      ? typeOf(urlStudent)
      : eligibility.get(urlStudent.id).type
    : null;
  const tab = tabChoice ?? urlType ?? "completion";
  const meta = CERTIFICATE_TYPES[tab];

  const allIssued = students.filter((s) => s.certificate).length;
  const allWaiting =
    lists.completion.filter((s) => !s.certificate).length +
    lists.participation.filter((s) => !s.certificate).length;
  const pending = lists[tab].filter((s) => !s.certificate);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lists[tab]
      .filter((s) => {
        if (status === "issued" && !s.certificate) return false;
        if (status === "pending" && s.certificate) return false;
        if (program !== "all" && s.programId !== program) return false;
        if (!q) return true;
        return [
          s.fullName,
          s.program,
          s.studentNo,
          s.certificate?.number ?? "",
        ].some((v) => (v ?? "").toLowerCase().includes(q));
      })
      .sort((a, b) =>
        String(b.completedOn ?? b.updated_at ?? "").localeCompare(
          String(a.completedOn ?? a.updated_at ?? ""),
        ),
      );
  }, [lists, tab, query, status, program]);

  const hasFilters = query !== "" || status !== "all" || program !== "all";

  // A student passed in the URL (from the Students page)
  const paramStudent = !dismissed ? urlStudent : null;
  const paramElig = paramStudent ? eligibility.get(paramStudent.id) : null;
  const notEligible =
    paramStudent && !paramStudent.certificate && !paramElig.type
      ? { student: paramStudent, reason: paramElig.reason }
      : null;
  const activeViewId =
    viewId ?? (paramStudent?.certificate ? paramStudent.id : null);
  const activeIssueIds =
    issueIds ??
    (paramStudent && !paramStudent.certificate && paramElig.type
      ? [paramStudent.id]
      : null);

  const viewStudent = activeViewId
    ? students.find((s) => s.id === activeViewId && s.certificate)
    : null;
  const issueTargets = activeIssueIds
    ? students.filter(
        (s) =>
          activeIssueIds.includes(s.id) &&
          !s.certificate &&
          s.enrollmentId &&
          eligibility.get(s.id).type,
      )
    : [];
  const issueType = issueTargets[0]
    ? eligibility.get(issueTargets[0].id).type
    : tab;

  /* ---------------- verify result ---------------- */
  const verified = verifyQuery.data?.data ?? null; // the certificate record
  const verifiedStudent =
    verified && verifyQuery.data?.valid
      ? students.find((s) => s.certificate?.number === verified.certificate_no)
      : null;
  const verifyNotFound = verifyQuery.error?.response?.status === 404;

  /* ---------------- actions ---------------- */
  function closeAll() {
    setViewId(null);
    setIssueIds(null);
    setDismissed(true);
  }

  // Each student gets the type the backend works out for them. One failing
  // (e.g. a rule the backend enforces) does not stop the others.
  async function confirmIssue() {
    const targets = issueTargets;
    setIssuing(true);

    setIssuedCount(0);

    // One at a time, so the server is not flooded.
    const results = [];
    for (const s of targets) {
      try {
        await issueMutation.mutateAsync({
          enrollmentId: s.enrollmentId,
          data: { certificateType: eligibility.get(s.id).type },
        });
        results.push({ status: "fulfilled" });
      } catch (reason) {
        results.push({ status: "rejected", reason });
      }
      setIssuedCount(results.length);
    }

    setIssuing(false);

    const issuedIds = targets
      .filter((_, i) => results[i].status === "fulfilled")
      .map((s) => s.id);
    const failures = results.filter((r) => r.status === "rejected");

    setIssueIds(null);
    setDismissed(true);

    if (targets.length === 1 && issuedIds.length === 1) {
      setViewId(issuedIds[0]); // open the new certificate straight away
    }

    if (failures.length) {
      const reason = errorMessage(
        failures[0].reason,
        "Could not issue the certificate",
      );
      showToast(
        issuedIds.length
          ? `${issuedIds.length} issued, ${failures.length} failed. ${reason}`
          : reason,
        "danger",
      );
      return;
    }

    showToast(
      issuedIds.length === 1
        ? "Certificate issued"
        : `${issuedIds.length} certificates issued`,
    );
  }

  async function copy(text, message) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(message);
    } catch {
      showToast("Couldn't copy to the clipboard", "danger");
    }
  }

  function verify(event) {
    event.preventDefault();
    const text = verifyInput.trim().toUpperCase();
    if (!text) return;
    setVerifyNumber(text);
  }

  function changeTab(next) {
    setTabChoice(next);
    clearFilters();
  }

  function clearFilters() {
    setQuery("");
    setStatus("all");
    setProgram("all");
    setPicked(new Set());
  }

  const TabIcon = tab === "completion" ? GraduationCap : Handshake;

  if (isBlocked(studentsQuery)) {
    return (
      <QueryState
        query={studentsQuery}
        resource="certificates"
        variant="table"
        stats={4}
      />
    );
  }
  /* ---------------- render ---------------- */
  return (
    <div className="cp">
      <header className="cp-banner">
        <span className="cp-banner__icon">
          <Award size={30} aria-hidden="true" />
        </span>
        <div>
          <h2>Certificates</h2>
          <p>Issue, share and verify your students&apos; achievements.</p>
          <details className="cp-banner__rules">
            <summary>Who gets a certificate?</summary>
            <p>
              <strong>Completion:</strong> students who finished their program.
            </p>
            <p>
              <strong>Participation:</strong> students who didn&apos;t finish
              but have paid in full and are no longer learning (on hold,
              dropped, or their program period has ended).
            </p>
            <p>
              Mark enrollments as completed on the{" "}
              <Link href="/dashboard/enrollments">Enrollments page</Link>.
            </p>
          </details>
        </div>
      </header>

      <section className="cp-stats" aria-label="Certificates summary">
        <article className="cp-stat">
          <span className="cp-stat__icon cp-stat__icon--violet">
            <GraduationCap size={22} aria-hidden="true" />
          </span>
          <div>
            <p>{lists.completion.length}</p>
            <span>Completion (eligible)</span>
          </div>
        </article>
        <article className="cp-stat">
          <span className="cp-stat__icon cp-stat__icon--blue">
            <Handshake size={22} aria-hidden="true" />
          </span>
          <div>
            <p>{lists.participation.length}</p>
            <span>Participation (eligible)</span>
          </div>
        </article>
        <article className="cp-stat">
          <span className="cp-stat__icon cp-stat__icon--green">
            <BadgeCheck size={22} aria-hidden="true" />
          </span>
          <div>
            <p>{allIssued}</p>
            <span>Certificates issued</span>
          </div>
        </article>
        <article className="cp-stat">
          <span className="cp-stat__icon cp-stat__icon--amber">
            <Hourglass size={22} aria-hidden="true" />
          </span>
          <div>
            <p>{allWaiting}</p>
            <span>Waiting to be issued</span>
          </div>
        </article>
      </section>

      <section className="cp-card cp-verify">
        <div className="cp-verify__head">
          <span>
            <ScanSearch size={22} aria-hidden="true" />
          </span>
          <div>
            <h2>Verify a certificate</h2>
            <p>
              Enter a certificate number (FC-CERT-… or FC-PART-…) to confirm it
              is genuine.
            </p>
          </div>
        </div>
        <form className="cp-verify__form" onSubmit={verify}>
          <input
            value={verifyInput}
            onChange={(e) => {
              setVerifyInput(e.target.value);
              setVerifyNumber("");
            }}
            placeholder="e.g. FC-CERT-2026-0001 or FC-PART-2026-0001"
            aria-label="Certificate number"
            autoComplete="off"
          />
          <button type="submit" className="cp-btn cp-btn--primary">
            Verify
          </button>
        </form>

        {verifyNumber && verifyQuery.isFetching && (
          <div className="cp-result" role="status">
            <ScanSearch size={22} aria-hidden="true" />
            <div>
              <strong>Checking…</strong>
            </div>
          </div>
        )}

        {verifyNumber && !verifyQuery.isFetching && verified && (
          <>
            {verifyQuery.data?.valid ? (
              <div className="cp-result cp-result--valid" role="status">
                <CircleCheck size={22} aria-hidden="true" />
                <div>
                  <strong>
                    Valid{" "}
                    {CERTIFICATE_TYPES[verified.certificate_type]?.label ??
                      "certificate"}
                  </strong>
                  <span>
                    {verified.full_name}{" "}
                    {verified.certificate_type === "participation" ? (
                      <>
                        took part in <b>{verified.program_title}</b>.
                      </>
                    ) : (
                      <>
                        completed <b>{verified.program_title}</b>
                        {verified.completed_on
                          ? ` on ${formatDate(verified.completed_on)}`
                          : ""}
                        .
                      </>
                    )}{" "}
                    Issued {formatDate(verified.issued_at)}.
                  </span>
                </div>
                {verifiedStudent && (
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={() => setViewId(verifiedStudent.id)}
                  >
                    View
                  </button>
                )}
              </div>
            ) : (
              <div className="cp-result cp-result--invalid" role="status">
                <CircleX size={22} aria-hidden="true" />
                <div>
                  <strong>Certificate withdrawn</strong>
                  <span>
                    “{verified.certificate_no}” was issued to{" "}
                    {verified.full_name} but has since been withdrawn
                    {verified.revoked_at
                      ? ` (${formatDate(verified.revoked_at)})`
                      : ""}
                    , so it is no longer valid.
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        {verifyNumber && !verifyQuery.isFetching && verifyQuery.isError && (
          <div className="cp-result cp-result--invalid" role="status">
            <CircleX size={22} aria-hidden="true" />
            <div>
              <strong>
                {verifyNotFound
                  ? "No certificate found"
                  : "Couldn't check right now"}
              </strong>
              <span>
                {verifyNotFound
                  ? `“${verifyNumber}” doesn't match any certificate. Check the number and try again.`
                  : errorMessage(
                      verifyQuery.error,
                      "Something went wrong. Please try again.",
                    )}
              </span>
            </div>
          </div>
        )}
      </section>

      <section className="cp-card">
        <div className="cp-tabs" role="tablist" aria-label="Certificate types">
          {Object.entries(CERTIFICATE_TYPES).map(([type, info]) => (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={tab === type}
              className={`cp-tab cp-tab--${type}${tab === type ? " is-active" : ""}`}
              onClick={() => changeTab(type)}
            >
              {type === "completion" ? (
                <GraduationCap size={17} aria-hidden="true" />
              ) : (
                <Handshake size={17} aria-hidden="true" />
              )}
              {info.short}
              <span>{lists[type].length}</span>
            </button>
          ))}
        </div>

        <div className="cp-toolbar">
          <label className="cp-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, program, certificate number…"
              aria-label="Search certificates"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </label>
          <select
            className="cp-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by certificate status"
          >
            <option value="all">All</option>
            <option value="issued">Issued</option>
            <option value="pending">Not issued yet</option>
          </select>
          <select
            className="cp-select"
            value={program}
            onChange={(e) => setProgram(e.target.value)}
            aria-label="Filter by program"
          >
            <option value="all">All programs</option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              className="cp-btn cp-btn--ghost"
              onClick={clearFilters}
            >
              <X size={15} aria-hidden="true" />
              Clear
            </button>
          )}
          {list.some((s) => s.certificate) && (
            <button
              type="button"
              className="cp-btn"
              onClick={() => setEmailIds([])}
            >
              Email certificates
            </button>
          )}
          {pending.length > 0 && (
            <button
              type="button"
              className="cp-btn cp-btn--primary cp-toolbar__issue"
              onClick={() => setIssueIds(pending.map((s) => s.id))}
            >
              <Award size={17} aria-hidden="true" />
              Issue all pending ({pending.length})
            </button>
          )}
        </div>

        {lists[tab].length === 0 ? (
          <div className="cp-empty">
            <span>
              <TabIcon size={28} aria-hidden="true" />
            </span>
            <h3>No {meta.short.toLowerCase()} certificates yet</h3>
            <p>
              {tab === "completion"
                ? "Certificates of Completion appear here once students finish their program."
                : "Certificates of Participation appear here for students who paid in full but didn't finish."}
            </p>
            <Link
              href="/dashboard/enrollments"
              className="cp-btn cp-btn--primary"
            >
              Go to Enrollments
            </Link>
          </div>
        ) : list.length === 0 ? (
          <div className="cp-empty">
            <span>
              <Search size={28} aria-hidden="true" />
            </span>
            <h3>Nothing matches</h3>
            <p>Try a different search or clear your filters.</p>
            <button type="button" className="cp-btn" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="cp-grid">
            {list.map((s) => {
              const honors =
                tab === "completion" ? honorsFor(s.finalScore) : null;
              const statusLabel = (STATUS_META[s.status] ?? STATUS_META.active)
                .label;
              return (
                <li
                  key={s.id}
                  className={`cp-item${s.certificate ? "" : " is-pending"}`}
                >
                  {s.certificate ? (
                    <button
                      type="button"
                      className="cp-thumb"
                      onClick={() => setViewId(s.id)}
                      aria-label={`View certificate for ${s.fullName}`}
                    >
                      <CertificateArtwork student={s} />
                    </button>
                  ) : (
                    <div className="cp-thumb cp-thumb--empty">
                      <Hourglass size={28} aria-hidden="true" />
                      <span>Not issued yet</span>
                    </div>
                  )}

                  {!s.certificate && (
                    <label className="cp-pick">
                      <input
                        type="checkbox"
                        checked={picked.has(s.id)}
                        onChange={() =>
                          setPicked((prev) => {
                            const next = new Set(prev);
                            if (next.has(s.id)) next.delete(s.id);
                            else next.add(s.id);
                            return next;
                          })
                        }
                      />
                      Select
                    </label>
                  )}

                  <div className="cp-item__info">
                    <h3>{s.fullName}</h3>
                    <p>{s.program}</p>
                    <p className="cp-item__meta">
                      {tab === "completion"
                        ? `Completed ${formatDate(s.completedOn)}${honors ? ` · ${honors}` : ""}`
                        : `${statusLabel} · ${s.progress}% progress · ${s.attendance ?? 0}% attendance`}
                    </p>
                    {tab === "participation" && (
                      <p className="cp-item__meta">
                        {eligibility.get(s.id).reason}
                      </p>
                    )}
                    <p
                      className={`cp-item__number${s.certificate ? " is-issued" : ""}`}
                    >
                      {s.certificate
                        ? s.certificate.number
                        : "No certificate number yet"}
                    </p>
                  </div>

                  <div className="cp-item__actions">
                    {s.certificate ? (
                      <>
                        <button
                          type="button"
                          className="cp-btn cp-btn--primary"
                          onClick={() => setViewId(s.id)}
                        >
                          <Eye size={16} aria-hidden="true" />
                          View / Print
                        </button>
                        <button
                          type="button"
                          className="cp-btn"
                          onClick={() => setEmailIds([s.id])}
                        >
                          Email
                        </button>
                        <button
                          type="button"
                          className="cp-icon"
                          onClick={() =>
                            copy(
                              s.certificate.number,
                              "Certificate number copied",
                            )
                          }
                          aria-label={`Copy certificate number for ${s.fullName}`}
                          title="Copy certificate number"
                        >
                          <Copy size={16} aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="cp-btn cp-btn--primary"
                        onClick={() => setIssueIds([s.id])}
                      >
                        <Award size={16} aria-hidden="true" />
                        Issue certificate
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* The bar appears only when students are picked or Export is open */}
        {(showTools || picked.size > 0) && (
          <CertificateTools
            list={list}
            picked={picked}
            setPicked={setPicked}
            onIssue={setIssueIds}
          />
        )}
      </section>

      {picked.size === 0 && (
        <button
          type="button"
          className={`cp-fab${showTools ? " is-open" : ""}`}
          aria-expanded={showTools}
          onClick={() => setShowTools((open) => !open)}
        >
          {showTools ? (
            <X size={18} aria-hidden="true" />
          ) : (
            <Download size={18} aria-hidden="true" />
          )}
          {showTools ? "Close" : "Export"}
        </button>
      )}

      {/* ---------- popups ---------- */}
      {emailIds && (
        <SendCertificateModal
          students={list.filter((s) => s.certificate)}
          initialIds={emailIds}
          onClose={() => setEmailIds(null)}
        />
      )}
      {viewStudent && (
        <CertificateModal
          student={viewStudent}
          onClose={closeAll}
          onCopyLink={() =>
            copy(
              `${PUBLIC_SITE_URL}/verify?code=${encodeURIComponent(viewStudent.certificate.number)}`,
              "Verification link copied",
            )
          }
        />
      )}

      {issueTargets.length > 0 && (
        <Dialog
          title={
            issueTargets.length === 1
              ? `Issue ${CERTIFICATE_TYPES[issueType].short.toLowerCase()} certificate?`
              : `Issue ${issueTargets.length} certificates?`
          }
          onClose={closeAll}
          footer={
            <>
              <button
                type="button"
                className="cp-btn"
                onClick={closeAll}
                disabled={issuing}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cp-btn cp-btn--primary"
                onClick={confirmIssue}
                disabled={issuing}
              >
                <Award size={16} aria-hidden="true" />
                {issuing
                  ? `Issuing ${Math.min(issuedCount + 1, issueTargets.length)} of ${issueTargets.length}…`
                  : `Issue ${issueTargets.length === 1 ? "certificate" : "certificates"}`}
              </button>
            </>
          }
        >
          <p className="cp-dialog-text">
            {issueTargets.length === 1 ? (
              <>
                A <strong>{CERTIFICATE_TYPES[issueType].label}</strong> will be
                issued to <strong>{issueTargets[0].fullName}</strong> for{" "}
                <strong>{issueTargets[0].program}</strong>.
              </>
            ) : (
              <>
                A certificate of the right type will be issued to each of these
                students:
              </>
            )}{" "}
            Certificate numbers are assigned automatically.
          </p>
          {issueTargets.length > 1 && (
            <ul className="cp-dialog-list">
              {issueTargets.slice(0, 6).map((s) => (
                <li key={s.id}>
                  {s.fullName} <span>{s.program}</span>
                </li>
              ))}
              {issueTargets.length > 6 && (
                <li>and {issueTargets.length - 6} more</li>
              )}
            </ul>
          )}
        </Dialog>
      )}

      {notEligible && (
        <Dialog
          title="Not eligible for a certificate yet"
          onClose={closeAll}
          footer={
            <>
              <button type="button" className="cp-btn" onClick={closeAll}>
                Close
              </button>
              <Link
                href="/dashboard/students"
                className="cp-btn cp-btn--primary"
              >
                Go to Students
              </Link>
            </>
          }
        >
          <p className="cp-dialog-text">
            <strong>{notEligible.student.fullName}</strong> can&apos;t receive a
            certificate yet. <strong>{notEligible.reason}.</strong>
          </p>
          <p className="cp-dialog-text cp-dialog-text--muted">
            A Certificate of Completion needs the program to be completed. A
            Certificate of Participation needs fees paid in full and the student
            to no longer be learning.
          </p>
        </Dialog>
      )}

      {toast && (
        <div
          className={`cp-toast cp-toast--${toast.tone}`}
          role="status"
          aria-live="polite"
        >
          {toast.tone === "danger" ? (
            <CircleX size={20} aria-hidden="true" />
          ) : (
            <CircleCheck size={20} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
