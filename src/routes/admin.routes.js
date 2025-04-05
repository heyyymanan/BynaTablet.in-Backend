import { Router } from "express";

import {
    registerAdmin,
    loginAdmin,
    refreshAccessTokenadmin,
    logoutAdmin
} from "../controllers/admin.controller.js"

import { createProduct, updateProductDetails } from "../controllers/product.controller.js";
import { verifyadminJWT, authorizeRoles } from "../middlewares/adminauth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router()


// routes

router.post("/register",upload.none(), registerAdmin);
router.post("/login",upload.none(), loginAdmin);
router.post("/logout",upload.none(), logoutAdmin);
router.post("/refresh-token", refreshAccessTokenadmin);

router.post("/create-product",upload.fields([{ name: "image", maxCount: 1 }]), verifyadminJWT, authorizeRoles("admin"), createProduct);
router.post("/update-product",upload.fields([{ name: "image", maxCount: 1 }]), verifyadminJWT, authorizeRoles("admin"), updateProductDetails);


export default router;

