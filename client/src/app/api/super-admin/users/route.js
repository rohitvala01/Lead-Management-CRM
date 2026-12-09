import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSuperAdmin } from "@/lib/superAdminAuth";
import User from "@/models/User";
import SubscriptionOrder from "@/models/SubscriptionOrder";

const PLAN_PRICES = {
  starter: { name: "Starter", monthly: 19, annual: 180 },
  growth: { name: "Growth", monthly: 49, annual: 468 },
  enterprise: { name: "Enterprise", monthly: 99, annual: 948 },
};

function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return `Crm@${code}`;
}

export async function POST(request) {
  try {
    const admin = await getSuperAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const name = (body.name || "").trim();
    const email = (body.email || "").toLowerCase().trim();
    const phone = (body.phone || "").trim();
    const companyName = (body.companyName || "").trim();
    const role = ["admin", "manager", "agent", "viewer"].includes(body.role)
      ? body.role
      : "admin";
    const plan = ["free", "demo", "starter", "growth", "enterprise"].includes(
      body.plan
    )
      ? body.plan
      : "free";
    const billingCycle =
      body.billingCycle === "annual" ? "annual" : "monthly";
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
    const plainPassword = (body.password || "").trim() || generatePassword();

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    const isDemo = plan === "demo";
    const isPaid = ["starter", "growth", "enterprise"].includes(plan);
    const demoExpiresAt = isDemo
      ? new Date(Date.now() + 2 * 60 * 60 * 1000)
      : null;
    const planExpiresAt = isPaid
      ? new Date(
          Date.now() +
            (billingCycle === "annual" ? 365 : 30) * 24 * 60 * 60 * 1000
        )
      : null;

    const user = await User.create({
      name,
      email,
      phone,
      companyName,
      password: hashedPassword,
      visiblePassword: plainPassword,
      role,
      department: "Management",
      isActive,
      isDemo,
      demoExpiresAt,
      plan,
      billingCycle: isPaid ? billingCycle : "none",
      planExpiresAt,
    });

    await User.collection.updateOne(
      { _id: user._id },
      { $set: { workspaceId: user._id } }
    );

    if (isDemo || isPaid) {
      const txnPrefix = isDemo ? "DEMO" : "ADM";
      const transactionId = `${txnPrefix}_${crypto
        .randomBytes(5)
        .toString("hex")
        .toUpperCase()}`;
      const planMeta = PLAN_PRICES[plan];
      await SubscriptionOrder.create({
        type: isDemo ? "demo" : "purchase",
        user: user._id,
        customerName: name,
        email,
        phone,
        companyName,
        planId: plan,
        planName: isDemo ? "Live Demo (2h)" : planMeta.name,
        billingCycle: isPaid ? billingCycle : "none",
        amount: isPaid ? planMeta[billingCycle] : 0,
        currency: "USD",
        paymentMethod: isDemo ? "demo" : "manual_admin",
        paymentStatus: isDemo ? "demo_active" : "paid",
        transactionId,
      });
    }

    return NextResponse.json(
      {
        success: true,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          visiblePassword: plainPassword,
          plan: user.plan,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin create user error:", error);
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}
