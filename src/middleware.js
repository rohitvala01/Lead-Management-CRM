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
    "/dashboard/:path*",
    "/leads/:path*",
    "/kanban/:path*",
    "/calendar/:path*",
    "/team/:path*",
    "/integrations/:path*",
    "/settings/:path*",
  ],
};
