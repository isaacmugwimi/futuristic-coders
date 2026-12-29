import {
  getOverview,
  getProgramTotals,
  getProgression,
  getRevenueByProgram,
  getAttendanceByProgram,
  getOutstandingFees,
  getMonthlyTrend,
} from "../../database/models/analytics/analytics.model.js";
import AppError from "../../middleware/error/AppError.js";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const assertAdmin = (user) => {
  if (!user?.userId) {
    throw new AppError("Authentication is required.", 401);
  }

  const role =
    typeof user.role === "string"
      ? user.role.toLowerCase()
      : user.role?.name?.toLowerCase();

  const roles = ["admin", "owner", "super_admin"];

  if (!roles.includes(role)) {
    throw new AppError("You do not have permission to view analytics.", 403);
  }
};

const readFilters = ({ from, to } = {}) => {
  for (const value of [from, to]) {
    if (value && (!DATE.test(value) || Number.isNaN(Date.parse(value)))) {
      throw new AppError("Dates must be in YYYY-MM-DD format.", 400);
    }
  }

  if (from && to && from > to) {
    throw new AppError("The start date must be before the end date.", 400);
  }
  return { from, to };
};

// Dashboard
export const getAnalyticsService = async (queryParams, user) => {
  assertAdmin(user);
  const filters = readFilters(queryParams);

  const [overview, programs, revenue, attendance, trend] = await Promise.all([
    getOverview(filters),
    getProgramTotals(filters),
    getRevenueByProgram(filters),
    getAttendanceByProgram(filters),
    getMonthlyTrend(filters),
  ]);
  return { overview, programs, revenue, attendance, trend };
};

// Progression
export const getProgressionService = async (queryParams, user) => {
  assertAdmin(user);
  const filters = readFilters(queryParams);
  const { fromProgramId, toProgramId } = queryParams;
  if (!UUID.test(fromProgramId) || !UUID.test(toProgramId)) {
    throw new AppError("Choose both programs.", 400);
  }

  if (fromProgramId === toProgramId) {
    throw new AppError("Choose two differrent programs.", 400);
  }
  const students = await getProgression(fromProgramId, toProgramId, filters);

  return {
    summary: {
      enrolled: students.length,
      completed: students.filter((s) => s.completed).length,
      continued: students.filter((s) => s.continued).length,
    },
    students,
  };
};

// Outstanding fees
export const getOutstandingFeesService = async (user) => {
  assertAdmin(user);
  const records = await getOutstandingFees();

  const totalCents = records.reduce(
    (sum, row) => sum + Math.round(Number(row.balance) * 100),
    0,
  );

  return {
    summary: {
      totalOutstanding: totalCents / 100,
      studentsOwing: new Set(records.map((row) => row.student_id)).size,
      unpaidEnrollments: records.length,
    },
    records,
  };
};
