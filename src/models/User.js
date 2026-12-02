import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      select: false,
    },
    visiblePassword: {
      type: String,
      default: "",
      select: false,
    },
    role: {
      type: String,
      enum: ["admin", "manager", "agent", "viewer"],
      default: "agent",
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    department: {
      type: String,
      default: "Sales",
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    avatarColor: {
      type: String,
      default: "#4f46e5",
    },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
