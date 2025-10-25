

// ------------------------------
// Shiprocket-Compatible Products API 

import { Product } from "../models/product.model.js";

// ------------------------------
export const getShiprocketProducts = async (req, res) => {
  try {
    // ✅ Pagination support
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // ✅ Fetch products with pagination
    const products = await Product.find({ isShowing: true })
      .skip(skip)
      .limit(limit);

    const total = await Product.countDocuments({ isShowing: true });

    // ✅ Transform MongoDB data → Shiprocket format
    const formattedProducts = products.map((p) => ({
      id: p._id.toString(),
      title: p.name,
      body_html: `<p>${p.short_description}</p>`,
      vendor: p.company,
      product_type: p.category || "General",
      created_at: p.createdAt,
      updated_at: p.updatedAt,
      tags: p.remedy_for.join(", "),
      status: p.isAvailable ? "active" : "inactive",
      image: {
        src: p.images[0] || ""
      },
      variants: p.variants.map((v) => ({
        id: v._id.toString(),
        title: v.size,
        price: v.price.toFixed(2),
        compare_at_price: (v.price + (v.price * v.discount / 100)).toFixed(2),
        sku: v.sku,
        quantity: v.stock,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
        taxable: true,
        option_values: {
          Size: v.size
        },
        grams: parseFloat(v.weight) * 1000 || 0,
        image: { src: p.images[0] || "" },
        weight: parseFloat(v.weight) || 0,
        weight_unit: "g"
      })),
      options: [
        {
          name: "Size",
          values: [...new Set(p.variants.map((v) => v.size))]
        }
      ]
    }));

    // ✅ Send Shiprocket-style response
    res.json({
      data: {
        total,
        products: formattedProducts
      }
    });

  } catch (error) {
    console.error("🚨 Error fetching Shiprocket products:", error);
    res.status(500).json({ message: "Error fetching Shiprocket products" });
  }
};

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

export const getShiprocketCollections = async (req, res) => {
  try {
    // Fetch all products that are visible
    const products = await Product.find({ isShowing: true });

    // Extract unique categories
    const uniqueCategories = [
      ...new Set(products.map(p => p.category).filter(Boolean))
    ];

    // Map categories to Shiprocket collection format
    const collections = uniqueCategories.map((category, index) => {
      // Find a sample product to get an image for the collection
      const sampleProduct = products.find(p => p.category === category);
      return {
        id: index + 1,
        title: category,
        handle: category.toLowerCase().replace(/\s+/g, "-"),
        body_html: `<p>Products under ${category}</p>`,
        image: {
          src: collectionImages[category] || ""
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    // Send response
    res.json({
      data: {
        total: collections.length,
        collections: collections
      }
    });

  } catch (error) {
    console.error("Error fetching collections:", error);
    res.status(500).json({ message: "Error fetching collections" });
  }
};



const collections = [
  { id: 1, title: "Digestive Health" },
  { id: 2, title: "Men's Health" },
  { id: 3, title: "Hair Care" },
  { id: 4, title: "Pain Management" },
  { id: 5, title: "Oral Care" },
  { id: 6, title: "Respiratory Health / Cold & Cough" },
  { id: 7, title: "Urinary & Kidney Health" },
  { id: 8, title: "General Wellness / Tonic" },
  { id: 9, title: "Women's Health" },
  { id: 10, title: "Mind & Nerves" },
  { id: 11, title: "Baby Health" },
  { id: 12, title: "Skin Care" },
  { id: 13, title: "Bone Health" }
];

export const getProductsByCollectionId = async (req, res) => {
  try {
    const collection_id = parseInt(req.query.collection_id);
    if (!collection_id) return res.status(400).json({ message: "collection_id is required" });

    // Map collection_id → collection title
    const collection = collections.find(c => c.id === collection_id);
    if (!collection) return res.status(404).json({ message: "Collection not found" });

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Fetch products in that category
    const products = await Product.find({ category: collection.title, isShowing: true })
      .skip(skip)
      .limit(limit);

    const total = await Product.countDocuments({ category: collection.title, isShowing: true });

    // Format products for Shiprocket
    const formattedProducts = products.map(p => ({
      id: p._id.toString(),
      title: p.name,
      body_html: `<p>${p.short_description}</p>`,
      vendor: p.company,
      product_type: p.category,
      created_at: p.createdAt,
      updated_at: p.updatedAt,
      tags: p.remedy_for.join(", "),
      status: p.isAvailable ? "active" : "inactive",
      image: { src: p.images[0] || "" },
      variants: p.variants.map(v => ({
        id: v._id.toString(),
        title: v.size,
        price: v.price.toFixed(2),
        compare_at_price: (v.price + (v.price * v.discount / 100)).toFixed(2),
        sku: v.sku,
        quantity: v.stock,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
        taxable: true,
        option_values: { Size: v.size },
        grams: parseFloat(v.weight) * 1000 || 0,
        image: { src: p.images[0] || "" },
        weight: parseFloat(v.weight) || 0,
        weight_unit: "g"
      })),
      options: [
        {
          name: "Size",
          values: [...new Set(p.variants.map(v => v.size))]
        }
      ]
    }));

    res.json({
      data: {
        total,
        products: formattedProducts
      }
    });

  } catch (err) {
    console.error("🚨 Error fetching products by collection_id:", err);
    res.status(500).json({ message: "Error fetching products by collection" });
  }
};