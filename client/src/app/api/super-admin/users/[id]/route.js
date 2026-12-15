import crypto from "crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSuperAdmin } from "@/lib/superAdminAuth";
import User from "@/models/User";
import SubscriptionOrder from "@/models/SubscriptionOrder";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import Notification from "@/models/Notification";
import Integration from "@/models/Integration";

export async function GET(request, { params }) {
  try {
    const admin = await getSuperAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }
    await connectDB();

    const user = await User.findById(id).select("+visiblePassword").lean();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const subUserQuery = {
      _id: { $ne: user._id },
      $or: [{ workspaceId: id }, { createdBy: id }],
    };

    const subUsers = await User.find(subUserQuery)
      .select("+visiblePassword")
      .sort({ createdAt: -1 })
      .lean();

    const scopeUserIds = [user._id, ...subUsers.map((s) => s._id)];
    const leadScopeQuery = {
      $or: [
        { workspaceId: user._id },
        { assignedTo: { $in: scopeUserIds } },
        { createdBy: { $in: scopeUserIds } },
      ],
    };

    const [
      totalLeads,
      wonLeads,
      lostLeads,
      recentLeads,
      totalIntegrations,
    ] = await Promise.all([
      Lead.countDocuments(leadScopeQuery),
      Lead.countDocuments({ ...leadScopeQuery, status: "won" }),
      Lead.countDocuments({ ...leadScopeQuery, status: "lost" }),
      Lead.find(leadScopeQuery).sort({ createdAt: -1 }).limit(10).lean(),
      Integration.countDocuments({
        $or: [
          { workspaceId: user._id },
          { assignedTo: { $in: scopeUserIds } },
        ],
      }),
    ]);

    const userLeadIds = (
      await Lead.find(leadScopeQuery).select("_id").lean()
    ).map((l) => l._id);

    const totalActivities = await Activity.countDocuments({
      $or: [
        { performedBy: { $in: scopeUserIds } },
        ...(userLeadIds.length > 0 ? [{ lead: { $in: userLeadIds } }] : []),
      ],
    });

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        companyName: user.companyName || "",
        role: user.role,
        isActive: Boolean(user.isActive),
        isDemo: Boolean(user.isDemo),
        demoExpiresAt: user.demoExpiresAt
          ? new Date(user.demoExpiresAt).toISOString()
          : null,
        plan: user.plan || "free",
        billingCycle: user.billingCycle || "none",
        visiblePassword: user.visiblePassword || "",
        createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : null,
      },
      subUsers: subUsers.map((s) => ({
        id: s._id.toString(),
        name: s.name,
        email: s.email,
        role: s.role,
        department: s.department || "Sales",
        phone: s.phone || "",
        isActive: Boolean(s.isActive),
        visiblePassword: s.visiblePassword || "",
        createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : null,
      })),
      dashboard: {
        totalLeads,
        wonLeads,
        lostLeads,
        openLeads: Math.max(0, totalLeads - wonLeads - lostLeads),
        totalActivities,
        totalIntegrations,
        recentLeads: recentLeads.map((l) => ({
          id: l._id.toString(),
          leadCode: l.leadCode || "",
          name: l.name,
          email: l.email || "",
          phone: l.phone || "",
          status: l.status || "new",
          source: l.source || "Website",
          priority: l.priority || "medium",
          createdAt: l.createdAt ? new Date(l.createdAt).toISOString() : null,
        })),
      },
    });
  } catch (error) {
    console.error("Admin user GET error:", error);
    return NextResponse.json(
      { error: "Failed to load user details" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const admin = await getSuperAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    await connectDB();

    const user = await User.findById(id).select("+visiblePassword");
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (body.name !== undefined) user.name = body.name.trim();
    if (body.email !== undefined) {
      const normalizedEmail = String(body.email).trim().toLowerCase();
      if (!normalizedEmail) {
        return NextResponse.json(
          { error: "Email cannot be empty" },
          { status: 400 }
        );
      }
      const existing = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existing) {
        return NextResponse.json(
          { error: "Email is already in use by another account" },
          { status: 409 }
        );
      }
      user.email = normalizedEmail;
    }
    if (body.phone !== undefined) user.phone = body.phone.trim();
    if (body.companyName !== undefined) user.companyName = body.companyName.trim();
    if (body.role !== undefined) user.role = body.role;

    if (body.isActive !== undefined) {
      user.isActive = Boolean(body.isActive);
      // If deactivating main user, also deactivate all sub-users in their workspace
      if (!user.isActive) {
        await User.updateMany(
          {
            _id: { $ne: user._id },
            $or: [{ workspaceId: id }, { createdBy: id }],
          },
          { $set: { isActive: false } }
        );
      }
    }

    if (body.extendDemoHours) {
      const hours = Number(body.extendDemoHours) || 2;
      const baseTime =
        user.demoExpiresAt && new Date(user.demoExpiresAt).getTime() > Date.now()
          ? new Date(user.demoExpiresAt).getTime()
          : Date.now();
      user.isDemo = true;
      user.isActive = true;
      user.demoExpiresAt = new Date(baseTime + hours * 60 * 60 * 1000);
    }

    if (body.expireDemoNow) {
      user.isActive = false;
      user.demoExpiresAt = new Date(Date.now() - 1000);
      await User.updateMany(
        {
          _id: { $ne: user._id },
          $or: [{ workspaceId: id }, { createdBy: id }],
        },
        { $set: { isActive: false } }
      );
    }

    if (body.plan !== undefined) {
      user.plan = body.plan;
      if (["starter", "growth", "enterprise"].includes(body.plan)) {
        user.isDemo = false;
        user.demoExpiresAt = null;
        user.isActive = true;
        user.billingCycle = body.billingCycle || "monthly";
        const days = user.billingCycle === "annual" ? 365 : 30;
        user.planExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      }
    }

    if (body.password !== undefined && String(body.password).trim() !== "") {
      const newPass = String(body.password).trim();
      if (newPass.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters" },
          { status: 400 }
        );
      }
      user.password = await bcrypt.hash(newPass, 10);
      user.visiblePassword = newPass;
    } else if (body.resetPassword) {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let code = "";
      for (let i = 0; i < 6; i++) {
        code += chars[crypto.randomInt(0, chars.length)];
      }
      const newPass = `Crm@${code}`;
      user.password = await bcrypt.hash(newPass, 10);
      user.visiblePassword = newPass;
    }

    await user.save();

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        email: user.email,
        isActive: user.isActive,
        isDemo: user.isDemo,
        demoExpiresAt: user.demoExpiresAt,
        plan: user.plan,
        visiblePassword: user.visiblePassword,
      },
    });
  } catch (error) {
    console.error("Admin user PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const admin = await getSuperAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }
    await connectDB();

    const targetUser = await User.findById(id).lean();
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const subUserQuery = {
      _id: { $ne: targetUser._id },
      $or: [{ workspaceId: id }, { createdBy: id }],
    };

    const subUsers = await User.find(subUserQuery).select("_id").lean();
    const allUserIds = [targetUser._id, ...subUsers.map((s) => s._id)];

    const leadIds = (
      await Lead.find({
        $or: [
          { workspaceId: targetUser._id },
          { assignedTo: { $in: allUserIds } },
          { createdBy: { $in: allUserIds } },
        ],
      })
        .select("_id")
        .lean()
    ).map((l) => l._id);

    await Promise.all([
      Activity.deleteMany({
        $or: [
          { workspaceId: targetUser._id },
          { performedBy: { $in: allUserIds } },
          ...(leadIds.length > 0 ? [{ lead: { $in: leadIds } }] : []),
        ],
      }),
      Notification.deleteMany({
        $or: [
          { workspaceId: targetUser._id },
          { recipient: { $in: allUserIds } },
        ],
      }),
      Lead.deleteMany({ _id: { $in: leadIds } }),
      Integration.deleteMany({
        $or: [
          { workspaceId: targetUser._id },
          { assignedTo: { $in: allUserIds } },
        ],
      }),
      SubscriptionOrder.deleteMany({ user: { $in: allUserIds } }),
      User.deleteMany({ _id: { $in: allUserIds } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin user DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete user and associated data" },
      { status: 500 }
    );
  }
}
