import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Integration from "@/models/Integration";
import { getAuthUser, hasRole } from "@/lib/auth";

export async function PATCH(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser || !hasRole(authUser.role, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    await connectDB();

    const integration = await Integration.findOne({
      _id: id,
      workspaceId: authUser.workspaceId,
    });
    if (!integration) {
      return NextResponse.json(
        { error: "Integration not found" },
        { status: 404 }
      );
    }

    if (body.name !== undefined) integration.name = body.name.trim();
    if (body.platform !== undefined) integration.platform = body.platform.trim();
    if (body.source !== undefined) integration.source = body.source.trim();
    if (body.defaultStatus !== undefined)
      integration.defaultStatus = body.defaultStatus;
    if (body.assignedTo !== undefined)
      integration.assignedTo = body.assignedTo || null;
    if (Array.isArray(body.assignedUsers)) {
      integration.assignedUsers = body.assignedUsers.filter(Boolean);
      if (integration.assignedUsers.length === 1) {
        integration.assignedTo = integration.assignedUsers[0];
      } else if (integration.assignedUsers.length > 1) {
        integration.assignedTo = null;
      }
    }
    if (body.isActive !== undefined)
      integration.isActive = Boolean(body.isActive);
    if (body.isConnected !== undefined)
      integration.isConnected = Boolean(body.isConnected);
    if (body.config !== undefined && typeof body.config === "object") {
      integration.config = { ...(integration.config || {}), ...body.config };
      integration.markModified("config");
    }
    if (body.regenerateKey) {
      integration.apiKey = `crm_live_${crypto.randomBytes(20).toString("hex")}`;
    }
    if (body.regenerateVerifyToken) {
      integration.verifyToken = `crm_vrf_${crypto.randomBytes(14).toString("hex")}`;
    }

    await integration.save();

    const populated = await Integration.findById(id)
      .populate("assignedTo", "name email role")
      .populate("assignedUsers", "name email role")
      .lean();

    return NextResponse.json({
      integration: {
        ...populated,
        id: populated._id.toString(),
        assignedTo: populated.assignedTo
          ? {
              id: populated.assignedTo._id.toString(),
              name: populated.assignedTo.name,
              role: populated.assignedTo.role,
            }
          : null,
        assignedUsers: Array.isArray(populated.assignedUsers)
          ? populated.assignedUsers
              .filter(Boolean)
              .map((u) => ({
                id: u._id ? u._id.toString() : u.toString(),
                name: u.name || "",
                role: u.role || "",
              }))
          : [],
      },
    });
  } catch (error) {
    console.error("PATCH integration error:", error);
    return NextResponse.json(
      { error: "Failed to update integration" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser || !hasRole(authUser.role, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    await connectDB();
    await Integration.findOneAndDelete({
      _id: id,
      workspaceId: authUser.workspaceId,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE integration error:", error);
    return NextResponse.json(
      { error: "Failed to delete integration" },
      { status: 500 }
    );
  }
}
