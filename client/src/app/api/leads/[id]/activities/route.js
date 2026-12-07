import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import { getAuthUser, hasRole } from "@/lib/auth";
import { createNotifications, getActiveAdminIds } from "@/lib/notify";

export async function POST(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasRole(authUser.role, ["admin", "manager", "agent"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const { type, content } = await request.json();

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: "Activity content is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const lead = await Lead.findOne({
      _id: id,
      workspaceId: authUser.workspaceId,
    });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (
      authUser.role !== "admin" &&
      lead.assignedTo?.toString() !== authUser.id
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const activity = await Activity.create({
      lead: id,
      user: authUser.id,
      workspaceId: authUser.workspaceId,
      type: type || "note",
      content: content.trim(),
    });

    if (["call", "email", "meeting"].includes(type)) {
      lead.lastContactedAt = new Date();
      await lead.save();
    }

    const recipientIds =
      authUser.role === "admin"
        ? [lead.assignedTo]
        : await getActiveAdminIds(authUser.workspaceId);

    await createNotifications({
      recipientIds,
      actorId: authUser.id,
      leadId: lead._id,
      workspaceId: authUser.workspaceId,
      leadId: lead._id,
      type: "activity",
      title: `New ${type || "note"} on ${lead.name}`,
      message: `${authUser.name}: ${content.trim().slice(0, 100)}`,
    });

    const populated = await Activity.findById(activity._id)
      .populate("user", "name email role avatarColor")
      .lean();

    return NextResponse.json(
      {
        activity: {
          ...populated,
          id: populated._id.toString(),
          user: populated.user
            ? {
                id: populated.user._id.toString(),
                name: populated.user.name,
                role: populated.user.role,
                avatarColor: populated.user.avatarColor,
              }
            : null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST activity error:", error);
    return NextResponse.json(
      { error: "Failed to log activity" },
      { status: 500 }
    );
  }
}
