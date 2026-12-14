import { EventEmitter } from "events";
import User from "@/models/User";
import Notification from "@/models/Notification";
import Lead from "@/models/Lead";
import { connectDB } from "@/lib/db";
import { ensureDefaultSettings } from "@/lib/seed";
import { sendWebPushToUsers } from "@/lib/webPush";

// Persist emitter across Next.js hot reloads in development
const globalForNotify = globalThis;
if (!globalForNotify.__notificationEmitter) {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(200);
  globalForNotify.__notificationEmitter = emitter;
}
const notificationEmitter = globalForNotify.__notificationEmitter;

export function emitNotificationUpdate(recipientIds = []) {
  for (const id of recipientIds) {
    if (id) {
      notificationEmitter.emit(`user:${id.toString()}`);
    }
  }
}

export function subscribeToUserNotifications(userId, listener) {
  const eventName = `user:${userId.toString()}`;
  notificationEmitter.on(eventName, listener);
  return () => {
    notificationEmitter.off(eventName, listener);
  };
}

export async function getUserNotificationsPayload(authUser) {
  await connectDB();
  const settings = await ensureDefaultSettings(
    authUser.workspaceId,
    authUser.companyName
  );

  // 1. Unread activity/lead notifications for this user
  const notifications = await Notification.find({
    recipient: authUser.id,
    isRead: false,
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  // 2. Follow-up reminders ONLY for leads assigned to this user (or unassigned for Admin)
  const wonIds = new Set(
    settings.statuses.filter((s) => s.category === "won").map((s) => s.id)
  );
  const lostIds = new Set(
    settings.statuses.filter((s) => s.category === "lost").map((s) => s.id)
  );

  const followUpQuery =
    authUser.role === "admin"
      ? {
          workspaceId: authUser.workspaceId,
          nextFollowUp: { $ne: null },
          $or: [{ assignedTo: authUser.id }, { assignedTo: null }],
        }
      : {
          workspaceId: authUser.workspaceId,
          nextFollowUp: { $ne: null },
          assignedTo: authUser.id,
        };

  const dueLeads = await Lead.find(followUpQuery)
    .select("name company nextFollowUp status")
    .lean();

  const now = new Date();
  const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

  const followUpReminders = [];
  for (const lead of dueLeads) {
    if (wonIds.has(lead.status) || lostIds.has(lead.status)) continue;
    const followDate = new Date(lead.nextFollowUp);
    const isOverdue = followDate < now;
    const isWithinOneHour = followDate >= now && followDate <= oneHourLater;

    if (isOverdue || isWithinOneHour) {
      followUpReminders.push({
        id: lead._id.toString(),
        name: lead.name,
        company: lead.company || "",
        nextFollowUp: lead.nextFollowUp,
        isOverdue,
        isWithinOneHour,
      });
    }
  }

  followUpReminders.sort(
    (a, b) => new Date(a.nextFollowUp) - new Date(b.nextFollowUp)
  );

  return {
    notifications: notifications.map((n) => ({
      id: n._id.toString(),
      leadId: n.lead ? n.lead.toString() : null,
      type: n.type,
      title: n.title,
      message: n.message,
      createdAt: n.createdAt,
    })),
    followUpReminders,
  };
}

export async function createNotifications({
  recipientIds = [],
  actorId = null,
  leadId = null,
  workspaceId = null,
  type = "activity",
  title,
  message,
}) {
  const uniqueIds = Array.from(
    new Set(
      recipientIds
        .filter(Boolean)
        .map((id) => id.toString())
        .filter((id) => !actorId || id !== actorId.toString())
    )
  );

  if (!uniqueIds.length) return;

  await Notification.insertMany(
    uniqueIds.map((recipient) => ({
      recipient,
      actor: actorId || null,
      lead: leadId || null,
      workspaceId: workspaceId || null,
      type,
      title,
      message,
      isRead: false,
    }))
  );

  emitNotificationUpdate(uniqueIds);

  // Fire-and-forget Web Push for background/lockscreen mobile alerts
  sendWebPushToUsers(uniqueIds, {
    title,
    body: message,
    url: leadId ? `/leads/${leadId}` : "/dashboard",
    tag: `zokep-${type}-${leadId || "general"}`,
  }).catch(() => {});
}

export async function getActiveAdminIds(workspaceId = null) {
  const filter = workspaceId
    ? {
        role: "admin",
        isActive: true,
        $or: [{ workspaceId }, { _id: workspaceId }],
      }
    : { role: "admin", isActive: true };
  const admins = await User.find(filter).select("_id").lean();
  return admins.map((a) => a._id.toString());
}
