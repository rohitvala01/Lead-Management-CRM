import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { getAuthUser, hasRole } from "@/lib/auth";

export async function PATCH(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }
    const isSelf = authUser.id === id;

    if (!isSelf && !hasRole(authUser.role, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    await connectDB();

    const user = isSelf
      ? await User.findById(id)
      : await User.findOne({
          _id: id,
          $or: [
            { workspaceId: authUser.workspaceId },
            { _id: authUser.workspaceId },
            { createdBy: authUser.workspaceId },
          ],
        });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (body.name !== undefined) user.name = body.name.trim();
    if (body.phone !== undefined) user.phone = body.phone.trim();
    if (body.department !== undefined) user.department = body.department.trim();

    if (hasRole(authUser.role, ["admin"])) {
      if (body.email !== undefined && body.email.trim()) {
        user.email = body.email.toLowerCase().trim();
      }
      if (body.role !== undefined && !isSelf) user.role = body.role;
      if (body.isActive !== undefined && !isSelf) user.isActive = body.isActive;
    }

    if (body.password && body.password.length >= 6) {
      user.password = await bcrypt.hash(body.password, 10);
      user.visiblePassword = body.password;
    }

    await user.save();

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        isActive: user.isActive,
        avatarColor: user.avatarColor,
        ...(hasRole(authUser.role, ["admin"])
          ? { visiblePassword: user.visiblePassword || "" }
          : {}),
      },
    });
  } catch (error) {
    console.error("PATCH user error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser || !hasRole(authUser.role, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }
    if (authUser.id === id) {
      return NextResponse.json(
        { error: "You cannot delete your own account" },
        { status: 400 }
      );
    }

    await connectDB();
    const deleted = await User.findOneAndDelete({
      _id: id,
      $or: [
        { workspaceId: authUser.workspaceId },
        { createdBy: authUser.workspaceId },
      ],
    });
    if (!deleted) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE user error:", error);
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    );
  }
}
