import { NextResponse } from "next/server";
import {
  signAdminToken,
  ADMIN_COOKIE_NAME,
  getExpectedSuperAdminCredentials,
} from "@/lib/superAdminAuth";

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const expected = getExpectedSuperAdminCredentials();

    if (
      (email || "").toLowerCase().trim() !== expected.email ||
      password !== expected.password
    ) {
      return NextResponse.json(
        { error: "Invalid Super Admin credentials" },
        { status: 401 }
      );
    }

    const token = await signAdminToken({
      isSuperAdmin: true,
      email: expected.email,
      name: "Super Admin",
    });

    const response = NextResponse.json({
      success: true,
      admin: { email: expected.email, name: "Super Admin" },
      redirectTo: "/admin",
    });

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
