import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import { getAuthUser } from "@/lib/auth";
import { ensureDefaultSettings } from "@/lib/seed";

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const settings = await ensureDefaultSettings(
      authUser.workspaceId,
      authUser.companyName
    );
    const matchFilter =
      authUser.role !== "admin"
        ? { workspaceId: authUser.workspaceId, assignedTo: authUser.id }
        : { workspaceId: authUser.workspaceId };

    const leads = await Lead.find(matchFilter)
      .populate("assignedTo", "name role avatarColor")
      .lean();

    const wonIds = new Set(
      settings.statuses.filter((s) => s.category === "won").map((s) => s.id)
    );
    const lostIds = new Set(
      settings.statuses.filter((s) => s.category === "lost").map((s) => s.id)
    );

    const now = new Date();
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    let wonCount = 0;
    let activeCount = 0;
    let dueFollowUps = 0;

    const statusCounts = {};
    const sourceCounts = {};
    const agentStats = {};
    const upcomingFollowUps = [];

    for (const lead of leads) {
      statusCounts[lead.status] = (statusCounts[lead.status] || 0) + 1;
      const src = lead.source || "Other";
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;

      if (wonIds.has(lead.status)) {
        wonCount += 1;
      } else if (!lostIds.has(lead.status)) {
        activeCount += 1;
      }

      if (
        lead.nextFollowUp &&
        !wonIds.has(lead.status) &&
        !lostIds.has(lead.status)
      ) {
        const followDate = new Date(lead.nextFollowUp);
        if (followDate <= endOfToday) {
          dueFollowUps += 1;
        }
        if (followDate <= new Date(now.getTime() + 24 * 60 * 60 * 1000)) {
          const leadAssigneeId = lead.assignedTo?._id?.toString() || null;
          const isMyFollowUp =
            authUser.role === "admin"
              ? !leadAssigneeId || leadAssigneeId === authUser.id
              : leadAssigneeId === authUser.id;

          if (isMyFollowUp) {
            upcomingFollowUps.push({
              id: lead._id.toString(),
              leadCode: lead.leadCode || "",
              name: lead.name,
              company: lead.company || "",
              phone: lead.phone || "",
              status: lead.status,
              nextFollowUp: lead.nextFollowUp,
              isOverdue: followDate < now,
              isWithinOneHour: followDate >= now && followDate <= oneHourLater,
            });
          }
        }
      }

      if (lead.assignedTo) {
        const key = lead.assignedTo._id.toString();
        if (!agentStats[key]) {
          agentStats[key] = {
            id: key,
            name: lead.assignedTo.name,
            role: lead.assignedTo.role,
            avatarColor: lead.assignedTo.avatarColor,
            total: 0,
            won: 0,
          };
        }
        agentStats[key].total += 1;
        if (wonIds.has(lead.status)) {
          agentStats[key].won += 1;
        }
      }
    }

    const totalLeads = leads.length;
    const conversionRate =
      totalLeads > 0 ? Math.round((wonCount / totalLeads) * 100) : 0;

    return NextResponse.json({
      kpis: {
        totalLeads,
        wonCount,
        activeCount,
        conversionRate,
        dueFollowUps,
      },
      statusBreakdown: settings.statuses.map((s) => ({
        id: s.id,
        label: s.label,
        color: s.color,
        count: statusCounts[s.id] || 0,
      })),
      sourceBreakdown: Object.entries(sourceCounts)
        .map(([source, count]) => ({ source, count }))
        .sort((a, b) => b.count - a.count),
      agentPerformance: Object.values(agentStats).sort(
        (a, b) => b.won - a.won || b.total - a.total
      ),
      upcomingFollowUps: upcomingFollowUps.sort(
        (a, b) => new Date(a.nextFollowUp) - new Date(b.nextFollowUp)
      ),
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json(
      { error: "Failed to load analytics" },
      { status: 500 }
    );
  }
}
