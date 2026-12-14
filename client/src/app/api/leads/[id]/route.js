import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import User from "@/models/User";
import { getAuthUser, hasRole } from "@/lib/auth";
import { createNotifications, getActiveAdminIds } from "@/lib/notify";

export async function GET(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await connectDB();

    const lead = await Lead.findOne({
      _id: id,
      workspaceId: authUser.workspaceId,
    })
      .populate("assignedTo", "name email role avatarColor")
      .populate("createdBy", "name email")
      .lean();

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (
      authUser.role !== "admin" &&
      lead.assignedTo?._id?.toString() !== authUser.id
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const activities = await Activity.find({ lead: id })
      .populate("user", "name email role avatarColor")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      lead: {
        ...lead,
        id: lead._id.toString(),
        assignedTo: lead.assignedTo
          ? {
              id: lead.assignedTo._id.toString(),
              name: lead.assignedTo.name,
              email: lead.assignedTo.email,
              role: lead.assignedTo.role,
              avatarColor: lead.assignedTo.avatarColor,
            }
          : null,
      },
      activities: activities.map((a) => ({
        ...a,
        id: a._id.toString(),
        user: a.user
          ? {
              id: a.user._id.toString(),
              name: a.user.name,
              role: a.user.role,
              avatarColor: a.user.avatarColor,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error("GET lead detail error:", error);
    return NextResponse.json(
      { error: "Failed to load lead" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasRole(authUser.role, ["admin", "manager", "agent"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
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

    const prevStatus = lead.status;
    const prevAssigned = lead.assignedTo?.toString() || null;
    const prevFollowUp = lead.nextFollowUp
      ? new Date(lead.nextFollowUp).toISOString()
      : null;

    const editableFields = [
      "name",
      "email",
      "phone",
      "company",
      "jobTitle",
      "status",
      "source",
      "priority",
      "notesSummary",
    ];
    for (const field of editableFields) {
      if (body[field] !== undefined) {
        lead[field] =
          typeof body[field] === "string" ? body[field].trim() : body[field];
      }
    }

    if (body.tags !== undefined) lead.tags = body.tags;
    if (body.customFields !== undefined) lead.customFields = body.customFields;
    if (body.nextFollowUp !== undefined) {
      lead.nextFollowUp = body.nextFollowUp ? new Date(body.nextFollowUp) : null;
    }

    if (
      body.assignedTo !== undefined &&
      hasRole(authUser.role, ["admin"])
    ) {
      lead.assignedTo = body.assignedTo || null;
    }

    await lead.save();

    const remarkText =
      typeof body.remark === "string" ? body.remark.trim() : "";
    const channel =
      typeof body.channel === "string" &&
      ["note", "call", "email", "chat", "meeting"].includes(body.channel)
        ? body.channel
        : "note";
    const newFollowUp = lead.nextFollowUp
      ? new Date(lead.nextFollowUp).toISOString()
      : null;
    const followUpChanged =
      body.nextFollowUp !== undefined && newFollowUp !== prevFollowUp;

    if (body.status && body.status !== prevStatus) {
      await Activity.create({
        lead: lead._id,
        user: authUser.id,
        workspaceId: authUser.workspaceId,
        type: "status_change",
        content: remarkText || `Moved from "${prevStatus}" to "${body.status}"`,
        meta: {
          fromStatus: prevStatus,
          toStatus: body.status,
          ...(followUpChanged && newFollowUp
            ? { nextFollowUp: newFollowUp }
            : {}),
          ...(remarkText ? { remark: remarkText, channel } : {}),
        },
      });

      const recipients =
        authUser.role === "admin"
          ? [lead.assignedTo]
          : await getActiveAdminIds(authUser.workspaceId);

      await createNotifications({
        recipientIds: recipients,
        actorId: authUser.id,
        leadId: lead._id,
        workspaceId: authUser.workspaceId,
        type: "status_change",
        title: "Lead Status Updated",
        message: `${authUser.name} moved "${lead.name}" from "${prevStatus}" to "${body.status}"`,
      });
    } else if (followUpChanged || remarkText) {
      const parts = [];
      if (followUpChanged && newFollowUp) {
        parts.push(
          `Follow-up scheduled for ${new Date(newFollowUp).toLocaleString()}`
        );
      } else if (followUpChanged && !newFollowUp) {
        parts.push("Follow-up cleared");
      }
      if (remarkText) parts.push(remarkText);

      const activityType = ["call", "email", "meeting"].includes(channel)
        ? channel
        : "note";

      await Activity.create({
        lead: lead._id,
        user: authUser.id,
        workspaceId: authUser.workspaceId,
        type: activityType,
        content: parts.join(" — "),
        meta: {
          isFollowUp: followUpChanged,
          ...(newFollowUp ? { nextFollowUp: newFollowUp } : {}),
          ...(remarkText ? { remark: remarkText, channel } : {}),
        },
      });
    }

    const newAssigned = lead.assignedTo?.toString() || null;
    if (body.assignedTo !== undefined && newAssigned !== prevAssigned) {
      let assigneeName = "Unassigned";
      if (newAssigned) {
        const assignee = await User.findById(newAssigned).select("name").lean();
        assigneeName = assignee?.name || "Team Member";
        await createNotifications({
          recipientIds: [newAssigned],
          actorId: authUser.id,
          leadId: lead._id,
          type: "assignment",
          title: "Lead Assigned to You",
          message: `${authUser.name} assigned lead "${lead.name}" to you`,
        });
      }
      await Activity.create({
        lead: lead._id,
        user: authUser.id,
        type: "assignment",
        content: `Lead assigned to ${assigneeName}`,
        meta: { fromAssignee: prevAssigned, toAssignee: newAssigned },
      });
    }

    const updated = await Lead.findById(lead._id)
      .populate("assignedTo", "name email role avatarColor")
      .lean();

    return NextResponse.json({
      lead: {
        ...updated,
        id: updated._id.toString(),
        assignedTo: updated.assignedTo
          ? {
              id: updated.assignedTo._id.toString(),
              name: updated.assignedTo.name,
              email: updated.assignedTo.email,
              role: updated.assignedTo.role,
              avatarColor: updated.assignedTo.avatarColor,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("PATCH lead error:", error);
    return NextResponse.json(
      { error: "Failed to update lead" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser || !hasRole(authUser.role, ["admin", "manager"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    await connectDB();
    const deleted = await Lead.findOneAndDelete({
      _id: id,
      workspaceId: authUser.workspaceId,
    });
    if (deleted) {
      await Activity.deleteMany({ lead: id });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE lead error:", error);
    return NextResponse.json(
      { error: "Failed to delete lead" },
      { status: 500 }
    );
  }
}
