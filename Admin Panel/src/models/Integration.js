import mongoose from "mongoose";

const IntegrationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    platform: { type: String, default: "custom" },
    source: { type: String, default: "Website" },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    isActive: { type: Boolean, default: true },
    leadsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.Integration ||
  mongoose.model("Integration", IntegrationSchema);
