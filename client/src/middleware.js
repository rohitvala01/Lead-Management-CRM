import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const PROTECTED_PATHS = [
  "/dashboard",
  "/leads",
  "/kanban",
  "/calendar",
  "/team",
  "/integrations",
  "/settings",
];

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }
    const adminToken = request.cookies.get("super_admin_token")?.value;
    if (!adminToken) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    try {
      const secret =
        process.env.ADMIN_JWT_SECRET ||
        process.env.JWT_SECRET ||
        "super-secret-admin-panel-jwt-key-2026";
      const { payload } = await jwtVerify(
        adminToken,
        new TextEncoder().encode(secret)
      );
      if (!payload?.isSuperAdmin) {
        return NextResponse.redirect(
          new URL("/admin/login", request.url)
        );
      }
      return NextResponse.next();
    } catch {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  const isProtected = PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = request.cookies.get("crm_token")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const secret =
      process.env.JWT_SECRET ||
      "super-secret-crm-jwt-key-change-in-production";
    await jwtVerify(token, new TextEncoder().encode(secret));
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/dashboard/:path*",
    "/leads/:path*",
    "/kanban/:path*",
    "/calendar/:path*",
    "/team/:path*",
    "/integrations/:path*",
    "/settings/:path*",
  ],
};
