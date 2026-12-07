import mongoose from "mongoose";

const LeadSchema = new mongoose.Schema(
  {
    leadCode: {
      type: String,
      index: true,
      default: "",
    },
    name: {
      type: String,
      required: [true, "Lead name is required"],
      trim: true,
    },
    email: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    company: {
      type: String,
      default: "",
      trim: true,
    },
    jobTitle: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      default: "new",
      index: true,
    },
    source: {
      type: String,
      default: "Website",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    customFields: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    nextFollowUp: {
      type: Date,
      default: null,
    },
    lastContactedAt: {
      type: Date,
      default: null,
    },
    notesSummary: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

LeadSchema.index({ createdAt: -1 });
LeadSchema.index({ name: "text", email: "text", company: "text", phone: "text" });

export default mongoose.models.Lead || mongoose.model("Lead", LeadSchema);
