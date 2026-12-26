import { query } from "../../config/config.db.js";

// ─────────────────────────────────────────────
// CREATE TABLES
// ─────────────────────────────────────────────

export const CREATE_NOTIFICATIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    audience VARCHAR(20) NOT NULL
      CHECK (audience IN ('parents', 'students', 'both', 'custom')),

    recipient_count INTEGER NOT NULL DEFAULT 0
      CHECK (recipient_count >= 0),
    status VARCHAR(20) NOT NULL
      CHECK (status IN ('sent', 'failed')),

    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`;

export const createNotificationTables = async () => {
  await query(CREATE_NOTIFICATIONS_TABLE);
  await query(`
    CREATE INDEX IF NOT EXISTS idx_notifications_created_at
    ON notifications(created_at DESC)
  `);
};

// ─────────────────────────────────────────────
// CREATE NOTIFICATION
// ─────────────────────────────────────────────

export const createNotification = async (data) => {
  const { subject, message, audience, recipient_count, status, created_by } =
    data;

  const result = await query(
    `INSERT INTO notifications (
      subject, message, audience, recipient_count, status, created_by
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *`,
    [subject, message, audience, recipient_count, status, created_by ?? null],
  );

  return result.rows[0];
};

// ─────────────────────────────────────────────
// READ NOTIFICATIONS
// ─────────────────────────────────────────────

export const getAllNotifications = async () => {
  const result = await query(
    `SELECT * FROM notifications
    ORDER BY created_at DESC
    LIMIT 50`,
  );

  return result.rows;
};

export const findRecipientEmails = async (audience) => {
  const columns = {
    parents: ["guardian_email"],
    students: ["email"],
    both: ["guardian_email", "email"],
  }[audience];
  const sql = columns
    .map(
      (column) => `
  SELECT LOWER(TRIM(${column})) AS email
  FROM students
  WHERE TRIM(${column}) <> ''
`,
    )
    .join(" UNION ");

  const result = await query(sql);
  return result.rows.map((row) => row.email);
};
