import nodemailer from "nodemailer";

const RESET_TOKEN_TTL_MINUTES = 30;
const BRAND_NAME = "Futuristic Coders";

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
};

const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const sendPasswordResetEmail = async ({ to, fullName, resetLink }) => {
  const name = escapeHtml(fullName || "there");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px;">
      <h2 style="color: #111;">Reset your password</h2>
      <p>Hi ${name},</p>
      <p>We received a request to reset your ${BRAND_NAME} admin portal password. Click the button below to choose a new one.</p>
      <p style="text-align: center; margin: 32px 0;">
        <a href="${resetLink}"
           style="background: #4f46e5; color: #fff; padding: 12px 24px;
                  border-radius: 6px; text-decoration: none; display: inline-block;">
          Reset Password
        </a>
      </p>
      <p>This link expires in ${RESET_TOKEN_TTL_MINUTES} minutes. If you didn't request this, you can safely ignore this email.</p>
      <p style="font-size: 12px; color: #666;">
        If the button doesn't work, copy this link into your browser:<br />${resetLink}
      </p>
      <p style="font-size: 12px; color: #999; margin-top: 24px;">
        ${BRAND_NAME} | Innovate. Build. Lead.
      </p>
    </div>
  `;

  const text = `Hi ${fullName || "there"},

Reset your ${BRAND_NAME} admin portal password using this link (expires in ${RESET_TOKEN_TTL_MINUTES} minutes):
${resetLink}

If you didn't request this, ignore this email.`;

  await getTransporter().sendMail({
    from:
      process.env.EMAIL_FROM || `"${BRAND_NAME}" <${process.env.SMTP_USER}>`,
    to,
    subject: `Reset your ${BRAND_NAME} password`,
    text,
    html,
  });
};
