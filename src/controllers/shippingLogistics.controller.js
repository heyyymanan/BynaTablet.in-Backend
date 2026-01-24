import axios from "axios";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiErrors.js";
import { ShippingLogic } from "../models/shippingLogistics.model.js";
import { defaultShippingConfig } from "../utils/defaultShippingConfig.js";

/* ------------------- Warehouse Pickup Info ------------------- */
const PICKUP_INFO = {
  pincode: "313001",
  state: "Rajasthan",
  district: "Udaipur",
};

/* ------------------- Nearby States Map ------------------- */
const NEARBY_STATES = {
  Rajasthan: ["Gujarat", "Madhya Pradesh", "Haryana", "Punjab", "Uttar Pradesh", "Delhi"],
  Gujarat: ["Rajasthan", "Madhya Pradesh", "Maharashtra", "Dadra and Nagar Haveli and Daman and Diu"],
  "Madhya Pradesh": ["Rajasthan", "Gujarat", "Maharashtra", "Chhattisgarh", "Uttar Pradesh"],
  Maharashtra: ["Gujarat", "Madhya Pradesh", "Chhattisgarh", "Telangana", "Karnataka", "Goa"],
  Delhi: ["Haryana", "Uttar Pradesh", "Rajasthan", "Punjab"],
  Haryana: ["Delhi", "Punjab", "Rajasthan", "Uttar Pradesh", "Himachal Pradesh"],
  Punjab: ["Haryana", "Rajasthan", "Himachal Pradesh", "Jammu and Kashmir"],
  "Uttar Pradesh": ["Delhi", "Haryana", "Rajasthan", "Madhya Pradesh", "Bihar", "Uttarakhand"],
  Bihar: ["Uttar Pradesh", "Jharkhand", "West Bengal"],
  "West Bengal": ["Bihar", "Jharkhand", "Odisha", "Assam", "Sikkim"],
  Assam: ["West Bengal", "Arunachal Pradesh", "Meghalaya", "Nagaland", "Manipur", "Tripura", "Mizoram"],
  Karnataka: ["Maharashtra", "Telangana", "Andhra Pradesh", "Tamil Nadu", "Kerala", "Goa"],
  Telangana: ["Maharashtra", "Chhattisgarh", "Karnataka", "Andhra Pradesh"],
  "Andhra Pradesh": ["Telangana", "Karnataka", "Tamil Nadu", "Odisha", "Chhattisgarh"],
  "Tamil Nadu": ["Kerala", "Karnataka", "Andhra Pradesh", "Puducherry"],
  Kerala: ["Tamil Nadu", "Karnataka"],
  Odisha: ["West Bengal", "Jharkhand", "Chhattisgarh", "Andhra Pradesh"],
  Jharkhand: ["Bihar", "West Bengal", "Odisha", "Chhattisgarh"],
  Chhattisgarh: ["Madhya Pradesh", "Maharashtra", "Telangana", "Odisha", "Andhra Pradesh", "Uttar Pradesh"],
};

/* ------------------- Helpers ------------------- */
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

const toNum = (val, fallback = 0) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

const roundUpToStep = (value, step) => {
  if (!step || step <= 0) return value;
  return Math.ceil(value / step) * step;
};

const fetchPincodeInfo = async (pincode) => {
  const res = await axios.get(`https://api.postalpincode.in/pincode/${pincode}`);
  const data = res.data?.[0];

  if (!data || data.Status !== "Success") throw new Error("Invalid Pincode");

  const po = data.PostOffice?.[0];
  return {
    state: po?.State || "",
    district: po?.District || "",
  };
};

const detectZoneCode = ({ pincode, deliveryState, deliveryDistrict, config }) => {
  const pin = String(pincode);

  // ✅ Zone E remote override
  if (config.remoteOverrides?.enabled && config.remoteOverrides.pincodes?.includes(pin)) {
    return "E";
  }

  // ✅ Zone A local (same district)
  if (
    deliveryState &&
    deliveryDistrict &&
    deliveryState === PICKUP_INFO.state &&
    deliveryDistrict === PICKUP_INFO.district
  ) {
    return "A";
  }

  // ✅ Zone B same state
  if (deliveryState === PICKUP_INFO.state) return "B";

  // ✅ Zone C nearby
  const neighbors = NEARBY_STATES[PICKUP_INFO.state] || [];
  if (neighbors.includes(deliveryState)) return "C";

  // ✅ Zone D rest
  return "D";
};

