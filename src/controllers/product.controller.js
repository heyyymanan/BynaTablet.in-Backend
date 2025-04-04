import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiErrors.js"
import { Product } from "../models/product.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import ApiResponse from "../utils/apiResponse.js"



const createProduct = asyncHandler(async (req, res) => {
    const { sku, name, description, category, price, stock, sizes } = req.body

    console.log(req.body, "req body")

    if ([sku, name, description, category].some(item => !item || item.trim() === "") ||
        [price, stock].some(item => item === undefined || item === null) ||
        !sizes || sizes.length === 0) {
        throw new ApiError(400, "All Fields Are Required")
    }

    if(Array.isArray(req.body.sizes)){

        const sizes = Array.isArray(req.body.sizes)
        ? req.body.sizes
        : [req.body.sizes];

    }
        

    let imageLocalPath;
    if (req.files && Array.isArray(req.files.image) && req.files.image.length > 0) {
        imageLocalPath = req.files.image[0].path
    }

    const productExist = await Product.findOne({ sku });

    if (productExist) {
        throw new ApiError(409, "A product with this SKU already exists.");
    }

    const image = await uploadOnCloudinary(imageLocalPath);

    const product = await Product.create({
        sku: sku,
        name: name,
        description: description,
        image: image?.url || "",
        category: category,
        price: price,
        stock: stock,
        sizes: sizes,
    })

    return ApiResponse.success(res, 201, "Product Created Successfully", product)
})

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
                ...(image && { image: image?.url }),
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