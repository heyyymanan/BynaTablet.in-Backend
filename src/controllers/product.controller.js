import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiErrors.js"
import { Product } from "../models/product.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import ApiResponse from "../utils/apiResponse.js"
import { all } from "axios"

const shopAllProducts = asyncHandler(async (req, res) => {
  try {
    // Pagination
    const page = parseInt(req.query.page) || 1; // current page
    const limit = parseInt(req.query.limit) || 5; // products per page
    const skip = (page - 1) * limit;

    // Filter Options
    const { remedy_for, price } = req.query;

    // Build query object based on filters
    let query = { isAvailable: true, isShowing: true };

    if (remedy_for) {
      query.remedy_for = { $in: remedy_for.split(',') }; // Filter by remedy_for (e.g., ["acne", "dandruff"])
    }

    // Price Sorting
    let priceSort = {};
    if (price === "low") {
      priceSort = { "variants.price": 1 }; // Low to High
    } else if (price === "high") {
      priceSort = { "variants.price": -1 }; // High to Low
    }

    // Fetch products with filters and pagination
    const [products, totalCount] = await Promise.all([
      Product.find(query)
        .skip(skip)
        .limit(limit)
        .sort(priceSort), // Apply price sorting if specified
      Product.countDocuments(query), // Count total products with filters applied
    ]);

    // Respond with products and total count
    res.json({ products, totalCount });
  } catch (err) {
    console.error("Error fetching shop-all products:", err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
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
    

    const filter = {isAvailable: true, isShowing: true};

    if (tag) {
      filter.mainPageSection = tag;
    }

    const products = await Product.find(filter)
      .limit(parseInt(limit) || 20)
      .sort({ createdAt: -1 })
      .select("-mainPageSection -isAvailable -isShowing -variants.length -variants.breadth -variants.height -variants.weight -createdAt -updatedAt");


    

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
    how_to_use,
    mainPageSection,
    isAvailable,
    isShowing,
    variants
  } = productDetails; // Destructuring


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
      throw new ApiResponse.error(409, `Product with SKU ${variant.sku} already exists.`);
    }
  }

  const newProduct = await Product.create({
    name,
    company,
    short_description,
    remedy_for,
    key_benefits,
    safety_info,
    how_to_use,
    mainPageSection,
    isAvailable,
    isShowing,
    variants,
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
    console.log(allSkus)
    res.json({ skus: allSkus });
  } catch (error) {
    console.error('Error fetching SKUs:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});







const updateProductDetails = asyncHandler(async (req, res) => {
  const { sku, name, description, category, price, stock, sizes } = req.body

  // Validate inputs
  if ([sku, name, description, category].some(item => !item || item.trim() === "") ||
    [price, stock].some(item => item === undefined || item === null) ||
    !sizes || sizes.length === 0) {
    throw new ApiError(400, "All Fields Are Required")
  }

  // Check for uploaded image
  let imageLocalPath;
  if (req.files && Array.isArray(req.files.image) && req.files.image.length > 0) {
    imageLocalPath = req.files.image[0].path
  }

  const image = imageLocalPath ? await uploadOnCloudinary(imageLocalPath) : null

  const updatedProduct = await Product.findOneAndUpdate(
    { sku: sku },
    {
      $set: {
        name,
        description,
        image: image?.url,
        category,
        price,
        stock,
        sizes,
      }
    },
    { new: true }
  );

  if (!updatedProduct) {
    throw new ApiError(404, "Product Not Found");
  }

  return ApiResponse.success(res, 200, "Product Updated Successfully", updatedProduct);
});



export { showProductAtHome,showProductPage, createProduct, updateProductDetails,shopAllProducts,fetchAllSkus }