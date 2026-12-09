import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = (searchParams.get("email") || "").toLowerCase().trim();
    if (!email) {
      return NextResponse.json({ valid: false });
    }

    await connectDB();
    const user = await User.findOne({ email })
      .select("isActive isDemo demoExpiresAt")
      .lean();

    if (!user || !user.isActive) {
      return NextResponse.json({ valid: false });
    }

    if (
      user.isDemo &&
      user.demoExpiresAt &&
      new Date(user.demoExpiresAt).getTime() <= Date.now()
    ) {
      return NextResponse.json({ valid: false });
    }

    return NextResponse.json({ valid: true });
  } catch {
    return NextResponse.json({ valid: true });
  }
}
