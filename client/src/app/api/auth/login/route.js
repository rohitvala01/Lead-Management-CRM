import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, COOKIE_NAME } from "@/lib/auth";
import {
  ADMIN_COOKIE_NAME,
  getExpectedSuperAdminCredentials,
  signAdminToken,
} from "@/lib/superAdminAuth";
import { ensureDefaultSettings } from "@/lib/seed";

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const expectedSuperAdmin = getExpectedSuperAdminCredentials();
    if (
      email.toLowerCase().trim() === expectedSuperAdmin.email &&
      password === expectedSuperAdmin.password
    ) {
      const adminToken = await signAdminToken({
        isSuperAdmin: true,
        email: expectedSuperAdmin.email,
        name: "Super Admin",
      });
      const response = NextResponse.json({
        superAdmin: true,
        redirectTo: "/admin",
      });
      response.cookies.set(ADMIN_COOKIE_NAME, adminToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return response;
    }

    await connectDB();
    await ensureDefaultSettings();

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
      "+password"
    );

    if (!user) {
      return NextResponse.json(
        { error: "Account does not exist. Please check your email or contact your administrator." },
        { status: 404 }
      );
    }

    if (
      user.isDemo &&
      user.demoExpiresAt &&
      new Date(user.demoExpiresAt).getTime() <= Date.now()
    ) {
      if (user.isActive) {
        user.isActive = false;
        await user.save();
      }
      return NextResponse.json(
        {
          error:
            "Your demo account has expired and was automatically turned off. Purchase a plan on the landing page to continue.",
          demoExpired: true,
        },
        { status: 403 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        {
          error: user.isDemo
            ? "Your demo account has expired. Please choose a plan to get full access."
            : "Your account has been deactivated. Contact your admin.",
          demoExpired: Boolean(user.isDemo),
        },
        { status: 403 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const token = await signToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const response = NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        avatarColor: user.avatarColor,
        companyName: user.companyName || "",
      },
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
