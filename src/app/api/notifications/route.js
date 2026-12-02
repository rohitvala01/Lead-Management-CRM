import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Notification from "@/models/Notification";
import Lead from "@/models/Lead";
import { getAuthUser } from "@/lib/auth";
import { ensureDefaultSettings } from "@/lib/seed";

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const settings = await ensureDefaultSettings();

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
            nextFollowUp: { $ne: null },
            $or: [{ assignedTo: authUser.id }, { assignedTo: null }],
          }
        : {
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

    return NextResponse.json({
      notifications: notifications.map((n) => ({
        id: n._id.toString(),
        leadId: n.lead ? n.lead.toString() : null,
        type: n.type,
        title: n.title,
        message: n.message,
        createdAt: n.createdAt,
      })),
      followUpReminders,
    });
  } catch (error) {
    console.error("GET notifications error:", error);
    return NextResponse.json(
      { error: "Failed to load notifications" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { notificationIds, markAll } = await request.json();
    await connectDB();

    if (markAll) {
      await Notification.updateMany(
        { recipient: authUser.id, isRead: false },
        { $set: { isRead: true } }
      );
    } else if (Array.isArray(notificationIds) && notificationIds.length > 0) {
      await Notification.updateMany(
        { _id: { $in: notificationIds }, recipient: authUser.id },
        { $set: { isRead: true } }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH notifications error:", error);
    return NextResponse.json(
      { error: "Failed to mark notifications as read" },
      { status: 500 }
    );
  }
}
