import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import { getAuthUser, hasRole } from "@/lib/auth";
import { ensureDefaultSettings } from "@/lib/seed";
import { pickRoundRobinAssignee } from "@/lib/roundRobin";
import { generateNextLeadCode } from "@/lib/leadCode";
import { createNotifications, getActiveAdminIds } from "@/lib/notify";

export async function GET(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const assignedTo = searchParams.get("assignedTo");
    const source = searchParams.get("source");
    const priority = searchParams.get("priority");
    const campaign = searchParams.get("campaign");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const search = searchParams.get("search");
    const dueOnly = searchParams.get("dueOnly") === "true";

    const query = { workspaceId: authUser.workspaceId };

    // Role-based scoping: Non-admin team members only see leads assigned to them
    if (authUser.role !== "admin") {
      query.assignedTo = authUser.id;
    } else if (assignedTo) {
      query.assignedTo = assignedTo === "unassigned" ? null : assignedTo;
    }

    if (status && status !== "all") query.status = status;
    if (source && source !== "all") query.source = source;
    if (priority && priority !== "all") query.priority = priority;

    if (dueOnly) {
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);
      query.nextFollowUp = { $ne: null, $lte: endOfToday };
    }

    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) {
        const start = new Date(dateFrom);
        if (!Number.isNaN(start.getTime())) {
          start.setHours(0, 0, 0, 0);
          query.createdAt.$gte = start;
        }
      }
      if (dateTo) {
        const end = new Date(dateTo);
        if (!Number.isNaN(end.getTime())) {
          end.setHours(23, 59, 59, 999);
          query.createdAt.$lte = end;
        }
      }
      if (Object.keys(query.createdAt).length === 0) {
        delete query.createdAt;
      }
    }

    const andConditions = [];
    if (campaign && campaign !== "all") {
      andConditions.push({
        $or: [
          { "customFields.metaCampaignName": campaign },
          { "customFields.metaFormName": campaign },
          { company: campaign },
        ],
      });
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      andConditions.push({
        $or: [
          { leadCode: regex },
          { name: regex },
          { email: regex },
          { phone: regex },
          { company: regex },
          { "customFields.metaCampaignName": regex },
          { "customFields.metaFormName": regex },
        ],
      });
    }

    if (andConditions.length === 1) {
      Object.assign(query, andConditions[0]);
    } else if (andConditions.length > 1) {
      query.$and = andConditions;
    }

    const leads = await Lead.find(query)
      .populate("assignedTo", "name email role avatarColor")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      leads: leads.map((l) => ({
        ...l,
        id: l._id.toString(),
        assignedTo: l.assignedTo
          ? {
              id: l.assignedTo._id.toString(),
              name: l.assignedTo.name,
              email: l.assignedTo.email,
              role: l.assignedTo.role,
              avatarColor: l.assignedTo.avatarColor,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error("GET leads error:", error);
    return NextResponse.json(
      { error: "Failed to load leads" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasRole(authUser.role, ["admin", "manager", "agent"])) {
      return NextResponse.json(
        { error: "Viewers cannot create leads" },
        { status: 403 }
      );
    }

    const body = await request.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json(
        { error: "Lead name is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const settings = await ensureDefaultSettings(
      authUser.workspaceId,
      authUser.companyName
    );

    let assigneeId = body.assignedTo || null;
    if (authUser.role !== "admin") {
      assigneeId = authUser.id;
    } else if (!assigneeId && settings.autoAssignRoundRobin) {
      assigneeId = await pickRoundRobinAssignee(authUser.workspaceId);
    }

    const defaultStatus = settings.statuses?.[0]?.id || "new";
    const leadCode = await generateNextLeadCode(authUser.workspaceId);

    const lead = await Lead.create({
      leadCode,
      name: body.name.trim(),
      email: body.email?.trim() || "",
      phone: body.phone?.trim() || "",
      company: body.company?.trim() || "",
      jobTitle: body.jobTitle?.trim() || "",
      status: body.status || defaultStatus,
      source: body.source || "Website",
      priority: body.priority || "medium",
      assignedTo: assigneeId,
      createdBy: authUser.id,
      workspaceId: authUser.workspaceId,
      tags: Array.isArray(body.tags) ? body.tags : [],
      customFields: body.customFields || {},
      nextFollowUp: body.nextFollowUp ? new Date(body.nextFollowUp) : null,
      notesSummary: body.notesSummary?.trim() || "",
    });

    // Ensure workspaceId is persisted even if Mongoose schema was hot-cached
    await Lead.collection.updateOne(
      { _id: lead._id },
      { $set: { workspaceId: new mongoose.Types.ObjectId(authUser.workspaceId) } }
    );

    await Activity.create({
      lead: lead._id,
      user: authUser.id,
      workspaceId: authUser.workspaceId,
      type: "created",
      content: `Lead created by ${authUser.name}`,
    });

    const adminIds = await getActiveAdminIds(authUser.workspaceId);
    await createNotifications({
      recipientIds: adminIds,
      actorId: authUser.id,
      leadId: lead._id,
      workspaceId: authUser.workspaceId,
      type: "new_lead",
      title: "New Lead Created",
      message: `${authUser.name} created lead "${lead.name}"`,
    });

    if (assigneeId && assigneeId.toString() !== authUser.id) {
      await createNotifications({
        recipientIds: [assigneeId],
        actorId: authUser.id,
        leadId: lead._id,
        workspaceId: authUser.workspaceId,
        type: "assignment",
        title: "Lead Assigned to You",
        message: `${authUser.name} assigned lead "${lead.name}" to you`,
      });
    }

    const populated = await Lead.findById(lead._id)
      .populate("assignedTo", "name email role avatarColor")
      .lean();

    return NextResponse.json(
      {
        lead: {
          ...populated,
          id: populated._id.toString(),
          assignedTo: populated.assignedTo
            ? {
                id: populated.assignedTo._id.toString(),
                name: populated.assignedTo.name,
                email: populated.assignedTo.email,
                role: populated.assignedTo.role,
                avatarColor: populated.assignedTo.avatarColor,
              }
            : null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST leads error:", error);
    return NextResponse.json(
      { error: "Failed to create lead" },
      { status: 500 }
    );
  }
}
