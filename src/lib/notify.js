import User from "@/models/User";
import Notification from "@/models/Notification";

export async function createNotifications({
  recipientIds = [],
  actorId = null,
  leadId = null,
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
      type,
      title,
      message,
      isRead: false,
    }))
  );
}

export async function getActiveAdminIds() {
  const admins = await User.find({ role: "admin", isActive: true })
    .select("_id")
    .lean();
  return admins.map((a) => a._id.toString());
}
