import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import { getAuthUser, hasRole } from "@/lib/auth";

export async function PATCH(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasRole(authUser.role, ["admin", "manager", "agent"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { leadIds, status, assignedTo } = await request.json();
    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json(
        { error: "leadIds array is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const filter = {
      _id: { $in: leadIds },
      workspaceId: authUser.workspaceId,
    };
    if (authUser.role === "agent") {
      filter.assignedTo = authUser.id;
    }

    const update = {};
    if (status) update.status = status;
    if (
      assignedTo !== undefined &&
      hasRole(authUser.role, ["admin", "manager"])
    ) {
      update.assignedTo = assignedTo || null;
    }

    const result = await Lead.updateMany(filter, { $set: update });

    const activityDocs = leadIds.map((id) => ({
      lead: id,
      user: authUser.id,
      type: status ? "status_change" : "assignment",
      content: status
        ? `Bulk status updated to "${status}" by ${authUser.name}`
        : `Bulk assignment updated by ${authUser.name}`,
    }));
    await Activity.insertMany(activityDocs);

    return NextResponse.json({
      success: true,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Bulk update error:", error);
    return NextResponse.json(
      { error: "Failed to bulk update leads" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasRole(authUser.role, ["admin", "manager"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { leadIds } = await request.json();
    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json(
        { error: "leadIds array is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const result = await Lead.deleteMany({ _id: { $in: leadIds } });
    await Activity.deleteMany({ lead: { $in: leadIds } });

    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Bulk delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete leads" },
      { status: 500 }
    );
  }
}
