import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import SubscriptionOrder from "@/models/SubscriptionOrder";
import { ensureDefaultSettings } from "@/lib/seed";

function generateDemoPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return `Demo@${code}`;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const name = (body.name || "").trim();
    const email = (body.email || "").toLowerCase().trim();
    const phone = (body.phone || "").trim();
    const companyName = (body.companyName || "").trim();
    const durationHours = 2;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Full name and email are required to book a demo." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing && !existing.isDemo) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please sign in or use a different email for a demo.",
        },
        { status: 409 }
      );
    }

    const plainPassword = generateDemoPassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    const demoExpiresAt = new Date(
      Date.now() + durationHours * 60 * 60 * 1000
    );

    let demoUser;
    if (existing && existing.isDemo) {
      existing.name = name;
      existing.phone = phone;
      existing.companyName = companyName;
      existing.password = hashedPassword;
      existing.visiblePassword = plainPassword;
      existing.role = "admin";
      existing.isActive = true;
      existing.isDemo = true;
      existing.demoExpiresAt = demoExpiresAt;
      existing.plan = "demo";
      demoUser = await existing.save();
    } else {
      demoUser = await User.create({
        name,
        email,
        phone,
        companyName,
        password: hashedPassword,
        visiblePassword: plainPassword,
        role: "admin",
        department: "Demo Workspace",
        isActive: true,
        isDemo: true,
        demoExpiresAt,
        plan: "demo",
        billingCycle: "none",
      });
    }

    await User.collection.updateOne(
      { _id: demoUser._id },
      { $set: { workspaceId: demoUser._id } }
    );
    await ensureDefaultSettings(demoUser._id, companyName);

    const transactionId = `DEMO_${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    await SubscriptionOrder.create({
      type: "demo",
      user: demoUser._id,
      customerName: name,
      email,
      phone,
      companyName,
      planId: "demo",
      planName: `Live Demo (${durationHours}h)`,
      billingCycle: "none",
      amount: 0,
      paymentMethod: "demo",
      paymentStatus: "demo_active",
      transactionId,
    });

    return NextResponse.json(
      {
        success: true,
        credentials: {
          email,
          password: plainPassword,
          durationHours,
          expiresAt: demoExpiresAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Demo booking error:", error);
    return NextResponse.json(
      { error: "Failed to provision demo account" },
      { status: 500 }
    );
  }
}
