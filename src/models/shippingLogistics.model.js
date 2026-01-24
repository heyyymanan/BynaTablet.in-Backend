import mongoose from "mongoose";

const zoneSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    label: { type: String, required: true },
    multiplier: { type: Number, required: true },
    freeShippingMinOrderValue: { type: Number, default: null },
  },
  { _id: false }
);

const shippingLogicSchema = new mongoose.Schema(
  {
    name: { type: String, default: "default" },
    isActive: { type: Boolean, default: true },

    zones: { type: [zoneSchema], default: [] },

    weightPricing: {
      baseWeightKg: { type: Number, default: 0.5 },
      baseRate: { type: Number, default: 49 },
      stepWeightKg: { type: Number, default: 0.5 },
      stepRate: { type: Number, default: 15 },
      minShippingCharge: { type: Number, default: 29 },
      maxShippingCharge: { type: Number, default: 249 },
    },

    volumetricRule: {
      enabled: { type: Boolean, default: true },
      divisor: { type: Number, default: 5000 },
    },

    codFee: {
      enabled: { type: Boolean, default: true },
      type: { type: String, enum: ["flat", "percentage"], default: "flat" },
      flatAmount: { type: Number, default: 30 },
      percent: { type: Number, default: 0 },
      minFee: { type: Number, default: 25 },
      maxFee: { type: Number, default: 80 },
    },

    remoteOverrides: {
      enabled: { type: Boolean, default: true },
      pincodes: { type: [String], default: [] },
      extraFee: { type: Number, default: 50 },
    },

    serviceability: {
      blockedPincodes: { type: [String], default: [] },
      allowedPincodes: { type: [String], default: [] },
    },

    rounding: {
      roundUpToStep: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export const ShippingLogic = mongoose.model("ShippingLogic", shippingLogicSchema);
