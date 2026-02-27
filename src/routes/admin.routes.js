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
router.get("", upload.none(), verifyadminJWT, authorizeRoles("admin"), streamLogs);
router.get("", upload.none(), verifyadminJWT, authorizeRoles("admin"), getCheckoutAnalytics);
router.get("", upload.none(), verifyadminJWT, authorizeRoles("admin"), getCheckoutEvents);


// routes

router.post("", upload.none(), registerAdmin);
router.post("", loginAdmin);
router.post("", logoutAdmin);
router.post("", refreshAccessTokenadmin);
router.route("").get(fetchAllSkusAdmin)

//product

router.post("", upload.array("images", 5), verifyadminJWT, authorizeRoles("admin"), createProduct);
router.post("", upload.fields([{ name: "image", maxCount: 5 }]), verifyadminJWT, authorizeRoles("admin"), updateProductDetails);
router.route("").get(verifyadminJWT, authorizeRoles("admin"), getProductDetails)

router.delete("", verifyadminJWT, authorizeRoles("admin"), deleteProductBySku);

//SHIPMENT LATEST
router.post("", upload.none(), verifyadminJWT, authorizeRoles("admin"), listAvailableCouriers);

router.post("", upload.none(), verifyadminJWT, authorizeRoles("admin"), createShipment);


router.post("", verifyadminJWT, authorizeRoles("admin"), updateDb)

router.put("",verifyadminJWT, authorizeRoles("admin"), updateOrderStatusManual)

// router.get("/update-order-status-envia", updateOrderStatusEnvia)

// orders
router.get("", upload.none(), verifyadminJWT, authorizeRoles("admin"), viewOrder);
router.delete("", verifyadminJWT, authorizeRoles("admin"), deleteOrderById);



export default router;

