import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import SubscriptionOrder from "@/models/SubscriptionOrder";
import { ensureDefaultSettings } from "@/lib/seed";
import { getPlanQuote } from "@/lib/pricingPlans";

function generateAccountPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return `Crm#${code}`;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const name = (body.name || "").trim();
    const email = (body.email || "").toLowerCase().trim();
    const phone = (body.phone || "").trim();
    const companyName = (body.companyName || "").trim();
    const planId = (body.planId || "").trim();
    const billingCycle = body.billingCycle === "annual" ? "annual" : "monthly";
    const paymentMethod = ["card", "upi", "netbanking"].includes(
      body.paymentMethod
    )
      ? body.paymentMethod
      : "card";

    if (!name || !email) {
      return NextResponse.json(
        { error: "Full name and email are required." },
        { status: 400 }
      );
    }

    const quote = getPlanQuote(planId, billingCycle);
    if (!quote) {
      return NextResponse.json(
        { error: "Invalid subscription plan selected." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing && !existing.isDemo && existing.plan !== "free") {
      return NextResponse.json(
        {
          error:
            "This email already has an active CRM account. Please sign in at /login or use a different email.",
        },
        { status: 409 }
      );
    }

    const plainPassword = generateAccountPassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    const days = billingCycle === "annual" ? 365 : 30;
    const planExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    let user;
    if (existing) {
      existing.name = name;
      existing.phone = phone;
      existing.companyName = companyName || existing.companyName;
      existing.password = hashedPassword;
      existing.visiblePassword = plainPassword;
      existing.role = "admin";
      existing.isActive = true;
      existing.isDemo = false;
      existing.demoExpiresAt = null;
      existing.plan = quote.plan.id;
      existing.billingCycle = quote.billingCycle;
      existing.planExpiresAt = planExpiresAt;
      user = await existing.save();
    } else {
      user = await User.create({
        name,
        email,
        phone,
        companyName,
        password: hashedPassword,
        visiblePassword: plainPassword,
        role: "admin",
        department: "Management",
        isActive: true,
        isDemo: false,
        demoExpiresAt: null,
        plan: quote.plan.id,
        billingCycle: quote.billingCycle,
        planExpiresAt,
      });
    }

    await User.collection.updateOne(
      { _id: user._id },
      { $set: { workspaceId: user._id } }
    );
    await ensureDefaultSettings(user._id, companyName || user.companyName);

    const transactionId = `TXN_${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    await SubscriptionOrder.create({
      type: "purchase",
      user: user._id,
      customerName: name,
      email,
      phone,
      companyName,
      planId: quote.plan.id,
      planName: quote.plan.name,
      billingCycle: quote.billingCycle,
      amount: quote.totalAmount,
      currency: "USD",
      paymentMethod,
      paymentStatus: "paid",
      transactionId,
    });

    return NextResponse.json(
      {
        success: true,
        order: {
          transactionId,
          planId: quote.plan.id,
          planName: quote.plan.name,
          billingCycle: quote.billingCycle,
          amount: quote.totalAmount,
          currency: "USD",
          paidAt: new Date().toISOString(),
        },
        credentials: {
          email,
          password: plainPassword,
          loginUrl: `/login?email=${encodeURIComponent(email)}`,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Payment processing failed. Please try again." },
      { status: 500 }
    );
  }
}
