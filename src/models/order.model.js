
import mongoose from "mongoose";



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
      default:null
    },
    order_weight: {
      type: Number,
      required: false
    },
    customer_details: {
      customer_id: { type: String, required: false, default: "" },
      firstname: { type: String, required: true },
      lastname: { type: String, required: true },
      customer_email: { type: String, required: false },
      customer_phone: { type: String, required: true } // for guest orders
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
      enum: ["Pending", "In-Transit","Delivered","Canceled","delivered","pending","canceled","shipped","Shipped"]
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

  },
  {
    timestamps: true,
  }
);

OrderSchema.set('toJSON', {
  versionKey: false,
  transform: (doc, ret) => {
    ret._id = ret._id.toString();
    delete ret.__v;
    return ret;
  }
});

export const Order = mongoose.model("Order", OrderSchema);
