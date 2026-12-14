import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { getAuthUser, hasRole } from "@/lib/auth";

const AVATAR_COLORS = [
  "#4f46e5",
  "#0891b2",
  "#059669",
  "#d97706",
  "#dc2626",
  "#9333ea",
  "#2563eb",
];

export async function GET(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";

    const workspaceFilter = {
      $or: [
        { workspaceId: authUser.workspaceId },
        { _id: authUser.workspaceId },
        { createdBy: authUser.workspaceId },
      ],
    };
    const query = activeOnly
      ? { ...workspaceFilter, isActive: true }
      : workspaceFilter;
    const isAdmin = authUser.role === "admin";
    const users = await User.find(query)
      .select(isAdmin ? "-password +visiblePassword" : "-password")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      users: users.map((u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role,
        phone: u.phone || "",
        department: u.department || "Sales",
        isActive: u.isActive,
        avatarColor: u.avatarColor || "#4f46e5",
        createdAt: u.createdAt,
        ...(isAdmin ? { visiblePassword: u.visiblePassword || "" } : {}),
      })),
    });
  } catch (error) {
    console.error("GET users error:", error);
    return NextResponse.json(
      { error: "Failed to load users" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasRole(authUser.role, ["admin", "manager"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { name, email, password, role, phone, department } =
      await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required" },
        { status: 400 }
      );
    }

    const targetRole = role || "agent";
    if (
      authUser.role === "manager" &&
      !["agent", "viewer"].includes(targetRole)
    ) {
      return NextResponse.json(
        { error: "Managers can only create Agent or Viewer accounts" },
        { status: 403 }
      );
    }

    await connectDB();
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const color =
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const isDemoWorkspace = Boolean(authUser.isDemo);
    const demoExpiresAt =
      isDemoWorkspace && authUser.demoExpiresAt
        ? new Date(authUser.demoExpiresAt)
        : null;

    const newUser = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      visiblePassword: password,
      role: targetRole,
      phone: phone?.trim() || "",
      department: department?.trim() || "Sales",
      avatarColor: color,
      companyName: authUser.companyName || "",
      createdBy: authUser.id,
      isDemo: isDemoWorkspace,
      demoExpiresAt,
    });

    // Ensure createdBy, workspaceId & companyName are persisted even if Mongoose model was hot-cached
    await User.collection.updateOne(
      { _id: newUser._id },
      {
        $set: {
          createdBy: new mongoose.Types.ObjectId(authUser.id),
          workspaceId: new mongoose.Types.ObjectId(authUser.workspaceId),
          companyName: authUser.companyName || "",
          isDemo: isDemoWorkspace,
          demoExpiresAt,
        },
      }
    );

    return NextResponse.json(
      {
        user: {
          id: newUser._id.toString(),
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          phone: newUser.phone,
          department: newUser.department,
          isActive: newUser.isActive,
          avatarColor: newUser.avatarColor,
          createdAt: newUser.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST users error:", error);
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}
