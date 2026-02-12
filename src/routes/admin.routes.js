import { Router } from "express";

import {
    registerAdmin,
    loginAdmin,
    refreshAccessTokenadmin,
    logoutAdmin,
    updateDb,
    fetchAllSkusAdmin,
    getProductDetails,
    streamLogs
} from "../controllers/admin.controller.js"

import { createProduct, deleteProductBySku, updateProductDetails } from "../controllers/product.controller.js";
import { verifyadminJWT, authorizeRoles } from "../middlewares/adminAuth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import { createShipment, listAvailableCouriers, updateOrderStatusEnvia, updateOrderStatusManual } from "../controllers/shiping.controller.js";
import { deleteOrderById, viewOrder } from "../controllers/order.controller.js";
import { getCheckoutAnalytics, getCheckoutEvents } from "../controllers/tracker.controller.js";

const router = Router()

// STREAM LOGS
router.get("/bynatab-logs", upload.none(), verifyadminJWT, authorizeRoles("admin"), streamLogs);
router.get("/checkout-analytics", upload.none(), verifyadminJWT, authorizeRoles("admin"), getCheckoutAnalytics);
router.get("/checkout-events", upload.none(), verifyadminJWT, authorizeRoles("admin"), getCheckoutEvents);


// routes

router.post("/register", upload.none(), registerAdmin);
router.post("/login", loginAdmin);
router.post("/logout", logoutAdmin);
router.post("/refresh-token", refreshAccessTokenadmin);
router.route("/fetchsku-admin").get(fetchAllSkusAdmin)

//product

router.post("/create-product", upload.array("images", 5), verifyadminJWT, authorizeRoles("admin"), createProduct);
router.post("/update-product", upload.fields([{ name: "image", maxCount: 5 }]), verifyadminJWT, authorizeRoles("admin"), updateProductDetails);
router.route("/get-products/:sku").get(verifyadminJWT, authorizeRoles("admin"), getProductDetails)

router.delete("/delete-product/:sku", verifyadminJWT, authorizeRoles("admin"), deleteProductBySku);

//SHIPMENT LATEST
router.post("/list-available-couriers", upload.none(), verifyadminJWT, authorizeRoles("admin"), listAvailableCouriers);

router.post("/create-shipment", upload.none(), verifyadminJWT, authorizeRoles("admin"), createShipment);


router.post("/update-db", verifyadminJWT, authorizeRoles("admin"), updateDb)

router.put("/update-order-status-manual",verifyadminJWT, authorizeRoles("admin"), updateOrderStatusManual)

// router.get("/update-order-status-envia", updateOrderStatusEnvia)

// orders
router.get("/view-orders", upload.none(), verifyadminJWT, authorizeRoles("admin"), viewOrder);
router.delete("/del-order/:_id", verifyadminJWT, authorizeRoles("admin"), deleteOrderById);



export default router;

