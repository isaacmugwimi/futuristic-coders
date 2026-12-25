import { query } from "../../config/config.db.js";

// Must run after createStudentTables().
export const createCertificateEmailTables = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS certificate_emails (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      certificate_id UUID NOT NULL REFERENCES student_certificates(id)
        ON DELETE CASCADE,
      recipient_type VARCHAR(10) NOT NULL
        CHECK (recipient_type IN ('parent', 'student')),
      recipient_email VARCHAR(255) NOT NULL,
      status VARCHAR(10) NOT NULL CHECK (status IN ('sent', 'failed')),
      error TEXT,
      provider_id VARCHAR(100),
      sent_by UUID REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_certificate_emails_certificate_id
      ON certificate_emails(certificate_id, created_at DESC);
  `);
};

export const getCertificateForEmail = async (certificateNo) => {
  const result = await query(
    `SELECT sc.id, sc.certificate_no, sc.certificate_type, sc.status,
            s.full_name, s.email, s.guardian_name, s.guardian_email,
            p.title AS program_title
     FROM student_certificates sc
     JOIN student_enrollments e ON e.id = sc.enrollment_id
     JOIN students s ON s.id = e.student_id
     JOIN programs p ON p.id = e.program_id
     WHERE sc.certificate_no = $1`,
    [certificateNo],
  );
  return result.rows[0] ?? null;
};

export const logCertificateEmail = async (log) => {
  await query(
    `INSERT INTO certificate_emails (
       certificate_id, recipient_type, recipient_email,
       status, error, provider_id, sent_by
     ) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [
      log.certificateId,
      log.type,
      log.email,
      log.status,
      log.error,
      log.providerId,
      log.sentBy,
    ],
  );
};

// Latest attempt per certificate and recipient type.
export const getCertificateEmailStatuses = async () => {
  const result = await query(
    `SELECT DISTINCT ON (ce.certificate_id, ce.recipient_type)
            sc.certificate_no, ce.recipient_type, ce.recipient_email,
            ce.status, ce.error, ce.created_at
     FROM certificate_emails ce
     JOIN student_certificates sc ON sc.id = ce.certificate_id
     ORDER BY ce.certificate_id, ce.recipient_type, ce.created_at DESC`,
  );
  return result.rows;
};