const calculateShipping = ({
  pincode,
  weightKg,
  orderValue,
  cod,
  config,
  deliveryState,
  deliveryDistrict,
}) => {
  const pin = String(pincode);

  // ✅ serviceability check
  const blocked = config.serviceability?.blockedPincodes || [];
  const allowed = config.serviceability?.allowedPincodes || [];

  if (blocked.includes(pin)) {
    return { serviceable: false, message: "This pincode is blocked", charge: null };
  }
  if (allowed.length > 0 && !allowed.includes(pin)) {
    return { serviceable: false, message: "This pincode is not allowed", charge: null };
  }

  const zoneCode = detectZoneCode({
    pincode: pin,
    deliveryState,
    deliveryDistrict,
    config,
  });

  const zone = config.zones?.find((z) => z.code === zoneCode) || config.zones?.[3];

  const freeMin = zone?.freeShippingMinOrderValue;
  const eligibleFree = freeMin !== null && orderValue >= freeMin;

  const baseWeight = toNum(config.weightPricing?.baseWeightKg, 0.5);
  const baseRate = toNum(config.weightPricing?.baseRate, 49);
  const stepWeight = toNum(config.weightPricing?.stepWeightKg, 0.5);
  const stepRate = toNum(config.weightPricing?.stepRate, 15);
  const minShip = toNum(config.weightPricing?.minShippingCharge, 29);
  const maxShip = toNum(config.weightPricing?.maxShippingCharge, 249);

  let shippingCharge = 0;

  if (!eligibleFree) {
    const usedWeight = Math.max(weightKg, baseWeight);
    const extra = Math.max(0, usedWeight - baseWeight);
    const steps = stepWeight > 0 ? Math.ceil(extra / stepWeight) : 0;

    shippingCharge = baseRate + steps * stepRate;

    // zone multiplier
    shippingCharge = shippingCharge * toNum(zone?.multiplier, 1);

    // rounding
    if (config.rounding?.roundUpToStep) {
      shippingCharge = roundUpToStep(shippingCharge, stepRate);
    }

    shippingCharge = clamp(shippingCharge, minShip, maxShip);
  }

  // ✅ remote fee
  let remoteFee = 0;
  if (config.remoteOverrides?.enabled && config.remoteOverrides.pincodes?.includes(pin)) {
    remoteFee = toNum(config.remoteOverrides.extraFee, 0);
    shippingCharge += remoteFee;
  }

  // ✅ COD fee
  let codFee = 0;
  if (cod && config.codFee?.enabled) {
    if (config.codFee.type === "percentage") {
      const percent = toNum(config.codFee.percent, 0);
      codFee = (orderValue * percent) / 100;
    } else {
      codFee = toNum(config.codFee.flatAmount, 30);
    }

    codFee = clamp(codFee, toNum(config.codFee.minFee, 25), toNum(config.codFee.maxFee, 80));
    shippingCharge += codFee;
  }

  shippingCharge = Math.round(shippingCharge);

  return {
    serviceable: true,
    charge: shippingCharge,
    breakdown: {
      pincode: pin,
      pickupState: PICKUP_INFO.state,
      pickupDistrict: PICKUP_INFO.district,
      deliveryState,
      deliveryDistrict,
      zone: zone?.code,
      zoneLabel: zone?.label,
      weightKg,
      orderValue,
      eligibleFreeShipping: eligibleFree,
      remoteFee,
      codFee,
    },
  };
};

/* ------------------- Controller ------------------- */
export const getShippingCharge = asyncHandler(async (req, res) => {
  const { pincode, weight, orderValue, cod } = req.query;

  if (!pincode || !/^\d{6}$/.test(String(pincode))) {
    throw new ApiError(400, "Valid 6-digit pincode is required");
  }

  console.log(orderValue,weight,cod,pincode)

  const weightKg = toNum(weight, 0.5);
  const amount = toNum(orderValue, 0);
  const isCOD = String(cod) === "1" || String(cod).toLowerCase() === "true";

  // ✅ Load active config from DB (fallback default)
  const activeConfigDoc = await ShippingLogic.findOne({ isActive: true }).lean();
  const config = activeConfigDoc || defaultShippingConfig;

  // ✅ Fetch state/district from pincode API
  let pinInfo;
  try {
    pinInfo = await fetchPincodeInfo(pincode);
  } catch (err) {
    return res.status(200).json({
      success: false,
      serviceable: false,
      message: "Invalid pincode",
      charge: null,
    });
  }

  const result = calculateShipping({
    pincode,
    weightKg,
    orderValue: amount,
    cod: isCOD,
    config,
    deliveryState: pinInfo.state,
    deliveryDistrict: pinInfo.district,
  });

  if (!result.serviceable) {
    return res.status(200).json({
      success: false,
      serviceable: false,
      message: result.message || "Not serviceable",
      charge: null,
    });
  }

  return res.status(200).json({
    success: true,
    serviceable: true,
    charge: result.charge,
    breakdown: result.breakdown,
  });
});
