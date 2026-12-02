import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, COOKIE_NAME } from "@/lib/auth";
import { ensureDefaultSettings } from "@/lib/seed";

export async function POST(request) {
  try {
    const { name, email, password, businessName, industry } =
      await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    await connectDB();
    const userCount = await User.countDocuments();

    // Only allow self-registration for initial workspace Admin setup
    if (userCount > 0) {
      return NextResponse.json(
        {
          error:
            "Workspace already initialized. Please ask your Admin to create your account.",
        },
        { status: 403 }
      );
    }

    const settings = await ensureDefaultSettings();
    if (businessName || industry) {
      if (businessName) settings.businessName = businessName.trim();
      if (industry) settings.industry = industry.trim();
      await settings.save();
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      visiblePassword: password,
      role: "admin",
      department: "Management",
      avatarColor: "#4f46e5",
    });

    const token = await signToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const response = NextResponse.json(
      {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
          avatarColor: user.avatarColor,
        },
      },
      { status: 201 }
    );

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
