import {
  getCertificateForEmail,
  logCertificateEmail,
} from "../../database/models/students/certificateEmail.model.js";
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

// A row of coloured confetti shapes (works in email apps, unlike animation).
const confetti = (colors, middle) => {
  const shapes = ["●", "▲", "■", "◆", "●", "▲"];
  const spans = colors.map(
    (color, i) => `<span style="color: ${color};">${shapes[i]}</span>`,
  );
  return `${spans.slice(0, 3).join("")} ${middle} ${spans.slice(3).join("")}`;
};

const buildEmail = (cert, recipient) => {
  const isParticipation = cert.certificate_type === "participation";
  const label = isParticipation
    ? "Certificate of Participation"
    : "Certificate of Completion";
  const isParent = recipient.type === "parent";
  const greeting = recipient.name || (isParent ? "Parent/Guardian" : "there");
  const link = `${SITE_URL}/verify?code=${encodeURIComponent(cert.certificate_no)}`;
  const logo =
    process.env.EMAIL_LOGO_URL || `${SITE_URL}/images/email-logo.png`;

  const headline = isParticipation
    ? "Well done for taking part!"
    : "Congratulations!";
  const achievement = isParticipation
    ? "taken part in"
    : "successfully completed";
  const intro = isParent
    ? `We are proud to share that ${cert.full_name} has ${achievement} ${cert.program_title}.`
    : `We are proud to share that you have ${achievement} ${cert.program_title}.`;
  const closing = isParent
    ? "Thank you for trusting us with your child's learning journey."
    : "Keep building, keep learning. We can't wait to see what you create next.";

  // Same sentence, with the student's name and course in bold.
  const bold = (value) =>
    `<strong style="color: #0b1450;">${escapeHtml(value)}</strong>`;
  const who = isParent ? `${bold(cert.full_name)} has` : "you have";
  const introHtml = `We are proud to share that ${who} ${achievement} ${bold(cert.program_title)}.`;

  const row = (title, value) => `
    <tr>
      <td style="padding: 6px 0; font-size: 13px; color: #667192;">${title}</td>
      <td align="right" style="padding: 6px 0; font-size: 13px; font-weight: bold; color: #0b1450;">${escapeHtml(value)}</td>
    </tr>`;

  const html = `
  <div style="background: #f3f5fb; padding: 32px 12px; font-family: Arial, Helvetica, sans-serif;">
    <table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0"
           style="max-width: 560px; margin: auto; background: #ffffff; border-radius: 14px; overflow: hidden;">
      <tr>
        <td align="center" bgcolor="#000000" style="background: #000000; padding: 20px; border-bottom: 4px solid #b81cff;">
          <img src="${escapeHtml(logo)}" width="220" height="220" alt="Futuristic Coders: Innovate, Build, Lead"
               style="display: block; margin: 0 auto; color: #ffffff; font-size: 18px;" />
        </td>
      </tr>
      <tr>
        <td style="padding: 32px 32px 8px; color: #2c3566; font-size: 15px; line-height: 1.6;">
          <div style="text-align: center; margin-bottom: 20px;">
            <div style="font-size: 18px; letter-spacing: 6px;">
              ${confetti(["#ff4d8d", "#ffb400", "#14c0ff", "#8b5cf6", "#12a150", "#ff6b35"], "🎊")}
            </div>
            <div style="font-size: 44px; margin: 8px 0;">🎉🎓🎉</div>
            <h1 style="margin: 0; font-size: 26px; color: #0b1450;">${headline}</h1>
            <div style="font-size: 16px; letter-spacing: 6px; margin-top: 8px;">
              ${confetti(["#8b5cf6", "#ff4d8d", "#14c0ff", "#ffb400", "#12a150", "#ff4d8d"], "✨")}
            </div>
          </div>
          <p style="margin: 0 0 12px;">Dear ${escapeHtml(greeting)},</p>
          <p style="margin: 0;">${introHtml} The ${label} is attached to this email as a PDF.</p>
        </td>
      </tr>
      <tr>
        <td style="padding: 16px 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                 style="background: #faf8f1; border: 1px solid #eadfbd; border-radius: 10px;">
            <tr><td style="padding: 12px 18px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${row("Student", cert.full_name)}
                ${row("Program", cert.program_title)}
                ${row("Certificate No.", cert.certificate_no)}
              </table>
            </td></tr>
          </table>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding: 8px 32px 24px;">
          <a href="${escapeHtml(link)}"
             style="display: inline-block; background: #1a6cff; color: #ffffff; text-decoration: none;
                    font-weight: bold; font-size: 14px; padding: 13px 28px; border-radius: 8px;">
            Verify certificate
          </a>
        </td>
      </tr>
      <tr>
        <td style="padding: 0 32px 28px; color: #2c3566; font-size: 14px; line-height: 1.6;">
          <p style="margin: 0 0 16px;">${escapeHtml(closing)}</p>
          <p style="margin: 0;">Warm regards,<br /><strong>The Futuristic Coders Team</strong></p>
        </td>
      </tr>
      <tr>
        <td align="center" style="background: #fafbff; border-top: 1px solid #e4e8f3; padding: 18px 24px; font-size: 12px; color: #8a93ad;">
          Questions? Just reply to this email.
        </td>
      </tr>
    </table>
  </div>`;

  const text = `${headline}

Dear ${greeting},

${intro} The ${label} is attached as a PDF.

Certificate No: ${cert.certificate_no}
Verify it here: ${link}

${closing}

The Futuristic Coders Team`;

  return { subject: `🎉 ${label}: ${cert.full_name}`, text, html };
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