import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Notification from "@/models/Notification";
import { getAuthUser } from "@/lib/auth";
import {
  emitNotificationUpdate,
  getUserNotificationsPayload,
} from "@/lib/notify";

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await getUserNotificationsPayload(authUser);
    return NextResponse.json(payload);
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
      emitNotificationUpdate([authUser.id]);
    } else if (Array.isArray(notificationIds) && notificationIds.length > 0) {
      await Notification.updateMany(
        { _id: { $in: notificationIds }, recipient: authUser.id },
        { $set: { isRead: true } }
      );
      emitNotificationUpdate([authUser.id]);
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
