import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { connectDB } from "./db";
import User from "@/models/User";

export const COOKIE_NAME = "crm_token";

const getSecretKey = () => {
  const secret =
    process.env.JWT_SECRET || "super-secret-crm-jwt-key-change-in-production";
  return new TextEncoder().encode(secret);
};

export async function signToken(payload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function getAuthUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.userId) return null;

  await connectDB();
  const user = await User.findById(payload.userId).lean();
  if (!user || !user.isActive) return null;

  // Auto-disable expired demo accounts
  if (
    user.isDemo &&
    user.demoExpiresAt &&
    new Date(user.demoExpiresAt).getTime() <= Date.now()
  ) {
    await User.updateOne({ _id: user._id }, { $set: { isActive: false } });
    return null;
  }

  const workspaceId = (
    user.workspaceId ||
    user.createdBy ||
    user._id
  ).toString();

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department || "Sales",
    phone: user.phone || "",
    avatarColor: user.avatarColor || "#4f46e5",
    companyName: user.companyName || "",
    isDemo: Boolean(user.isDemo),
    demoExpiresAt: user.demoExpiresAt ? new Date(user.demoExpiresAt).toISOString() : null,
    plan: user.plan || "free",
    workspaceId,
  };
}

export function hasRole(userRole, allowedRoles) {
  return allowedRoles.includes(userRole);
}

export const ROLE_LABELS = {
  admin: "Admin",
  manager: "Manager",
  agent: "Sales Agent",
  viewer: "Viewer",
};
