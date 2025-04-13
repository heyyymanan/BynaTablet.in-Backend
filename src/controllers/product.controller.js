import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiErrors.js"
import { Product } from "../models/product.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import ApiResponse from "../utils/apiResponse.js"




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
  } = productDetails;

  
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

  



// const createProduct = asyncHandler(async (req, res) => {
//     const { files } = req;
  
//     if (!req.body.product_details || !req.body.user) {
//       throw new ApiError(400, "Missing required product or user data");
//     }
  
//     let productDetails;
//     let user;
  
//     try {
//       productDetails = JSON.parse(req.body.product_details);
//       user = JSON.parse(req.body.user);
//     } catch (err) {
//       throw new ApiError(400, "Invalid JSON in request body");
//     }

//     const images = files?.image?.map((file) => file.path) || [];

//     // Upload all images to Cloudinary
//     const uploadPromises = imageLocalPaths.map(path => uploadOnCloudinary(path));
//     const uploadedImages = await Promise.all(uploadPromises);
//     const imageUrls = uploadedImages.map(img => img?.url || "");

//     // Check SKU uniqueness for each variant
//     for (const variant of variants) {
//         const existingVariant = await Product.findOne({ "variants.sku": variant.sku });
//         if (existingVariant) {
//             throw new ApiError(409, `Product with SKU ${variant.sku} already exists.`);
//         }
//     }

//     const product = await Product.create({
//         name,
//         description,
//         category,
//         remedy_for,
//         mainPageSection,
//         isAvailable,
//         isShowing,
//         images: imageUrls,
//         variants
//     });

//     return ApiResponse.success(res, 201, "Product Created Successfully", product);
// });

  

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



export { createProduct, updateProductDetails }