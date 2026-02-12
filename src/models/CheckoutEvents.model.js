import mongoose from "mongoose";

const CheckoutEventSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    index: true
  },

  type: {
    type: String,
    required: true,
    index: true
  },

  payload: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  ip: String,
  userAgent: String,

  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }

}, {
  versionKey: false
});

export default mongoose.model(
  "CheckoutEvent",
  CheckoutEventSchema
);
