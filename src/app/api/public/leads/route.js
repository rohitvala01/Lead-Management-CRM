import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import { ensureDefaultSettings } from "@/lib/seed";
import { pickRoundRobinAssignee } from "@/lib/roundRobin";
import { generateNextLeadCode } from "@/lib/leadCode";
import { createNotifications, getActiveAdminIds } from "@/lib/notify";

export async function GET() {
  try {
    const settings = await ensureDefaultSettings();
    return NextResponse.json({
      businessName: settings.businessName,
      industry: settings.industry,
      sources: settings.sources,
      customFields: settings.customFields,
    });
  } catch (error) {
    console.error("GET public config error:", error);
    return NextResponse.json(
      { error: "Failed to load form config" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const settings = await ensureDefaultSettings();
    const defaultStatus = settings.statuses?.[0]?.id || "new";

    let assigneeId = null;
    if (settings.autoAssignRoundRobin) {
      assigneeId = await pickRoundRobinAssignee();
    }

    const leadCode = await generateNextLeadCode();

    const lead = await Lead.create({
      leadCode,
      name: body.name.trim(),
      email: body.email?.trim() || "",
      phone: body.phone?.trim() || "",
      company: body.company?.trim() || "",
      jobTitle: body.jobTitle?.trim() || "",
      status: defaultStatus,
      source: body.source || "Website",
      priority: "medium",
      assignedTo: assigneeId,
      customFields: body.customFields || {},
      notesSummary: body.notesSummary?.trim() || "",
    });

    await Activity.create({
      lead: lead._id,
      type: "created",
      content: `Lead captured via public form (${lead.source})`,
    });

    const adminIds = await getActiveAdminIds();
    await createNotifications({
      recipientIds: [...adminIds, assigneeId].filter(Boolean),
      leadId: lead._id,
      type: "new_lead",
      title: "New Public Lead",
      message: `New lead "${lead.name}" submitted via ${lead.source}`,
    });

    return NextResponse.json(
      {
        success: true,
        leadId: lead._id.toString(),
        message: "Thank you! Your inquiry has been received.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST public lead error:", error);
    return NextResponse.json(
      { error: "Failed to submit lead" },
      { status: 500 }
    );
  }
}
