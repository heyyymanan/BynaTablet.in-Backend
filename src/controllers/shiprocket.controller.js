// ------------------------------
// ✅ Shiprocket-Compatible Products API (Optimized)
// ------------------------------

import { Product } from "../models/product.model.js";

// 🧠 Predefined Cloudinary Collection Images
const collectionImages = {
  "Digestive Health": "https://res.cloudinary.com/ayucure/image/upload/v1761401582/Digestive_Health_bisbo4.jpg",
  "Skin Care": "https://res.cloudinary.com/ayucure/image/upload/v1761401584/Skin_Care_y2glus.jpg",
  "Hair Care": "https://res.cloudinary.com/ayucure/image/upload/v1761401581/Hair_Care_u9bmyd.jpg",
  "Men's Health": "https://res.cloudinary.com/ayucure/image/upload/v1761401581/Men_s_Health_eo9tfa.jpg",
  "Pain Management": "https://res.cloudinary.com/ayucure/image/upload/v1761401583/Pain_Management_gzqtlf.jpg",
  "Oral Care": "https://res.cloudinary.com/ayucure/image/upload/v1761401583/Oral_Care_xfdwra.jpg",
  "Respiratory Health / Cold & Cough": "https://res.cloudinary.com/ayucure/image/upload/v1761401583/Respiratory_Health_Cold_Cough_rhmgza.jpg",
  "Urinary & Kidney Health": "https://res.cloudinary.com/ayucure/image/upload/v1761401585/Urinary_Kidney_Health_er7s0t.jpg",
  "General Wellness / Tonic": "https://res.cloudinary.com/ayucure/image/upload/v1761401584/General_Wellness_Tonic_khd88a.jpg",
  "Women's Health": "https://res.cloudinary.com/ayucure/image/upload/v1761401581/Women_s_Health_fwp78j.jpg",
  "Mind & Nerves": "https://res.cloudinary.com/ayucure/image/upload/v1761401583/Mind_Nerves_b5khsc.jpg",
  "Baby Health": "https://res.cloudinary.com/ayucure/image/upload/v1761401581/Baby_Health_aqrtaw.jpg",
  "Bone Health": "https://res.cloudinary.com/ayucure/image/upload/v1761401582/Bone_Health_bgjfck.jpg"
};

// 🧩 Utility: format product for Shiprocket
const formatProduct = (p) => ({
  id: Number(p.shiprocket_id),
  title: p.name,
  body_html: `<p>${p.short_description}</p>`,
  vendor: p.company,
  product_type: p.category || "General",
  created_at: new Date(p.createdAt).toISOString(),
  handle: p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  updated_at: new Date(p.updatedAt).toISOString(),
  tags: p.remedy_for?.join(", ") || "",
  status: p.isAvailable ? "active" : "inactive",

  variants: p.variants?.map((v) => ({
    id: Number(v.shiprocket_variant_id),
    title: v.size,
    price: v.price.toFixed(2),
    compare_at_price: (v.price + (v.price * v.discount / 100)).toFixed(2),
    sku: v.sku,
    quantity: v.stock,
    created_at: new Date(p.createdAt).toISOString(),
    updated_at: new Date(p.updatedAt).toISOString(),
    taxable: true,
    option_values: { Color: "Default", Size: v.size },
    grams: parseFloat(v.weight) * 1000 || 0,
    image: { src: p.images?.[0] || "" },
    weight: parseFloat(v.weight) || 0,
    weight_unit: "g"
  })) || [],

  image: { src: p.images?.[0] || "" },
  options: [
    { name: "Color", values: ["Default"] },
    { name: "Size", values: [...new Set(p.variants?.map(v => v.size) || [])] }
  ]
});


// -----------------------------------------------------------
// 🛍 Fetch All Products (Paginated)
// -----------------------------------------------------------
export const getShiprocketProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find({ isShowing: true }).skip(skip).limit(limit).lean(),
      Product.countDocuments({ isShowing: true })
    ]);

    const formattedProducts = products.map(formatProduct);

    res.json({
      data: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        products: formattedProducts
      }
    });
  } catch (error) {
    console.error("🚨 Error fetching Shiprocket products:", error);
    res.status(500).json({ message: "Error fetching Shiprocket products" });
  }
};


// -----------------------------------------------------------
// 🧾 Fetch All Collections (Derived from Product Categories)
// -----------------------------------------------------------
export const getShiprocketCollections = async (req, res) => {
  try {
    const products = await Product.find({ isShowing: true }).lean();

    const uniqueCollections = [
      ...new Map(
        products
          .filter(p => p.collection_id && p.category)
          .map(p => [p.collection_id, p.category])
      ).entries()
    ];

    const collections = uniqueCollections.map(([id, category]) => ({
      id: Number(id),
      updated_at: new Date().toISOString(),
      body_html: `<p>Products under ${category}</p>`,
      handle: category.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      image: { src: collectionImages[category] || "" },
      title: category,
      created_at: new Date().toISOString()
    }));

    res.json({
      data: {
        total: collections.length,
        collections
      }
    });
  } catch (error) {
    console.error("🚨 Error fetching collections:", error);
    res.status(500).json({ message: "Error fetching collections" });
  }
};


// -----------------------------------------------------------
// 🧩 Fetch Products by Collection ID
// -----------------------------------------------------------
export const getProductsByCollectionId = async (req, res) => {
  try {
    const collection_id = parseInt(req.query.collection_id);
    if (!collection_id)
      return res.status(400).json({ message: "collection_id is required" });

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find({ collection_id, isShowing: true }).skip(skip).limit(limit).lean(),
      Product.countDocuments({ collection_id, isShowing: true })
    ]);

    const formattedProducts = products.map(formatProduct);

    res.json({
      data: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        products: formattedProducts
      }
    });
  } catch (err) {
    console.error("🚨 Error fetching products by collection_id:", err);
    res.status(500).json({ message: "Error fetching products by collection" });
  }
};
