import { Resend } from "resend";
import {
  createNotification,
  getAllNotifications,
  findRecipientEmails,
} from "../../database/models/notifications/notification.model.js";
import AppError from "../../middleware/error/AppError.js";
import { notificationEmail } from "./notificationEmail.js";

const resend = new Resend(process.env.RESEND_API_KEY);
const AUDIENCES = ["parents", "students", "both", "custom"];

const assertAdmin = (user) => {
  if (!user?.userId) {
    throw new AppError("Authentication is required.", 401);
  }

  const role =
    typeof user.role === "string"
      ? user.role.toLowerCase()
      : user.role?.name?.toLowerCase();

  if (!["admin", "owner", "super_admin"].includes(role)) {
    throw new AppError("You do not have permission to manage notifications.", 403);
  }
};

// ============================================================
// SEND NOTIFICATION
// ============================================================

export const sendNotificationService = async (data, user) => {
  assertAdmin(user);

  const subject = data.subject?.trim();
  const message = data.message?.trim();
  const { audience } = data;

  if (!subject || subject.length > 200) {
    throw new AppError("A subject of 1 to 200 characters is required.", 400);
  }
  if (!message) {
    throw new AppError("A message is required.", 400);
  }
  if (/\[[^\]]+\]/.test(`${subject} ${message}`)) {
    throw new AppError("Fill in the [bracketed] parts before sending.", 400);
  }
  if (!AUDIENCES.includes(audience)) {
    throw new AppError("Invalid audience.", 400);
  }

  const recipients =
    audience === "custom"
      ? [data.customEmail?.trim()].filter(Boolean)
      : await findRecipientEmails(audience);

  if (recipients.length === 0) {
    throw new AppError("No email addresses found.", 400);
  }
  if (recipients.length > 100) {
    throw new AppError("You can send to at most 100 recipients at once.", 400);
  }

  const html = notificationEmail({ subject, message });

  const { error } = await resend.batch.send(
    recipients.map((email) => ({
      from: "Futuristic Coders <admin@futuristiccoders.co.ke>",
      to: [email],
      subject,
      html,
    })),
  );

  const notification = await createNotification({
    subject,
    message,
    audience,
    recipient_count: recipients.length,
    status: error ? "failed" : "sent",
    created_by: user.userId,
  });

  if (error) {
    throw new AppError(`Email sending failed: ${error.message}`, 502);
  }

  return notification;
};

// ============================================================
// GET ALL NOTIFICATIONS
// ============================================================

export const getAllNotificationsService = async (user) => {
  assertAdmin(user);
  return await getAllNotifications();
};