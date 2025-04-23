import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiErrors.js"
import { Product } from "../models/product.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import ApiResponse from "../utils/apiResponse.js"


const showProductPage = asyncHandler(async (req, res) => {


  const { sku } = req.params;

  try {
    // Find product by searching for SKU within variants
    const product = await Product.findOne({
      'variants.sku': sku
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Find the variant with the matching SKU
    const variant = product.variants.find(v => v.sku === sku);

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    // Respond with product and variant details
    res.status(200).json({
      ...product.toObject(),
      variant
    });
  } catch (error) {
    console.error('Error fetching product by SKU:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
  
});


const showProductAtHome = asyncHandler(async (req, res) => {

  try {
    const { tag, limit } = req.query;
    console.log(tag, limit)

    const filter = {};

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
    description,
    remedy_for,
    mainPageSection,
    isAvailable,
    isShowing,
    type,
    variants,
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
    description,
    remedy_for,
    mainPageSection,
    isAvailable,
    isShowing,
    type,
    variants,
    images: uploadedImageUrls,

  });

  res.status(201).json({
    success: true,
    message: "CONGRATULATIONS !! Product created successfully : )"
  });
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



export { showProductAtHome,showProductPage, createProduct, updateProductDetails }