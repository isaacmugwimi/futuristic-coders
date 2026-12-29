import asyncHandler from "../../middleware/error/asyncHandler.js";
import * as analyticsService from "../../services/analytics/analytics.service.js";

// ============================================================
// GET DASHBOARD ANALYTICS
// Query: from?, to?
// ============================================================

export const getAnalytics = asyncHandler(async (req, res) => {
  const analytics = await analyticsService.getAnalyticsService(
    req.query,
    req.user,
  );

  return res.status(200).json({
    success: true,
    data: analytics,
  });
});

// ============================================================
// GET PROGRESSION
// Query: fromProgramId, toProgramId, from?, to?
// ============================================================

export const getProgression = asyncHandler(async (req, res) => {
  const progression = await analyticsService.getProgressionService(
    req.query,
    req.user,
  );

  return res.status(200).json({
    success: true,
    data: progression,
  });
});


// ============================================================
// GET OUTSTANDING FEES
// ============================================================

export const getOutstandingFees = asyncHandler(async (req, res) => {
  const outstanding = await analyticsService.getOutstandingFeesService(
    req.user,
  );

  return res.status(200).json({
    success: true,
    data: outstanding,
  });
});