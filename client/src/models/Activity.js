import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
      index: true,
    },
    user: {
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
    type: {
      type: String,
      enum: [
        "note",
        "call",
        "email",
        "meeting",
        "status_change",
        "assignment",
        "created",
      ],
      default: "note",
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

ActivitySchema.index({ lead: 1, createdAt: -1 });

export default mongoose.models.Activity ||
  mongoose.model("Activity", ActivitySchema);
