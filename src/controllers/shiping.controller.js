import axios from "axios";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Order } from "../models/order.model.js";
import { Product } from "../models/product.model.js";


// Properly await the token generation
const generateShpRcktToken = async () => {
    try {
        const response = await axios({
            method: 'post',
            maxBodyLength: Infinity,
            url: 'https://apiv2.shiprocket.in/v1/external/auth/login',
            headers: {
                'Content-Type': 'application/json'
            },
            data: JSON.stringify({
                email: process.env.SHIPRKT_EMAIL,
                password: process.env.SHIPRKT_PWD
            })
        });

        shipRcktToken = response.data.token;
    } catch (error) {
        console.error("Failed to generate Shiprocket token:", error.message);
        throw new Error("Authentication with Shiprocket failed");
    }
};


const listAvailableCouriersdelhivery = asyncHandler(async (req, res) => {
    try {
        const { pickup_postcode, delivery_postcode, cod, weight, orderInfo } = req.body;

        if (!orderInfo || !orderInfo.customer_details || !orderInfo.shippingInfo) {
            return res.status(400).json({ error: "Invalid request: orderInfo is missing or incomplete" });
        }

        const dims = await getMaxDimensions(orderInfo.orderItems)


        // Dynamic Envia request body
        const data = {
            origin: {
                number: "",
                postalCode: pickup_postcode,
                company: "Comapny_name",
                name: "Admin_name", // Contact person's name (could also map from your DB if needed)
                email: "Email@hello.com",
                phone: "0000000000",
                country: "IN",
                street: "Bakers Street",
                district: "other",
                city: "Udaipur",
                state: "RJ",
                category: 1,
                reference: ""
            },
            destination: {
                number: "",
                postalCode: delivery_postcode,
                company: orderInfo.customer_details?.firstname || "",
                name: `${orderInfo.customer_details?.firstname || ""} ${orderInfo.customer_details?.lastname || ""}`,
                email: orderInfo.customer_details?.customer_email || "noemail@example.com",
                phone: orderInfo.customer_details?.customer_phone || "",
                country: "IN",
                street: orderInfo.shippingInfo?.address || "",
                district: "other",
                city: orderInfo.shippingInfo?.city || "",
                state: indiaStateCodes[orderInfo.shippingInfo.state] || orderInfo.shippingInfo.state,
                category: 1
            },
            packages: [
                {
                    type: "box",
                    content: "Order Items",
                    amount: orderInfo.orderItems.length,
                    name: `Order #${orderInfo.orderId}`,
                    declaredValue: orderInfo.order_amount,
                    lengthUnit: "CM",
                    weightUnit: "KG",
                    weight: parseFloat(weight),
                    dimensions: {
                        length: dims.maxLength,
                        width: dims.maxBreadth,
                        height: dims.maxHeight
                    },
                    additionalServices: [
                        cod === 1
                            ? { data: { amount: orderInfo.order_amount || 0 }, service: "cash_on_delivery" }
                            : null
                    ].filter(Boolean)
                }
            ],
            settings: {
                printFormat: "PDF",
                printSize: "STOCK_4X6",
                currency: "INR",
                comments: ""
            },
            shipment: {
                type: 1,
                import: 0,
                carrier: 'delhivery' // You can later make this dynamic if needed
            }
        };

        const response = await axios.post(
            "https://api-test.envia.com/ship/rate/",
            data,
            {
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${process.env.ENVIA_TOKEN}`
                },
                maxBodyLength: Infinity
            }
        );





        res.status(200).json(response.data);
    } catch (error) {
        console.error(error.response?.data || error.message);
        res.status(500).json({ error: error.response?.data || "Server error" });
    }
});

const listAvailableCouriers = asyncHandler(async (req, res) => {
    try {
        const { pickup_postcode, delivery_postcode, cod, weight, orderInfo } = req.body;

        if (!orderInfo || !orderInfo.customer_details || !orderInfo.shippingInfo) {
            return res.status(400).json({ error: "Invalid request: orderInfo is missing or incomplete" });
        }

        const dims = await getMaxDimensions(orderInfo.orderItems);
        const carriers = ['delhivery', 'bluedart', 'xpressbees'];
        const results = [];

        for (const carrierName of carriers) {
            const data = {
                origin: {
                    number: "",
                    postalCode: pickup_postcode,
                    company: "Comapny_name",
                    name: "Admin_name", // Contact person's name (could also map from your DB if needed)
                    email: "Email@hello.com",
                    phone: "0000000000",
                    country: "IN",
                    street: "Bakers Street",
                    district: "other",
                    city: "Udaipur",
                    state: "RJ",
                    category: 1,
                    reference: ""
                },
                destination: {
                    number: "",
                    postalCode: delivery_postcode,
                    company: orderInfo.customer_details?.firstname || "",
                    name: `${orderInfo.customer_details?.firstname || ""} ${orderInfo.customer_details?.lastname || ""}`,
                    email: orderInfo.customer_details?.customer_email || "noemail@example.com",
                    phone: orderInfo.customer_details?.customer_phone || "",
                    country: "IN",
                    street: orderInfo.shippingInfo?.address || "",
                    district: "other",
                    city: orderInfo.shippingInfo?.city || "",
                    state: indiaStateCodes[orderInfo.shippingInfo.state] || orderInfo.shippingInfo.state,
                    category: 1
                },
                packages: [
                    {
                        type: "box",
                        content: "Order Items",
                        amount: orderInfo.orderItems.length,
                        name: `Order #${orderInfo.orderId}`,
                        declaredValue: orderInfo.order_amount,
                        lengthUnit: "CM",
                        weightUnit: "KG",
                        weight: parseFloat(weight),
                        dimensions: {
                            length: dims.maxLength,
                            width: dims.maxBreadth,
                            height: dims.maxHeight
                        },
                        additionalServices: [
                            cod ? { data: { amount: orderInfo.order_amount || 0 }, service: "cash_on_delivery" }
                                : null
                        ].filter(Boolean)
                    }
                ],
                settings: {
                    printFormat: "PDF",
                    printSize: "STOCK_4X6",
                    currency: "INR",
                    comments: ""
                },
                shipment: {
                    type: 1,
                    import: 0,
                    carrier: carrierName
                }
            };

            try {

                const response = await axios.post(
                    "https://api.envia.com/ship/rate/",
                    data,
                    {
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${process.env.ENVIA_TOKEN_PROD}`
                        },
                        maxBodyLength: Infinity
                    }
                );

                results.push(response.data);
            } catch (error) {
                console.error(`Error fetching carrier rates`, error.response?.data || error.message);
            }
        }

        // ✅ Send the combined array after loop
        return res.status(200).json({ meta: "combined_rates", data: results });

    } catch (error) {
        console.error(error.response?.data || error.message);
        res.status(500).json({ error: error.response?.data || "Server error" });
    }
});


const indiaStateCodes = {
    "Andhra Pradesh": "AP",
    "Arunachal Pradesh": "AR",
    "Assam": "AS",
    "Bihar": "BR",
    "Chhattisgarh": "CT",
    "Goa": "GA",
    "Gujarat": "GJ",
    "Haryana": "HR",
    "Himachal Pradesh": "HP",
    "Jharkhand": "JH",
    "Karnataka": "KA",
    "Kerala": "KL",
    "Madhya Pradesh": "MP",
    "Maharashtra": "MH",
    "Manipur": "MN",
    "Meghalaya": "ML",
    "Mizoram": "MZ",
    "Nagaland": "NL",
    "Odisha": "OR",
    "Punjab": "PB",
    "Rajasthan": "RJ",
    "Sikkim": "SK",
    "Tamil Nadu": "TN",
    "Telangana": "TG",
    "Tripura": "TR",
    "Uttar Pradesh": "UP",
    "Uttarakhand": "UT",
    "West Bengal": "WB",
    // Union Territories
    "Andaman and Nicobar Islands": "AN",
    "Chandigarh": "CH",
    "Dadra and Nagar Haveli and Daman and Diu": "DN",
    "Delhi": "DL",
    "Jammu and Kashmir": "JK",
    "Ladakh": "LA",
    "Lakshadweep": "LD",
    "Puducherry": "PY"
};

async function getMaxDimensions(orderItems) {
    let maxLength = 0;
    let maxBreadth = 0;
    let maxItemHeight = 0; // The height of the tallest single item
    let totalVolume = 0;

    const productIds = orderItems.map(item => item.productId.$oid || item.productId);
    const products = await Product.find({ _id: { $in: productIds } }).lean();

    for (const item of orderItems) {
        const product = products.find(p => p._id.toString() === (item.productId.$oid || item.productId).toString());
        if (!product) continue;

        const variant = product.variants.find(v => v.sku === item.variantSku);
        if (!variant) continue;

        const qty = item.quantity || 1;

        // Parse dimensions
        const l = parseFloat(variant.length) || 0;
        const b = parseFloat(variant.breadth) || 0;
        const h = parseFloat(variant.height) || 0;

        if (l === 0 || b === 0 || h === 0) continue;

        // 1. Determine the "Footprint" of the box (Largest single item)
        maxLength = Math.max(maxLength, l);
        maxBreadth = Math.max(maxBreadth, b);

        // Track the tallest single item (the box can't be shorter than this)
        maxItemHeight = Math.max(maxItemHeight, h);

        // 2. Add to Total Volume
        totalVolume += (l * b * h * qty);
    }

    // 3. Calculate Minimum Height needed to contain this volume
    const baseArea = maxLength * maxBreadth;

    let finalHeight = 0;
    if (baseArea > 0) {
        // This simulates spreading items out to fill the box
        const calculatedHeight = totalVolume / baseArea;

        // The box height must be at least as tall as the tallest item, 
        // OR the calculated volume height, whichever is bigger.
        finalHeight = Math.max(calculatedHeight, maxItemHeight);
    }

    // Optional: Add 10% buffer for packing materials
    // finalHeight = finalHeight * 1.1;

    return {
        maxLength,
        maxBreadth,
        maxHeight: parseFloat(finalHeight.toFixed(2)) // Round to 2 decimals
    };
}


const createShipment = asyncHandler(async (req, res) => {
    // 1. Destructure dimensions from the request body
    const { selectedOrderId, selectedCourier, dimensions } = req.body;

    if (!selectedOrderId || !selectedCourier) {
        return res.status(400).json({ message: "Missing required fields" });
    }

    const order_placer = await Order.findOne({ orderId: selectedOrderId });
    if (!order_placer) {
        return res.status(404).json({ success: false, message: "Order not found" });
    }

    // 2. Logic to choose between Payload Dimensions vs Database Dimensions
    let finalDimensions = {};

    if (dimensions && dimensions.length && dimensions.width && dimensions.height) {
        // Use dimensions from frontend (User edited)
        finalDimensions = {
            length: Number(dimensions.length),
            width: Number(dimensions.width),
            height: Number(dimensions.height)
        };
    } else {
        // Fallback: Calculate from database items (Original logic)
        const dbDims = await getMaxDimensions(order_placer.orderItems);
        finalDimensions = {
            length: dbDims.maxLength,
            width: dbDims.maxBreadth,
            height: dbDims.maxHeight
        };
    }

    const data = {
        origin: {
            company: "Comapny_name",
            name: "Admin_name", // Contact person's name (could also map from your DB if needed)
            email: "Email@hello.com",
            phone: "0000000000",
            country: "IN",
            street: "Bakers Street",
            district: "other",
            city: "Udaipur",
            state: "RJ",
            country: "IN",
            postalCode: "313001",
            reference: ""
        },
        destination: {
            name: `${order_placer.customer_details.firstname} ${order_placer.customer_details.lastname}`,
            company: "",
            email: order_placer.customer_details.customer_email,
            phone: order_placer.customer_details.customer_phone,
            street: order_placer.shippingInfo.fullAddress,
            number: "",
            district: "other",
            city: order_placer.shippingInfo.city,
            state: indiaStateCodes[order_placer.shippingInfo.state] || order_placer.shippingInfo.state,
            country: "IN",
            postalCode: order_placer.shippingInfo.pincode,
            reference: ""
        },
        packages: [
            {
                content: "Ayurvedic Medicine",
                amount: order_placer.orderItems.length,
                type: "box",
                dimensions: {
                    // 3. Use the resolved finalDimensions here
                    length: finalDimensions.length,
                    width: finalDimensions.width,
                    height: finalDimensions.height
                },
                additionalServices: [
                    order_placer.isCOD ? { data: { amount: order_placer.order_amount || 0 }, service: "cash_on_delivery" }
                        : null
                ].filter(Boolean),
                weight: order_placer.order_weight,
                insurance: 0,
                declaredValue: order_placer.order_amount,
                weightUnit: "KG",
                lengthUnit: "CM"
            }
        ],
        shipment: {
            carrier: selectedCourier.carrier,
            service: selectedCourier.service,
            type: 1
        },
        settings: {
            printFormat: "PDF",
            printSize: "STOCK_4X6",
            comments: "Order from e-commerce"
        }
    };

    try {
        const response = await axios.post(
            `https://api.envia.com/ship/generate/`,
            data,
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${process.env.ENVIA_TOKEN_PROD}`
                },
                maxBodyLength: Infinity
            }
        );

        // Extract needed info from Envia's response
        const enviaData = response.data?.data?.[0];
        if (!enviaData) {
            return res.status(500).json({
                message: "No shipment data returned from Envia"
            });
        }

        const { shipmentId, trackingNumber, trackUrl } = enviaData;

        // Update the order with shipment info
        const updatedOrder = await Order.findOneAndUpdate(
            { orderId: selectedOrderId },
            {
                shipment_id: shipmentId,
                tracking_id: trackingNumber,
                tracking_link: trackUrl
            },
            { new: true }
        );

        // Optionally: return the updated order in response
        return res.status(200).json({
            message: "Shipment created and order updated successfully",
            enviaResponse: enviaData,
            updatedOrder
        });
    } catch (error) {
        console.error("Failed to Create Envia Shipment:", error.response?.data || error.message);
        res.status(500).json({
            message: "Failed to Create Envia Shipment",
            error: error.response?.data || error.message
        });
    }
});

const updateOrderStatusManual = asyncHandler(async (req, res) => {
    try {
        const { orderId, status } = req.body;

        // 1. Validation: Basic Input
        if (!orderId || !status) {
            return res.status(400).json({
                success: false,
                message: "Order ID and Status are required."
            });
        }

        // 2. Validation: Enum Check
        const validStatuses = [
            'Pending', 'Processing', 'Shipped',
            'In-Transit', 'Delivered', 'Cancelled', 'Returned'
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Allowed values are: ${validStatuses.join(', ')}`
            });
        }

        // 3. Find the order
        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        // 4. Update the status
        order.status = status;

        // 5. Special Logic: If Delivered
        if (status === 'Delivered') {
            order.deliveredAt = Date.now();

            // If it was Cash on Delivery (COD) and not paid yet, mark as paid
            if (order.paymentMethod === 'COD' && !order.isPaid) {
                order.isPaid = true;
                order.paidAt = Date.now();
            }
        }

        // 6. Special Logic: If Cancelled (Optional)
        // if (status === 'Cancelled') { ... }

        // 7. Save with Validation Skipped
        // This fixes "Path `bill_amount` is required" by only saving changed fields
        // without re-validating the entire historical document.
        await order.save({ validateBeforeSave: false });

        return res.status(200).json({
            success: true,
            message: `Order status updated to ${status}`,
            order,
        });

    } catch (error) {
        console.error("Error updating order status:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message
        });
    }
});

const updateOrderStatusEnvia = asyncHandler(async (req, res) => {
    console.log(req.body)
    res.status(200).json({})
});





export { generateShpRcktToken, listAvailableCouriers, createShipment, listAvailableCouriersdelhivery, updateOrderStatusManual, updateOrderStatusEnvia };
