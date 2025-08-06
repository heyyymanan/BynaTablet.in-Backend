import { Router } from "express";
import { loginUser, refreshAccessTokenuser, registerUser } from "../controllers/user2.controller.js";
import { upload } from "../middlewares/multer.middleware.js"
import { isAuthenticated} from "../middlewares/userAuth.middleware.js";
import { getOrders, getProfile, getWishlist, logoutUser } from "../controllers/user.controller.js";
import { createOrder } from "../controllers/order.controller.js";




const router = Router()


router.route("/register").post(upload.fields([{ name: "avatar", maxCount: 1 }]), registerUser)

router.route("/login").post(loginUser)

//secured routes
router.route("/create-order").post(isAuthenticated,createOrder)
router.route("/profile").get(isAuthenticated, getProfile)
router.route("/orders").get(isAuthenticated, getOrders)
router.route("/wishlist").get(isAuthenticated, getWishlist)
router.route("/logout").post(isAuthenticated, logoutUser)

//unsecured routes

router.route("/refresh-token").get(refreshAccessTokenuser)

        


export default router;