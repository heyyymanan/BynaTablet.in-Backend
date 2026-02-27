import { Router } from "express";
import { isAuthenticated} from "../middlewares/userAuth.middleware.js";
import { getOrders, getOrdersByPhone, getProfile, getWishlist, logoutUser,refreshAccessTokenuser } from "../controllers/user.controller.js";
import { createOrder } from "../controllers/order.controller.js";
import { addOrUpdateReview } from "../controllers/product.controller.js";




const router = Router()


//getOrdersByPhone

router.route("").post(getOrdersByPhone)




// router.route("").post(upload.fields([{ name: "avatar", maxCount: 1 }]), registerUser)

// router.route("").post(loginUser)

//secured routes
router.route("").post(isAuthenticated,createOrder)
router.route("").get(isAuthenticated, getProfile)
// router.route("/orders").get(isAuthenticated, getOrders)
router.route("").get(isAuthenticated, getWishlist)
router.route("").post( logoutUser)
router.route("").post(isAuthenticated, addOrUpdateReview)

//unsecured routes

router.route("").get(refreshAccessTokenuser)

        


export default router;