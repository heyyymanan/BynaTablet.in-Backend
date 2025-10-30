import mongoose from "mongoose";
import crypto from "crypto";
import { Product } from "./src/models/product.model.js";


// ✅ Connect to your MongoDB
await mongoose.connect(``);

console.log("✅ Connected to MongoDB");

// 🧾 Category → Collection ID map
const collectionMap = {
  "Digestive Health": 1,
  "Men's Health": 2,
  "Hair Care": 3,
  "Pain Management": 4,
  "Oral Care": 5,
  "Respiratory Health / Cold & Cough": 6,
  "Urinary & Kidney Health": 7,
  "General Wellness / Tonic": 8,
  "Women's Health": 9,
  "Mind & Nerves": 10,
  "Baby Health": 11,
  "Skin Care": 12,
  "Bone Health": 13
};

// 🔢 Function to generate deterministic long integer from ObjectId
function generateShiprocketId(objectId) {
  const hash = crypto.createHash("sha256").update(objectId.toString()).digest("hex");
  return parseInt(hash.substring(0, 12), 16);
}

async function updateProducts() {
  const products = await Product.find({});
  console.log(`🧩 Found ${products.length} products to update`);

  for (const product of products) {
    let updated = false;

    // ✅ Add shiprocket_id if missing
    if (!product.shiprocket_id) {
      product.shiprocket_id = generateShiprocketId(product._id);
      updated = true;
    }

    // ✅ Add collection_id from category
    if (!product.collection_id && product.category) {
      product.collection_id = collectionMap[product.category] || null;
      updated = true;
    }

    // ✅ Add shiprocket_variant_id for each variant
    product.variants.forEach((variant, idx) => {
      if (!variant.shiprocket_variant_id) {
        variant.shiprocket_variant_id = product.shiprocket_id + idx + 1;
        updated = true;
      }
    });

    if (updated) {
      await product.save();
      console.log(`✅ Updated ${product.name}`);
    }
  }

  console.log("🎯 All products updated successfully!");
  await mongoose.disconnect();
  console.log("🔌 Disconnected from MongoDB");
}

updateProducts().catch((err) => {
  console.error("🚨 Error updating products:", err);
  mongoose.disconnect();
});
