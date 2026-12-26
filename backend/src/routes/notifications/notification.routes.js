import { Router } from "express";

import {
  sendNotification,
  getAllNotifications,
} from "../../controller/notifications/notification.controller.js";

import {
  authenticateUser,
  authorizeRoles,
} from "../../middleware/auth/auth.middleware.js";

import { validate } from "../../middleware/validate.middleware.js";

import { sendNotificationSchema } from "../../middleware/validators/notifications/notification.validation.js";

const router = Router();

// ======================================
// NOTIFICATION ROUTES: admin and owner only
// ======================================

router.get(
  "/get-all-notifications",
  authenticateUser,
  authorizeRoles("admin", "owner"),
  getAllNotifications,
);

router.post(
  "/send-notification",
  authenticateUser,
  authorizeRoles("admin", "owner"),
  validate(sendNotificationSchema),
  sendNotification,
);

export default router;