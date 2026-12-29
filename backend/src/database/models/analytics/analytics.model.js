import { query } from "../../config/config.db.js";

// Optional date range: $1 = from, $2 = to (null means no limit)
const inRange = (column) => `
  ($1::date IS NULL OR ${column} >= $1::date)
  AND ($2::date IS NULL OR ${column} <= $2::date)`;

const range = ({ from, to } = {}) => [from || null, to || null];

const PAID_ON = "(sp.paid_at AT TIME ZONE 'Africa/Nairobi')::date";

export const getOverview = async (filters) => {
  const result = await query(
    `SELECT
      CASE WHEN $1::date IS NULL AND $2::date IS NULL
        THEN (SELECT COUNT(*) FROM students)::int
        ELSE COUNT(DISTINCT e.student_id)::int
      END AS total_students,
      COUNT(DISTINCT e.student_id)
        FILTER (WHERE e.status = 'active')::int AS active_students,
      COUNT(*) FILTER (WHERE e.status = 'completed')::int AS completed_enrollments,
      COUNT(*) FILTER (WHERE e.status = 'dropped')::int AS dropped_enrollments
    FROM student_enrollments e
    WHERE ${inRange("e.enrolled_on")}`,
    range(filters),
  );
  return result.rows[0];
};

export const getProgramTotals = async (filters) => {
  const result = await query(
    `SELECT p.id, p.title,
      COUNT(DISTINCT e.student_id)::int AS students,
      COUNT(DISTINCT e.student_id)
        FILTER (WHERE e.status = 'completed')::int AS completed
    FROM programs p
    LEFT JOIN student_enrollments e
      ON e.program_id = p.id AND ${inRange("e.enrolled_on")}
    GROUP BY p.id, p.title
    ORDER BY students DESC, p.title`,
    range(filters),
  );
  return result.rows;
};

export const getProgression = async (fromId, toId, filters) => {
  const result = await query(
    `SELECT s.id, s.full_name, s.guardian_name, s.guardian_email, s.guardian_phone,
      bool_or(e.status = 'completed') AS completed,
      EXISTS (
        SELECT 1 FROM student_enrollments n
        WHERE n.student_id = s.id AND n.program_id = $4
      ) AS continued
    FROM students s
    JOIN student_enrollments e ON e.student_id = s.id
    WHERE e.program_id = $3 AND ${inRange("e.enrolled_on")}
    GROUP BY s.id
    ORDER BY s.full_name`,
    [...range(filters), fromId, toId],
  );
  return result.rows;
};

// Money actually received, by payment date
export const getRevenueByProgram = async (filters) => {
  const result = await query(
    `SELECT p.id, p.title, SUM(sp.amount) AS revenue
    FROM student_payments sp
    JOIN student_enrollments e ON e.id = sp.enrollment_id
    JOIN programs p ON p.id = e.program_id
    WHERE sp.status = 'successful' AND ${inRange(PAID_ON)}
    GROUP BY p.id, p.title
    ORDER BY revenue DESC`,
    range(filters),
  );
  return result.rows;
};

// Present and late count as attended; excused is left out
export const getAttendanceByProgram = async (filters) => {
  const result = await query(
    `SELECT p.id, p.title,
      ROUND(
        100.0 * COUNT(*) FILTER (WHERE a.status IN ('present', 'late'))
        / NULLIF(COUNT(*) FILTER (WHERE a.status <> 'excused'), 0), 1
      ) AS attendance_percentage
    FROM student_attendance a
    JOIN student_enrollments e ON e.id = a.enrollment_id
    JOIN programs p ON p.id = e.program_id
    WHERE ${inRange("a.session_date")}
    GROUP BY p.id, p.title
    ORDER BY p.title`,
    range(filters),
  );
  return result.rows;
};


// ============================================================
// OUTSTANDING FEES
// ============================================================

export const getOutstandingFees = async () => {
  const result = await query(
    `SELECT
      e.id AS enrollment_id,
      s.id AS student_id,
      s.full_name,
      s.guardian_name,
      s.guardian_email,
      s.guardian_phone,
      p.title AS program,
      e.status,
      e.enrolled_on,
      e.agreed_fee,
      COALESCE(pay.amount_paid, 0) AS amount_paid,
      e.agreed_fee - COALESCE(pay.amount_paid, 0) AS balance
    FROM student_enrollments e
    JOIN students s ON s.id = e.student_id
    JOIN programs p ON p.id = e.program_id
    LEFT JOIN (
      SELECT enrollment_id, SUM(amount) AS amount_paid
      FROM student_payments
      WHERE status = 'successful'
      GROUP BY enrollment_id
    ) pay ON pay.enrollment_id = e.id
    WHERE e.status <> 'dropped'
      AND e.agreed_fee > COALESCE(pay.amount_paid, 0)
    ORDER BY balance DESC, s.full_name`,
  );
  return result.rows;
};


export const getMonthlyTrend = async (filters) => {
  const result = await query(
    `WITH enrolled AS (
      SELECT date_trunc('month', enrolled_on::timestamp) AS month, COUNT(*)::int AS total
      FROM student_enrollments
      WHERE ${inRange("enrolled_on")}
      GROUP BY 1
    ),
    paid AS (
      SELECT date_trunc('month', sp.paid_at AT TIME ZONE 'Africa/Nairobi') AS month,
        SUM(sp.amount) AS total
      FROM student_payments sp
      WHERE sp.status = 'successful' AND ${inRange(PAID_ON)}
      GROUP BY 1
    ),
    bounds AS (
      SELECT MIN(month) AS first, MAX(month) AS last
      FROM (SELECT month FROM enrolled UNION ALL SELECT month FROM paid) x
    )
    SELECT to_char(m.month, 'Mon YYYY') AS month,
      COALESCE(e.total, 0) AS enrollments,
      COALESCE(p.total, 0)::float AS revenue
    FROM bounds b
    CROSS JOIN LATERAL generate_series(b.first, b.last, interval '1 month') AS m(month)
    LEFT JOIN enrolled e ON e.month = m.month
    LEFT JOIN paid p ON p.month = m.month
    ORDER BY m.month`,
    range(filters),
  );
  return result.rows;
};