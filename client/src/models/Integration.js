import mongoose from "mongoose";

const IntegrationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Integration name is required"],
      trim: true,
    },
    platform: {
      type: String,
      trim: true,
      default: "custom",
      index: true,
    },
    source: {
      type: String,
      required: [true, "Lead source is required"],
      trim: true,
      default: "Website",
    },
    apiKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    verifyToken: {
      type: String,
      default: "",
    },
    config: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isConnected: {
      type: Boolean,
      default: false,
    },
    defaultStatus: {
      type: String,
      default: "new",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedUsers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    leadsCount: {
      type: Number,
      default: 0,
    },
    lastLeadAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Integration ||
  mongoose.model("Integration", IntegrationSchema);
