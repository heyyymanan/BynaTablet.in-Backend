import { fetchAllSkus, shopAllProducts, showProductAtHome, showProductPage } from "../controllers/product.controller.js";
import { confirmOrder, viewOrder } from "../controllers/order.controller.js";
import { Router } from "express";
import { completeOnboard, verifyOTP } from "../controllers/user.controller.js";

const router = Router()


router.route("/fetch-product").get(showProductAtHome)

router.route("/shop-all").get(shopAllProducts)
 
router.route("/products/:sku").get(showProductPage)

router.route("/fetchsku").get(fetchAllSkus)



router.route("/view-orders").get(viewOrder)

router.route("/confirm-order").post(confirmOrder)

router.route("/msg91verifyotp").post(verifyOTP)

router.route("/completeonboarding").put(completeOnboard)



export default router;