import mongoose from "mongoose";

const LeadSchema = new mongoose.Schema(
  {
    leadCode: { type: String, default: "" },
    name: { type: String, required: true },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    company: { type: String, default: "" },
    status: { type: String, default: "new" },
    source: { type: String, default: "Website" },
    priority: { type: String, default: "medium" },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Lead || mongoose.model("Lead", LeadSchema);
