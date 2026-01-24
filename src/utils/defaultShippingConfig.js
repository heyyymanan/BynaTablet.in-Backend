export const defaultShippingConfig = {
  name: "default",
  isActive: true,

  zones: [
    { code: "A", label: "Local", multiplier: 1.0, freeShippingMinOrderValue: 499 },
    { code: "B", label: "Same State", multiplier: 1.2, freeShippingMinOrderValue: 499 },
    { code: "C", label: "Nearby States", multiplier: 1.4, freeShippingMinOrderValue: 699 },
    { code: "D", label: "Rest of India", multiplier: 1.7, freeShippingMinOrderValue: 799 },
    { code: "E", label: "Remote", multiplier: 2.2, freeShippingMinOrderValue: null },
  ],

  weightPricing: {
    baseWeightKg: 0.5,
    baseRate: 49,
    stepWeightKg: 0.5,
    stepRate: 15,
    minShippingCharge: 29,
    maxShippingCharge: 249,
  },

  volumetricRule: { enabled: true, divisor: 5000 },

  codFee: {
    enabled: true,
    type: "flat",
    flatAmount: 30,
    minFee: 25,
    maxFee: 80,
  },

  remoteOverrides: {
    enabled: true,
    pincodes: [],
    extraFee: 50,
  },

  serviceability: {
    blockedPincodes: [],
    allowedPincodes: [],
  },

  rounding: { roundUpToStep: true },
};
