import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { getPlanQuote } from "@/lib/pricingPlans";

export async function POST(request) {
  try {
    const body = await request.json();
    const name = (body.name || "").trim();
    const email = (body.email || "").toLowerCase().trim();
    const planId = (body.planId || "").trim();
    const billingCycle = body.billingCycle === "annual" ? "annual" : "monthly";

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

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          error:
            "Razorpay is not configured yet. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment variables.",
        },
        { status: 500 }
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

    const currency = (process.env.RAZORPAY_CURRENCY || "USD").toUpperCase();
    const amountInSubunits = Math.round(quote.totalAmount * 100);
    const receipt = `zokep_${crypto.randomBytes(6).toString("hex")}`;
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInSubunits,
        currency,
        receipt,
        notes: {
          planId: quote.plan.id,
          planName: quote.plan.name,
          billingCycle: quote.billingCycle,
          email,
          customerName: name,
        },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok || !rzpData?.id) {
      return NextResponse.json(
        {
          error:
            rzpData?.error?.description ||
            "Could not initialize Razorpay order. Please check your Razorpay keys.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      orderId: rzpData.id,
      amount: rzpData.amount,
      currency: rzpData.currency,
      keyId,
    });
  } catch (error) {
    console.error("Razorpay order error:", error);
    return NextResponse.json(
      { error: "Could not start Razorpay checkout. Please try again." },
      { status: 500 }
    );
  }
}
