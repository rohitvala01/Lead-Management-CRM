import { NextResponse } from "next/server";
import { getAuthUser, hasRole } from "@/lib/auth";
import { ensureDefaultSettings } from "@/lib/seed";

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const settings = await ensureDefaultSettings(
      authUser.workspaceId,
      authUser.companyName
    );
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET settings error:", error);
    return NextResponse.json(
      { error: "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasRole(authUser.role, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const settings = await ensureDefaultSettings(
      authUser.workspaceId,
      authUser.companyName
    );

    if (body.businessName !== undefined)
      settings.businessName = body.businessName.trim();
    if (body.industry !== undefined) settings.industry = body.industry.trim();
    if (body.autoAssignRoundRobin !== undefined)
      settings.autoAssignRoundRobin = Boolean(body.autoAssignRoundRobin);
    if (Array.isArray(body.statuses)) {
      settings.statuses = body.statuses.map((s, idx) => ({
        id: s.id,
        label: s.label,
        color: s.color || "#6366f1",
        order: idx,
        category: s.category || "open",
      }));
    }
    if (Array.isArray(body.sources)) {
      settings.sources = body.sources.filter(Boolean);
    }
    if (Array.isArray(body.customFields)) {
      settings.customFields = body.customFields;
    }

    await settings.save();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("PUT settings error:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
