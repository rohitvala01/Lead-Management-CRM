import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import { getAuthUser, hasRole } from "@/lib/auth";

export async function PATCH(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasRole(authUser.role, ["admin", "manager", "agent"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id, activityId } = await params;
    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(activityId)
    ) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const body = await request.json();
    const content =
      typeof body.content === "string" ? body.content.trim() : "";
    if (!content) {
      return NextResponse.json(
        { error: "Activity content is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const lead = await Lead.findOne({
      _id: id,
      workspaceId: authUser.workspaceId,
    })
      .select("assignedTo")
      .lean();
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (
      authUser.role !== "admin" &&
      lead.assignedTo?.toString() !== authUser.id
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const existing = await Activity.findOne({ _id: activityId, lead: id });
    if (!existing) {
      return NextResponse.json(
        { error: "Activity not found" },
        { status: 404 }
      );
    }

    existing.content = content;
    if (body.type) existing.type = body.type;
    if (existing.type === "status_change") {
      existing.meta = { ...(existing.meta || {}), remark: content };
    }
    await existing.save();

    const updated = await Activity.findById(existing._id)
      .populate("user", "name email role avatarColor")
      .lean();

    return NextResponse.json({
      activity: {
        ...updated,
        id: updated._id.toString(),
        user: updated.user
          ? {
              id: updated.user._id.toString(),
              name: updated.user.name,
              email: updated.user.email,
              role: updated.user.role,
              avatarColor: updated.user.avatarColor,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("PATCH activity error:", error);
    return NextResponse.json(
      { error: "Failed to update activity" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasRole(authUser.role, ["admin", "manager", "agent"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id, activityId } = await params;
    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(activityId)
    ) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    await connectDB();

    const lead = await Lead.findOne({
      _id: id,
      workspaceId: authUser.workspaceId,
    })
      .select("assignedTo")
      .lean();
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (
      authUser.role !== "admin" &&
      lead.assignedTo?.toString() !== authUser.id
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const deleted = await Activity.findOneAndDelete({
      _id: activityId,
      lead: id,
    });
    if (!deleted) {
      return NextResponse.json(
        { error: "Activity not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE activity error:", error);
    return NextResponse.json(
      { error: "Failed to delete activity" },
      { status: 500 }
    );
  }
}
