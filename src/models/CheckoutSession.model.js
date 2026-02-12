import mongoose from "mongoose";

const CheckoutSessionSchema = new mongoose.Schema({

  sessionId: {
    type: String,
    unique: true,
    index: true
  },

  firstSeen: Date,
  lastSeen: Date,

  cartCount: Number,
  cartValue: Number,

  paymentMethod: String,

  completed: {
    type: Boolean,
    default: false
  },

  abandoned: {
    type: Boolean,
    default: false
  }

}, {
  versionKey: false
});

export default mongoose.model(
  "CheckoutSession",
  CheckoutSessionSchema
);
