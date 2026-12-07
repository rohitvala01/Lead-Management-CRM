import mongoose from "mongoose";

const SubscriptionOrderSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["demo", "purchase"],
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    companyName: {
      type: String,
      default: "",
      trim: true,
    },
    planId: {
      type: String,
      enum: ["demo", "starter", "growth", "enterprise"],
      required: true,
    },
    planName: {
      type: String,
      required: true,
    },
    billingCycle: {
      type: String,
      enum: ["none", "monthly", "annual"],
      default: "none",
    },
    amount: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: "USD",
    },
    paymentMethod: {
      type: String,
      default: "card",
    },
    paymentStatus: {
      type: String,
      enum: ["paid", "demo_active"],
      default: "paid",
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

export default mongoose.models.SubscriptionOrder ||
  mongoose.model("SubscriptionOrder", SubscriptionOrderSchema);
