import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Integration from "@/models/Integration";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import { ensureDefaultSettings } from "@/lib/seed";
import { pickRoundRobinAssignee } from "@/lib/roundRobin";
import { generateNextLeadCode } from "@/lib/leadCode";
import { createNotifications, getActiveAdminIds } from "@/lib/notify";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const challenge = searchParams.get("hub.challenge");
  if (challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({
    ok: true,
    message: "ZOKEP Lead Webhook Endpoint Ready",
  });
}

export async function POST(request) {
  try {
    const { searchParams } = new URL(request.url);
    const headerKey = request.headers.get("x-api-key");
    const authHeader = request.headers.get("authorization");
    const bearerKey = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;
    const queryKey = searchParams.get("apiKey");

    const apiKey = (headerKey || bearerKey || queryKey || "").trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing API key (pass x-api-key header or ?apiKey=)" },
        { status: 401 }
      );
    }

    await connectDB();
    const integration = await Integration.findOne({ apiKey });
    if (!integration) {
      return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
    }
    if (!integration.isActive) {
      return NextResponse.json(
        { error: "This integration is currently paused" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const leadName = (
      body.name ||
      body.full_name ||
      body.fullName ||
      ""
    ).trim();

    if (!leadName) {
      return NextResponse.json(
        { error: "Lead name (name / full_name) is required" },
        { status: 400 }
      );
    }

    const wsId = integration.workspaceId || null;
    const settings = await ensureDefaultSettings(wsId);
    let assigneeId = null;
    if (
      Array.isArray(integration.assignedUsers) &&
      integration.assignedUsers.length > 0
    ) {
      assigneeId = await pickRoundRobinAssignee(wsId, integration.assignedUsers);
    } else if (integration.assignedTo) {
      assigneeId = integration.assignedTo;
    } else if (settings.autoAssignRoundRobin) {
      assigneeId = await pickRoundRobinAssignee(wsId);
    }

    const leadCode = await generateNextLeadCode(wsId);
    const lead = await Lead.create({
      leadCode,
      name: leadName,
      email: (body.email || "").trim(),
      phone: (body.phone || body.phone_number || body.mobile || "").trim(),
      company: (body.company || body.organization || "").trim(),
      jobTitle: (body.jobTitle || body.job_title || "").trim(),
      status:
        integration.defaultStatus || settings.statuses?.[0]?.id || "new",
      source: body.source?.trim() || integration.source || "Website",
      priority: ["low", "medium", "high", "urgent"].includes(body.priority)
        ? body.priority
        : "medium",
      assignedTo: assigneeId,
      workspaceId: wsId,
      customFields: body.customFields || {},
      notesSummary: (
        body.notesSummary ||
        body.notes ||
        body.message ||
        ""
      ).trim(),
    });

    await Activity.create({
      lead: lead._id,
      workspaceId: wsId,
      type: "created",
      content: `Lead received via "${integration.name}" (${lead.source})`,
    });

    integration.leadsCount = (integration.leadsCount || 0) + 1;
    integration.lastLeadAt = new Date();
    await integration.save();

    const adminIds = await getActiveAdminIds(wsId);
    await createNotifications({
      recipientIds: [...adminIds, assigneeId].filter(Boolean),
      leadId: lead._id,
      workspaceId: wsId,
      type: "new_lead",
      title: `New Lead via ${integration.name}`,
      message: `"${lead.name}" arrived from ${lead.source}`,
    });

    return NextResponse.json(
      {
        success: true,
        leadId: lead._id.toString(),
        leadCode: lead.leadCode,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Webhook lead ingestion error:", error);
    return NextResponse.json(
      { error: "Failed to ingest lead" },
      { status: 500 }
    );
  }
}
