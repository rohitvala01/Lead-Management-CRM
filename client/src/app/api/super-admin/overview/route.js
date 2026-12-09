import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSuperAdmin } from "@/lib/superAdminAuth";
import User from "@/models/User";
import SubscriptionOrder from "@/models/SubscriptionOrder";

export async function GET() {
  try {
    const admin = await getSuperAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    // Auto-sync any expired demo users in DB so status is always accurate
    const now = new Date();
    await User.updateMany(
      { isDemo: true, isActive: true, demoExpiresAt: { $lte: now } },
      { $set: { isActive: false } }
    );

    const [allUsers, orders] = await Promise.all([
      User.find().select("+visiblePassword").sort({ createdAt: -1 }).lean(),
      SubscriptionOrder.find()
        .populate("user", "isActive isDemo demoExpiresAt plan visiblePassword")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    // Count sub-users per parent user, and only show top-level main users in All Users table
    const subCountByParent = {};
    const adminByCompany = {};
    for (const u of allUsers) {
      if (!u.createdBy && u.role === "admin" && u.companyName) {
        adminByCompany[u.companyName] = u._id.toString();
      }
    }
    for (const u of allUsers) {
      if (u.createdBy) {
        const pid = u.createdBy.toString();
        subCountByParent[pid] = (subCountByParent[pid] || 0) + 1;
      } else if (u.role !== "admin" && u.companyName && adminByCompany[u.companyName]) {
        const pid = adminByCompany[u.companyName];
        subCountByParent[pid] = (subCountByParent[pid] || 0) + 1;
      }
    }

    const mainUsers = allUsers.filter(
      (u) => !u.createdBy && u.role === "admin" && !u.isDemo
    );

    const formattedUsers = mainUsers.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      phone: u.phone || "",
      companyName: u.companyName || "",
      role: u.role,
      isActive: Boolean(u.isActive),
      isDemo: Boolean(u.isDemo),
      demoExpiresAt: u.demoExpiresAt ? new Date(u.demoExpiresAt).toISOString() : null,
      plan: u.plan || "free",
      billingCycle: u.billingCycle || "none",
      planExpiresAt: u.planExpiresAt ? new Date(u.planExpiresAt).toISOString() : null,
      visiblePassword: u.visiblePassword || "",
      subUsersCount: subCountByParent[u._id.toString()] || 0,
      createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
    }));

    const formattedOrders = orders.map((o) => ({
      id: o._id.toString(),
      type: o.type,
      userId: o.user?._id ? o.user._id.toString() : null,
      customerName: o.customerName,
      email: o.email,
      phone: o.phone || "",
      companyName: o.companyName || "",
      planId: o.planId,
      planName: o.planName,
      billingCycle: o.billingCycle,
      amount: o.amount || 0,
      currency: o.currency || "USD",
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      transactionId: o.transactionId,
      userActive: o.user ? Boolean(o.user.isActive) : false,
      userIsDemo: o.user ? Boolean(o.user.isDemo) : false,
      demoExpiresAt: o.user?.demoExpiresAt
        ? new Date(o.user.demoExpiresAt).toISOString()
        : null,
      userPlan: o.user?.plan || o.planId,
      createdAt: o.createdAt ? new Date(o.createdAt).toISOString() : null,
    }));

    const paidOrders = formattedOrders.filter((o) => o.type === "purchase");
    const demoOrders = formattedOrders.filter((o) => o.type === "demo");
    const totalRevenue = paidOrders.reduce((sum, o) => sum + (o.amount || 0), 0);
    const activeDemos = allUsers.filter((u) => u.isDemo && u.isActive).length;
    const expiredDemos = allUsers.filter((u) => u.isDemo && !u.isActive).length;
    const paidUsers = formattedUsers.filter(
      (u) => !u.isDemo && ["starter", "growth", "enterprise"].includes(u.plan)
    ).length;

    return NextResponse.json({
      stats: {
        totalUsers: formattedUsers.length,
        paidUsers,
        activeDemos,
        expiredDemos,
        totalRevenue,
        totalPayments: paidOrders.length,
        totalDemoEnquiries: demoOrders.length,
      },
      users: formattedUsers,
      orders: formattedOrders,
    });
  } catch (error) {
    console.error("Overview GET error:", error);
    return NextResponse.json(
      { error: "Failed to load admin overview" },
      { status: 500 }
    );
  }
}
