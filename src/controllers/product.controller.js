import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiErrors.js"
import { Product } from "../models/product.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import ApiResponse from "../utils/apiResponse.js"

const CATEGORY_KEYWORDS = {
  digestion: ["digestion", "gas", "acidity", "indigestion", "gastritis", "liver","piles","constipation"],
  piles: ["piles", "bawaseer", "constipation", "fissure", "anal"],
  "joint-pain": ["joint pain", "arthritis", "sciatica", "muscle pain"],
  hair: ["hair", "hair fall", "hair growth", "scalp"],
  skin: ["skin", "beauty", "eczema"],
  "cold-cough": ["cold", "cough", "fever", "khansi", "bukhar","bronchial"],
  urinary: [ "urinary", "kidney", "burning urination"],
  women: ["menstrual", "period", "leucorrhoea"],
  immunity: ["weakness", "immunity", "energy", "tonic"],
  men: [ "men sexual"],
  oral: ["mouth ulcers", "oral"],
};

const shopAllProducts = asyncHandler(async (req, res) => {
  // -----------------------------
  // Pagination (safe defaults)
  // -----------------------------
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);
  const skip = (page - 1) * limit;

  const { category, price, q } = req.query;

  // -----------------------------
  // Base Query
  // -----------------------------
  let query = {
    isAvailable: true,
    isShowing: true,
  };

  // -----------------------------
  // 🔥 Category Filter (SAFE)
  // -----------------------------
  if (category && CATEGORY_KEYWORDS[category]) {
    // No dynamic regex — exact match only
    query.keywords = {
      $in: CATEGORY_KEYWORDS[category],
    };
  }

  // -----------------------------
  // 🔍 Search (Escaped Regex)
  // -----------------------------
  if (q && q.trim()) {
    const escapeRegex = (str) =>
      str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const safeSearch = escapeRegex(q.trim());

    query.$or = [
      { name: { $regex: safeSearch, $options: "i" } },
      { keywords: { $regex: safeSearch, $options: "i" } },
    ];
  }

  // -----------------------------
  // 💰 Sorting
  // -----------------------------
  let sort = { createdAt: -1 };

  if (price === "low") {
    sort = { "variants.price": 1 };
  }

  if (price === "high") {
    sort = { "variants.price": -1 };
  }

  // -----------------------------
  // Execute Queries in Parallel
  // -----------------------------
  const [products, totalCount] = await Promise.all([
    Product.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(query),
  ]);

  res.status(200).json({
    page,
    totalPages: Math.ceil(totalCount / limit),
    totalCount,
    products,
  });
});



const showProductPage = asyncHandler(async (req, res) => {

  const { sku } = req.params;

  try {
    // Filter the product itself (availability and visibility)
    const filter = { isAvailable: true, isShowing: true };

    // Find the product that matches the SKU and product-level filters
    const product = await Product.findOne({
      'variants.sku': sku,
      ...filter
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found or not available/showing' });
    }

    // Find the variant with the matching SKU (no filter needed since variants don't have isAvailable/isShowing)
    const variant = product.variants.find(v => v.sku === sku);

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    res.status(200).json({
      ...product.toObject(),
      variant
    });

  } catch (error) {
    console.error('Error fetching product by SKU:', error);
    res.status(500).json({ message: 'Internal server error' });
  }



});


const showProductAtHome = asyncHandler(async (req, res) => {

  try {
    const { tag, limit } = req.query;


    const filter = { isAvailable: true, isShowing: true };

    if (tag) {
      filter.mainPageSection = tag;
    }

    const products = await Product.find(filter)
      .limit(parseInt(limit) || 20)
      .sort({ createdAt: -1 })
      .select("-mainPageSection -isAvailable  -variants.length -variants.breadth -variants.height  -createdAt -updatedAt");




    res.status(200).json({
      success: true,
      products
    });
  } catch (error) {
    console.error("[Product Fetch Error]", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
      error: error.message
    });
  }

});

const createProduct = asyncHandler(async (req, res) => {


  if (!req.body.product_details) {
    throw new ApiError(400, "Missing required product or user data");
  }

  let productDetails;

  try {

    productDetails = JSON.parse(req.body.product_details);


  } catch (err) {
    throw new ApiError(400, "Invalid JSON in request body");
  }

  const {
    name,
    company,
    short_description,
    remedy_for,
    key_benefits,
    safety_info,
    dosage,
    mainPageSection,
    isAvailable,
    isShowing,
    variants,
    category,
    keywords
  } = productDetails;
  // Destructuring


  const uploadedImageUrls = [];

  for (const file of req.files) {
    const cloudinaryUrl = await uploadOnCloudinary(file.path);
    if (cloudinaryUrl) {
      uploadedImageUrls.push(cloudinaryUrl.url);
    }
  }

  for (const variant of variants) {
    const existingVariant = await Product.findOne({ "variants.sku": variant.sku });
    if (existingVariant) {
      throw new ApiError(409, `Product with SKU ${variant.sku} already exists.`);
    }
  }

  const newProduct = await Product.create({
    name,
    company,
    short_description,
    remedy_for,
    key_benefits,
    safety_info,
    dosage,
    mainPageSection,
    isAvailable,
    isShowing,
    variants,
    category,
    keywords,
    images: uploadedImageUrls,

  });

  res.status(201).json({
    success: true,
    message: "CONGRATULATIONS !! Product created successfully : )"
  });
});


