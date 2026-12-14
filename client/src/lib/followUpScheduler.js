import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import PushSubscription from "@/models/PushSubscription";
import Notification from "@/models/Notification";
import Settings from "@/models/Settings";
import { sendWebPushToUsers, getVapidPublicKey } from "@/lib/webPush";
import { getActiveAdminIds } from "@/lib/notify";

const globalForScheduler = globalThis;

async function checkAndPushDueFollowUps() {
  try {
    await connectDB();
    const subscribedUserIds = await PushSubscription.distinct("user");
    if (!subscribedUserIds || subscribedUserIds.length === 0) return;

    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
    const lookbackStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const dueLeads = await Lead.find({
      nextFollowUp: { $gte: lookbackStart, $lte: oneHourLater },
    })
      .select("name company nextFollowUp status assignedTo workspaceId")
      .lean();

    if (!dueLeads.length) return;

    const subSet = new Set(subscribedUserIds.map((id) => id.toString()));

    for (const lead of dueLeads) {
      const wsKey = lead.workspaceId ? `ws_${lead.workspaceId}` : "default";
      const settings = await Settings.findOne({ key: wsKey }).lean();
      const closedIds = new Set(
        (settings?.statuses || [])
          .filter((s) => s.category === "won" || s.category === "lost")
          .map((s) => s.id)
      );
      if (closedIds.has(lead.status)) continue;

      let recipients = [];
      if (lead.assignedTo) {
        recipients = [lead.assignedTo.toString()];
      } else if (lead.workspaceId) {
        recipients = await getActiveAdminIds(lead.workspaceId);
      }

      const targetIds = recipients.filter((id) => subSet.has(id));
      if (!targetIds.length) continue;

      const followIso = new Date(lead.nextFollowUp).toISOString();
      const tag = `followup-${lead._id}-${followIso}`;

      // Deduplicate: only send once per lead + followUp timestamp
      const alreadySent = await Notification.exists({
        lead: lead._id,
        type: "followup_reminder",
        title: tag,
      });
      if (alreadySent) continue;

      const isOverdue = new Date(lead.nextFollowUp) < now;
      const title = isOverdue ? "Overdue Follow-up" : "Follow-up Due Soon";
      const body = `${lead.name}${lead.company ? ` (${lead.company})` : ""} — scheduled ${new Date(
        lead.nextFollowUp
      ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

      await Notification.insertMany(
        targetIds.map((recipient) => ({
          recipient,
          lead: lead._id,
          workspaceId: lead.workspaceId || null,
          type: "followup_reminder",
          title: tag,
          message: body,
          isRead: true, // Marker so it doesn't duplicate UI followUpReminders
        }))
      );

      await sendWebPushToUsers(targetIds, {
        title,
        body,
        url: `/leads/${lead._id}`,
        tag,
      });
    }
  } catch (err) {
    console.error("Follow-up push scheduler error:", err);
  }
}

export function ensureFollowUpScheduler() {
  if (globalForScheduler.__followUpSchedulerStarted) return;
  globalForScheduler.__followUpSchedulerStarted = true;

  // Warm VAPID keys
  getVapidPublicKey().catch(() => {});

  setInterval(() => {
    checkAndPushDueFollowUps();
  }, 60 * 1000);
}
