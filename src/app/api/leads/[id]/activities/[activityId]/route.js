import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import { getAuthUser, hasRole } from "@/lib/auth";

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
    await connectDB();

    const lead = await Lead.findById(id).select("assignedTo").lean();
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (
      authUser.role !== "admin" &&
      lead.assignedTo?.toString() !== authUser.id
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await Activity.findOneAndDelete({ _id: activityId, lead: id });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE activity error:", error);
    return NextResponse.json(
      { error: "Failed to delete activity" },
      { status: 500 }
    );
  }
}
