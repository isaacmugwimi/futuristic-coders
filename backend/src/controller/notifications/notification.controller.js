import asyncHandler from "../../middleware/error/asyncHandler.js";
import * as notificationService from "../../services/notification/notification.service.js";

// ============================================================
// SEND NOTIFICATION
// ============================================================

export const sendNotification = asyncHandler(async (req, res) => {
  const notification = await notificationService.sendNotificationService(
    req.body,
    req.user,
  );

  return res.status(201).json({
    success: true,
    message: `Email sent to ${notification.recipient_count} recipient(s).`,
    data: notification,
  });
});

// ============================================================
// GET ALL NOTIFICATIONS
// ============================================================

export const getAllNotifications = asyncHandler(async (req, res) => {
  const notifications =
    await notificationService.getAllNotificationsService(req.user);

  return res.status(200).json({
    success: true,
    count: notifications.length,
    data: notifications,
  });
});