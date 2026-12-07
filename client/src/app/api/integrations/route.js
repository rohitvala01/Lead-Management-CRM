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
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      integrations: integrations.map((item) => ({
        ...item,
        id: item._id.toString(),
        assignedTo: item.assignedTo
          ? {
              id: item.assignedTo._id.toString(),
              name: item.assignedTo.name,
              role: item.assignedTo.role,
            }
          : null,
      })),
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
          .lean();

        return NextResponse.json({
          integration: {
            ...populatedExisting,
            id: populatedExisting._id.toString(),
            assignedTo: populatedExisting.assignedTo
              ? {
                  id: populatedExisting.assignedTo._id.toString(),
                  name: populatedExisting.assignedTo.name,
                  role: populatedExisting.assignedTo.role,
                }
              : null,
          },
        });
      }
    }

    const integration = await Integration.create({
      name: body.name.trim(),
      platform,
      source: body.source?.trim() || "Website",
      apiKey: generateApiKey(),
      verifyToken: generateVerifyToken(),
      config: body.config && typeof body.config === "object" ? body.config : {},
      isConnected: Boolean(body.isConnected),
      defaultStatus: body.defaultStatus || "new",
      assignedTo: body.assignedTo || null,
      workspaceId: authUser.workspaceId,
      isActive: true,
    });

    await Integration.collection.updateOne(
      { _id: integration._id },
      { $set: { workspaceId: new mongoose.Types.ObjectId(authUser.workspaceId) } }
    );

    const populated = await Integration.findById(integration._id)
      .populate("assignedTo", "name email role")
      .lean();

    return NextResponse.json(
      {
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
        },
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
