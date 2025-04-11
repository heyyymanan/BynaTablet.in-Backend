import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiErrors.js"
import { Product } from "../models/product.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import ApiResponse from "../utils/apiResponse.js"



const createProduct = asyncHandler(async (req, res) => {
    const { name, description, category, remedy_for, mainPageSection, isAvailable, isShowing, variants } = req.body;

    if (!name || !category || !remedy_for || !Array.isArray(variants) || variants.length === 0) {
        throw new ApiError(400, "All required fields must be provided");
    }

    let imageLocalPaths = [];
    if (req.files && Array.isArray(req.files.images)) {
        imageLocalPaths = req.files.images.map(file => file.path);
    }

    if (imageLocalPaths.length === 0) {
        throw new ApiError(400, "At least one product image is required.");
    }

    // Upload all images to Cloudinary
    const uploadPromises = imageLocalPaths.map(path => uploadOnCloudinary(path));
    const uploadedImages = await Promise.all(uploadPromises);
    const imageUrls = uploadedImages.map(img => img?.url || "");

    // Check SKU uniqueness for each variant
    for (const variant of variants) {
        const existingVariant = await Product.findOne({ "variants.sku": variant.sku });
        if (existingVariant) {
            throw new ApiError(409, `Product with SKU ${variant.sku} already exists.`);
        }
    }

    const product = await Product.create({
        name,
        description,
        category,
        remedy_for,
        mainPageSection,
        isAvailable,
        isShowing,
        images: imageUrls,
        variants
    });

    return ApiResponse.success(res, 201, "Product Created Successfully", product);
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



export { createProduct, updateProductDetails }