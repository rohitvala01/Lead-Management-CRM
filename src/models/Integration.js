import mongoose from "mongoose";

const IntegrationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Integration name is required"],
      trim: true,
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
    defaultStatus: {
      type: String,
      default: "new",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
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
