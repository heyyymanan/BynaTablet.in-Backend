import { Router } from "express";
import { isAuthenticated} from "../middlewares/userAuth.middleware.js";
import { getOrders, getOrdersByPhone, getProfile, getWishlist, logoutUser,refreshAccessTokenuser } from "../controllers/user.controller.js";
import { createOrder } from "../controllers/order.controller.js";
import { addOrUpdateReview } from "../controllers/product.controller.js";




const router = Router()


//getOrdersByPhone

router.route("/orders/search").post(getOrdersByPhone)





// router.route("/register").post(upload.fields([{ name: "avatar", maxCount: 1 }]), registerUser)

// router.route("/login").post(loginUser)

//secured routes
router.route("/create-order").post(isAuthenticated,createOrder)
router.route("/profile").get(isAuthenticated, getProfile)
// router.route("/orders").get(isAuthenticated, getOrders)
router.route("/wishlist").get(isAuthenticated, getWishlist)
router.route("/logout").post( logoutUser)
router.route("/review/:productId").post(isAuthenticated, addOrUpdateReview)

//unsecured routes

router.route("/refresh-token").get(refreshAccessTokenuser)

        


export default router;