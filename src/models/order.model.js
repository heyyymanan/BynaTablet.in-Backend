import mongoose from "mongoose";
import { Product } from "./product.model.js";

const OrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      default: () => `${Math.floor(100000 + Math.random() * 900000)}`
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      default: null
    },
    
    // --- NEW FIELDS: Package Dimensions ---
    package_details: {
      length: { type: Number, default: 0 },
      breadth: { type: Number, default: 0 },
      height: { type: Number, default: 0 }
    },
    // --------------------------------------

    order_weight: {
      type: Number,
      required: false,
      default: 0
    },
    customer_details: {
      customer_id: { type: String, required: false, default: "" },
      firstname: { type: String, required: true },
      lastname: { type: String, required: true },
      customer_email: { type: String, required: false },
      customer_phone: { type: String, required: true } 
    },
    orderItems: [
      {
        name: { type: String, required: true },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
        variantSku: { type: String, required: true },
        size: { type: String, required: true },
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
      },
    ],
    shippingInfo: {
      firstName: { type: String, required: true },
      lastName: { type: String, required: true },
      email: { type: String, required: false },
      phone: { type: String, required: true },
      fullAddress: { type: String, required: true },
      landmark: { type: String, required: false },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
      country: { type: String, required: true, default: "India" },
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ["COD", "Online"],
    },
    isCOD: {
      type: Boolean,
      default: false,
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    paidAt: Date,
    bill_amount: {
      type: Number,
      required: true,
    },
    discount: {
      type: Number,
      required: false,
    },
    order_amount: {
      type: Number,
      required: true,
    },
    shipping_price: {
      type: Number,
      required: false,
    },
    status: {
      type: String,
      default: "Pending",
      enum: ["Pending", "In-Transit", "Delivered", "Canceled", "delivered", "pending", "canceled", "shipped", "Shipped"]
    },
    tracking_link: {
      type: String,
      default: null,
    },
    tracking_id: {
      type: String,
      default: null,
    },
    shipment_id: {
      type: String,
      default: null,
    },
    ETA: {
      type: String,
      default: null,
    },
    courier_data: {
      type: Object,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * PRE-SAVE HOOK
 * Automatically calculates weight and dimensions before saving the Order.
 */
OrderSchema.pre("save", async function (next) {
  // Only run if orderItems have changed or it's a new order
  if (!this.isModified("orderItems")) return next();

  try {
    let maxLength = 0;
    let maxBreadth = 0;
    let totalHeight = 0;
    let totalWeight = 0;

    // 1. Get all Product IDs from the order items
    const productIds = this.orderItems.map((item) => item.productId);

    // 2. Fetch all related products in one database query (Performance optimization)
    const products = await Product.find({ _id: { $in: productIds } }).lean();

    // 3. Loop through order items to calculate totals
    for (const item of this.orderItems) {
      const product = products.find(
        (p) => p._id.toString() === item.productId.toString()
      );

      if (!product) continue;

      // Find the specific variant matched by SKU
      const variant = product.variants.find((v) => v.sku === item.variantSku);

      if (variant) {
        const qty = item.quantity || 1;
        
        // Parse dimensions (Product model stores them as Strings)
        const l = parseFloat(variant.length) || 0;
        const b = parseFloat(variant.breadth) || 0;
        const h = parseFloat(variant.height) || 0;
        const w = parseFloat(variant.weight) || 0;

        // LOGIC: Vertical Stacking Strategy
        // Base = Max Length & Max Breadth
        maxLength = Math.max(maxLength, l);
        maxBreadth = Math.max(maxBreadth, b);
        
        // Height = Sum of all heights (Stacking)
        totalHeight += (h * qty);

        // Weight = Sum of all weights
        totalWeight += (w * qty);
      }
    }

    // 4. Update the Order fields
    this.package_details = {
      length: maxLength > 0 ? maxLength : 1, // Minimum 1 to avoid shipping API errors
      breadth: maxBreadth > 0 ? maxBreadth : 1,
      height: totalHeight > 0 ? totalHeight : 1
    };
    
    // Ensure we don't overwrite manual weight if it was set explicitly to something else, 
    // but usually, we want the calculated weight.
    this.order_weight = totalWeight;

    next();
  } catch (error) {
    console.error("Error calculating order dimensions:", error);
    // We pass the error to next() to stop the save if calculation fails, 
    // or you can just next() to save without dimensions.
    next(error); 
  }
});

OrderSchema.set('toJSON', {
  versionKey: false,
  transform: (doc, ret) => {
    ret._id = ret._id.toString();
    delete ret.__v;
    return ret;
  }
});

export const Order = mongoose.model("Order", OrderSchema);