const fetchAllSkus = asyncHandler(async (req, res) => {
  try {
    const products = await Product.find(
      { isAvailable: true, isShowing: true },
      { 'variants.sku': 1 }
    );


    const allSkus = products.flatMap(product =>
      product.variants.map(variant => variant.sku)
    );

    res.json({ skus: allSkus });
  } catch (error) {
    console.error('Error fetching SKUs:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});


const updateProductDetails = asyncHandler(async (req, res) => {
  const { sku } = req.body;
  let parsedProductData;

  // Parse nested product data JSON
  try {
    parsedProductData = JSON.parse(req.body.productData || "{}");
  } catch (err) {
    throw new ApiError(400, "Invalid productData format — must be JSON");
  }

  if (!sku) throw new ApiError(400, "SKU is required");

  // Find the product that has this SKU in any variant
  const product = await Product.findOne({ "variants.sku": sku });
  if (!product) throw new ApiError(404, "Product not found");

  // ===== Handle image upload =====
  let uploadedImages = [];
  if (req.files?.image) {
    // If received as 'image', just convert to array
    req.files.image = Array.isArray(req.files.image)
      ? req.files.image
      : [req.files.image];
    for (const file of req.files.image) {
      const cloud = await uploadOnCloudinary(file.path);
      uploadedImages.push(cloud.url);
    }
  }
  if (req.files?.images) {
    for (const file of req.files.images) {
      const cloud = await uploadOnCloudinary(file.path);
      uploadedImages.push(cloud.url);
    }
  }
  if (uploadedImages.length > 0) {
    // Replace images entirely – or you can merge with existing
    product.images = uploadedImages;
  }

  // ===== Update top-level product fields =====
  const topLevelFields = [
    "name",
    "company",
    "short_description",
    "remedy_for",
    "key_benefits",
    "safety_info",
    "dosage",
    "category",
    "keywords",
    "mainPageSection",
    "isAvailable",
    "isShowing",
  ];

  topLevelFields.forEach((field) => {
    if (parsedProductData[field] !== undefined) {
      // Convert comma-separated to array for those fields
      if (["remedy_for", "key_benefits", "safety_info","mainPageSection","keywords"].includes(field) && typeof parsedProductData[field] === "string") {
        product[field] = parsedProductData[field]
          .split(",")
          .map((s) => s.trim());
      } else {
        product[field] = parsedProductData[field];
      }
    }
  });

  // ===== Update variants =====
  if (Array.isArray(parsedProductData.variants)) {
    // Strategy: Replace entire variants array (keeps consistent with creation form)
    product.variants = parsedProductData.variants.map((v) => ({
      ...v,
      price: parseFloat(v.price) || 0,
      stock: parseInt(v.stock) || 0,
      discount: parseInt(v.discount) || 0,
    }));
  }

  await product.save();

  return ApiResponse.success(res, 200, "Product updated successfully", product);
});

const deleteProductBySku = asyncHandler(async (req, res) => {
  const { sku } = req.params;

  if (!sku) {
    throw new ApiError(400, "SKU is required");
  }

  const deleted = await Product.findOneAndDelete({ "variants.sku": sku });

  if (!deleted) {
    throw new ApiError(404, "Product not found");
  }

  return ApiResponse.success(res, 200, "Product deleted successfully", deleted);
});

const addOrUpdateReview = async (req, res) => {
  try {
    const { productId } = req.params;
    let { name, rating, comment } = req.body;

    
    const userId =req.user._id;

    // Validate fields
    if (!name || !rating || !comment) {
      return res.status(400).json({ message: "All fields are required" });
    }

    rating = Number(rating);
    if (isNaN(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check if user already reviewed
    const existingReviewIndex = product.reviews.findIndex(
      (rev) => rev.userId?.toString() === userId
    );

    if (existingReviewIndex !== -1) {
      // Update review
      product.reviews[existingReviewIndex].comment = comment;
      product.reviews[existingReviewIndex].rating = rating;
    } else {
      // Add new review
      product.reviews.push({
        userId,
        name,
        rating,
        comment
      });
    }

    // Update average rating safely
    if (product.reviews.length > 0) {
      const avg =
        product.reviews.reduce((acc, item) => item.rating + acc, 0) /
        product.reviews.length;
      product.rating = Number(avg.toFixed(1)); // round to 1 decimal
    } else {
      product.rating = 0;
    }

    product.markModified("reviews"); // ensure Mongoose detects subdoc changes
    await product.save();

    res.status(200).json({
      message: "Review submitted successfully",
      product
    });
  } catch (error) {
    console.error("Error adding review:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};



export { showProductAtHome, showProductPage, createProduct, updateProductDetails, shopAllProducts, fetchAllSkus, deleteProductBySku,addOrUpdateReview }