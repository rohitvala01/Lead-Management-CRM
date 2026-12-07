import { NextResponse } from "next/server";
import { signAdminToken, ADMIN_COOKIE_NAME } from "@/lib/auth";

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const expectedEmail = (
      process.env.SUPER_ADMIN_EMAIL || "superadmin@universalcrm.com"
    )
      .toLowerCase()
      .trim();
    const expectedPassword =
      process.env.SUPER_ADMIN_PASSWORD || "SuperAdmin@2026";

    if (
      (email || "").toLowerCase().trim() !== expectedEmail ||
      password !== expectedPassword
    ) {
      return NextResponse.json(
        { error: "Invalid Super Admin credentials" },
        { status: 401 }
      );
    }

    const token = await signAdminToken({
      isSuperAdmin: true,
      email: expectedEmail,
      name: "Super Admin",
    });

    const response = NextResponse.json({
      success: true,
      admin: { email: expectedEmail, name: "Super Admin" },
    });

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Super admin login error:", error);
    return NextResponse.json(
      { error: "Failed to sign in" },
      { status: 500 }
    );
  }
}
