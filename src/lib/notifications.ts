import { prisma } from "./prisma";

export type NotificationType = "ORDER_UPDATE" | "PAYMENT_CONFIRM" | "PURGE_ALERT";
export type NotificationChannel = "IN_APP" | "WHATSAPP" | "SMS";

/**
 * Persists an in-app notification for a user and logs external channel dispatch (SMS/WhatsApp).
 */
export async function sendUserNotification(params: {
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  channel?: NotificationChannel;
}) {
  const { userId, title, body, type, channel = "IN_APP" } = params;

  const notification = await prisma.notification.create({
    data: {
      userId,
      title,
      body,
      type,
      channel,
    },
  });

  return notification;
}
