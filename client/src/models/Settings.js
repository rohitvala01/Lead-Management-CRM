import mongoose from "mongoose";

const StatusSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    color: { type: String, default: "#6366f1" },
    order: { type: Number, default: 0 },
    category: {
      type: String,
      enum: ["open", "won", "lost"],
      default: "open",
    },
  },
  { _id: false }
);

const CustomFieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: {
      type: String,
      enum: ["text", "number", "select", "date"],
      default: "text",
    },
    options: [{ type: String }],
    required: { type: Boolean, default: false },
  },
  { _id: false }
);

const SettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "default",
      unique: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    businessName: {
      type: String,
      default: "Universal CRM",
      trim: true,
    },
    industry: {
      type: String,
      default: "General Business",
      trim: true,
    },
    autoAssignRoundRobin: {
      type: Boolean,
      default: false,
    },
    statuses: {
      type: [StatusSchema],
      default: [],
    },
    sources: {
      type: [String],
      default: [
        "Website",
        "WhatsApp",
        "LinkedIn",
        "Google Ads",
        "Referral",
        "Social Media",
        "Trade Show",
        "Cold Call",
        "Other",
      ],
    },
    customFields: {
      type: [CustomFieldSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.models.Settings ||
  mongoose.model("Settings", SettingsSchema);
