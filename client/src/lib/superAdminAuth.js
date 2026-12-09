import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "super_admin_token";

export function getSuperAdminSecretKey() {
  const secret =
    process.env.ADMIN_JWT_SECRET ||
    process.env.JWT_SECRET ||
    "super-secret-admin-panel-jwt-key-2026";
  return new TextEncoder().encode(secret);
}

export function getExpectedSuperAdminCredentials() {
  return {
    email: (process.env.SUPER_ADMIN_EMAIL || "admin@zokep.com")
      .toLowerCase()
      .trim(),
    password: process.env.SUPER_ADMIN_PASSWORD || "Admin@123",
  };
}

export async function signAdminToken(payload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSuperAdminSecretKey());
}

export async function verifyAdminToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSuperAdminSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function getSuperAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifyAdminToken(token);
  if (!payload?.isSuperAdmin) return null;
  return { email: payload.email, name: payload.name || "Super Admin" };
}
