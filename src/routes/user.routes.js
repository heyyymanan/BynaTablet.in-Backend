import { Router } from "express";
import { loginUser, logoutUser, refreshAccessTokenuser, registerUser } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.middleware.js"
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
    registerAdmin,
    loginAdmin,
    refreshAccessTokenadmin,
    logoutAdmin
} from "../controllers/admin.controller.js"

import { createProduct } from "../controllers/product.controller.js";
import { verifyadminJWT, authorizeRoles } from "../middlewares/adminauth.middleware.js";

const router = Router()


router.route("/register").post(upload.fields([{ name: "avatar", maxCount: 1 }]), registerUser)

router.route("/login").post(loginUser)

//secured routes
router.route("/logout").post(verifyJWT, logoutUser)
router.route("/refresh-token").post(refreshAccessTokenuser)
        
router.post("/admin/register", registerAdmin);
router.route("/admin/reg").post(registerAdmin)

router.post("/admin/login", loginAdmin);
router.post("/admin/refresh-token", refreshAccessTokenadmin);
router.post("/admin/logout", logoutAdmin);

router.post("/admin/create-product", verifyadminJWT, authorizeRoles("admin"), createProduct);

export default router;