import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  {
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead" },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    type: { type: String, default: "note" },
    content: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Activity || mongoose.model("Activity", ActivitySchema);
