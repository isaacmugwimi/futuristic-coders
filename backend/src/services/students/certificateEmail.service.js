import {
  getCertificateForEmail,
  logCertificateEmail,
} from "../../database/models/students/certificateEmail.model.js";
// Adjust this path to where your email.service.js lives.
import { getResend, escapeHtml } from "../../utils/email/email.service.js";
import AppError from "../../middleware/error/AppError.js";

const MAX_PDF_BYTES = 5 * 1024 * 1024;
const SITE_URL =
  process.env.PUBLIC_SITE_URL || "https://futuristiccoders.co.ke";
const REPLY_TO =
  process.env.EMAIL_REPLY_TO || "admin@futuristiccoders.co.ke";

// "parent" | "student" | "both" -> the addresses to send to, without repeats.
const pickRecipients = (cert, choice) => {
  const all = [
    { type: "parent", email: cert.guardian_email, name: cert.guardian_name },
    { type: "student", email: cert.email, name: cert.full_name },
  ];
  const seen = new Set();

  return all.filter(({ type, email }) => {
    if (!email || (choice !== "both" && choice !== type)) return false;
    const key = email.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const buildEmail = (cert, recipient) => {
  const label =
    cert.certificate_type === "participation"
      ? "Certificate of Participation"
      : "Certificate of Completion";
  const greeting = recipient.name || "there";
  const whose =
    recipient.type === "parent" ? `${cert.full_name}'s` : "your";
  const link = `${SITE_URL}/verify?code=${encodeURIComponent(cert.certificate_no)}`;
  const line = `Attached is ${whose} ${label} for ${cert.program_title}.`;

  return {
    subject: `${label}: ${cert.full_name}`,
    text: `Hi ${greeting},\n\n${line}\n\nVerify it here: ${link}\n\nFuturistic Coders`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px;">
        <p>Hi ${escapeHtml(greeting)},</p>
        <p>${escapeHtml(line)}</p>
        <p><a href="${escapeHtml(link)}">Verify this certificate</a></p>
        <p style="font-size: 12px; color: #999;">Futuristic Coders | Innovate. Build. Lead.</p>
      </div>`,
  };
};

export const sendCertificateEmailService = async (data, user) => {
  if (!process.env.EMAIL_FROM) throw new Error("EMAIL_FROM is not set.");

  const cert = await getCertificateForEmail(
    data.certificateNo.trim().toUpperCase(),
  );
  if (!cert) throw new AppError("Certificate not found.", 404);
  if (cert.status !== "issued") {
    throw new AppError("This certificate has been withdrawn.", 409);
  }

  const pdf = Buffer.from(data.pdfBase64, "base64");
  if (pdf.subarray(0, 4).toString() !== "%PDF" || pdf.length > MAX_PDF_BYTES) {
    throw new AppError("The attachment must be a PDF under 5 MB.", 400);
  }

  const recipients = pickRecipients(cert, data.recipient);
  if (recipients.length === 0) {
    throw new AppError(`No email saved for ${cert.full_name}.`, 400);
  }

  const results = [];

  for (const recipient of recipients) {
    let providerId = null;
    let failure = null;

    try {
      const { data: sent, error } = await getResend().emails.send({
        from: process.env.EMAIL_FROM,
        to: recipient.email,
        replyTo: REPLY_TO,
        ...buildEmail(cert, recipient),
        attachments: [
          { filename: `${cert.certificate_no}.pdf`, content: pdf },
        ],
      });
      if (error) failure = error.message;
      else providerId = sent?.id ?? null;
    } catch (err) {
      failure = err.message;
    }

    const status = failure ? "failed" : "sent";

    await logCertificateEmail({
      certificateId: cert.id,
      type: recipient.type,
      email: recipient.email,
      status,
      error: failure,
      providerId,
      sentBy: user?.userId ?? user?.id ?? null,
    });

    results.push({
      type: recipient.type,
      email: recipient.email,
      status,
      error: failure,
    });
  }

  return results;
};