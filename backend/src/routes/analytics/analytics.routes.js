import { Router } from "express";

import {
  getAnalytics,
  getProgression,
  getOutstandingFees,
} from "../../controller/analytics/analytics.controller.js";

import {
  authenticateUser,
  authorizeRoles,
} from "../../middleware/auth/auth.middleware.js";

const router = Router();

// ======================================
// ANALYTICS ROUTES: admin and owner only
// ======================================

router.get(
  "/get-analytics",
  authenticateUser,
  authorizeRoles("admin", "owner"),
  getAnalytics,
);

router.get(
  "/get-progression",
  authenticateUser,
  authorizeRoles("admin", "owner"),
  getProgression,
);

router.get(
  "/get-outstanding-fees",
  authenticateUser,
  authorizeRoles("admin", "owner"),
  getOutstandingFees,
);

export default router;
