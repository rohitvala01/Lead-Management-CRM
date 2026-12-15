import crypto from "crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Integration from "@/models/Integration";
import { getAuthUser, hasRole } from "@/lib/auth";

function generateApiKey() {
  return `crm_live_${crypto.randomBytes(20).toString("hex")}`;
}

function generateVerifyToken() {
  return `crm_vrf_${crypto.randomBytes(14).toString("hex")}`;
}

function serializeIntegration(item) {
  return {
    ...item,
    id: item._id.toString(),
    assignedTo: item.assignedTo
      ? {
          id: item.assignedTo._id.toString(),
          name: item.assignedTo.name,
          role: item.assignedTo.role,
        }
      : null,
    assignedUsers: Array.isArray(item.assignedUsers)
      ? item.assignedUsers
          .filter(Boolean)
          .map((u) => ({
            id: u._id ? u._id.toString() : u.toString(),
            name: u.name || "",
            role: u.role || "",
          }))
      : [],
  };
}

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasRole(authUser.role, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await connectDB();
    const integrations = await Integration.find({
      workspaceId: authUser.workspaceId,
    })
      .populate("assignedTo", "name email role")
      .populate("assignedUsers", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      integrations: integrations.map(serializeIntegration),
    });
  } catch (error) {
    console.error("GET integrations error:", error);
    return NextResponse.json(
      { error: "Failed to load integrations" },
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
    if (!hasRole(authUser.role, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json(
        { error: "Integration name is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const platform = body.platform?.trim() || "custom";

    if (platform !== "custom") {
      const existing = await Integration.findOne({
        platform,
        workspaceId: authUser.workspaceId,
      });
      if (existing) {
        existing.name = body.name.trim();
        existing.source = body.source?.trim() || existing.source;
        existing.defaultStatus = body.defaultStatus || existing.defaultStatus;
        existing.assignedTo =
          body.assignedTo !== undefined ? body.assignedTo || null : existing.assignedTo;
        if (Array.isArray(body.assignedUsers)) {
          existing.assignedUsers = body.assignedUsers.filter(Boolean);
          if (existing.assignedUsers.length === 1) {
            existing.assignedTo = existing.assignedUsers[0];
          } else if (existing.assignedUsers.length > 1) {
            existing.assignedTo = null;
          }
        }
        if (body.config && typeof body.config === "object") {
          existing.config = { ...(existing.config || {}), ...body.config };
        }
        if (body.isConnected !== undefined) {
          existing.isConnected = Boolean(body.isConnected);
        }
        if (!existing.verifyToken) {
          existing.verifyToken = generateVerifyToken();
        }
        existing.isActive =
          body.isActive !== undefined ? Boolean(body.isActive) : true;
        await existing.save();

        const populatedExisting = await Integration.findById(existing._id)
          .populate("assignedTo", "name email role")
          .populate("assignedUsers", "name email role")
          .lean();

        return NextResponse.json({
          integration: serializeIntegration(populatedExisting),
        });
      }
    }

    const assignedUsersList = Array.isArray(body.assignedUsers)
      ? body.assignedUsers.filter(Boolean)
      : [];

    const integration = await Integration.create({
      name: body.name.trim(),
      platform,
      source: body.source?.trim() || "Website",
      apiKey: generateApiKey(),
      verifyToken: generateVerifyToken(),
      config: body.config && typeof body.config === "object" ? body.config : {},
      isConnected: Boolean(body.isConnected),
      defaultStatus: body.defaultStatus || "new",
      assignedTo:
        assignedUsersList.length === 1
          ? assignedUsersList[0]
          : body.assignedTo || null,
      assignedUsers: assignedUsersList,
      workspaceId: authUser.workspaceId,
      isActive: true,
    });

    await Integration.collection.updateOne(
      { _id: integration._id },
      { $set: { workspaceId: new mongoose.Types.ObjectId(authUser.workspaceId) } }
    );

    const populated = await Integration.findById(integration._id)
      .populate("assignedTo", "name email role")
      .populate("assignedUsers", "name email role")
      .lean();

    return NextResponse.json(
      {
        integration: serializeIntegration(populated),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST integration error:", error);
    return NextResponse.json(
      { error: "Failed to create integration" },
      { status: 500 }
    );
  }
}
