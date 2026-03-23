import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, index: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true, trim: true, index: true },
    description: { type: String, default: "", trim: true },
    type: {
      type: String,
      enum: ["expense", "income"],
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ date: -1, category: 1 });

export const Transaction = mongoose.model("Transaction", transactionSchema);
