import { Router } from "express";

import {
  sendCertificateEmail,
  getEmailStatuses,
} from "../../controller/students/certificateEmail.controller.js";

import {
  authenticateUser,
  authorizeRoles,
} from "../../middleware/auth/auth.middleware.js";

import { validate } from "../../middleware/validate.middleware.js";

import { sendCertificateEmailSchema } from "../../middleware/validators/students/certificateEmail.validator.js";

const router = Router();

// Mounted at /api/certificate-emails

// Latest send result per certificate and recipient — admin only
router.get(
  "/get-email-statuses",
  authenticateUser,
  authorizeRoles("admin"),
  getEmailStatuses,
);

// Email one certificate to the parent, student or both — admin only
router.post(
  "/send-certificate-email",
  authenticateUser,
  authorizeRoles("admin"),
  validate(sendCertificateEmailSchema),
  sendCertificateEmail,
);

export default router;