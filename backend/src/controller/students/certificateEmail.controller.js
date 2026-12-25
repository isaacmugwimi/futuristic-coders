import asyncHandler from "../../middleware/error/asyncHandler.js";
import { sendCertificateEmailService } from "../../services/students/certificateEmail.service.js";
import { getCertificateEmailStatuses } from "../../database/models/students/certificateEmail.model.js";

// ============================================================
// SEND CERTIFICATE EMAIL
// POST /api/certificate-emails/send-certificate-email
// Body: { certificateNo, recipient, pdfBase64 }
// ============================================================

export const sendCertificateEmail = asyncHandler(async (req, res) => {
  const results = await sendCertificateEmailService(req.body, req.user);
  const sent = results.filter((r) => r.status === "sent").length;

  return res.status(200).json({
    success: sent > 0,
    message: `${sent} of ${results.length} email(s) sent.`,
    data: results,
  });
});

// ============================================================
// GET EMAIL STATUSES
// GET /api/certificate-emails/get-email-statuses
// ============================================================

export const getEmailStatuses = asyncHandler(async (req, res) => {
  const data = await getCertificateEmailStatuses();

  return res.status(200).json({ success: true, data });
});