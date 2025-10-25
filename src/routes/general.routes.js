import { fetchAllSkus, shopAllProducts, showProductAtHome, showProductPage } from "../controllers/product.controller.js";
import { confirmOrder, viewOrder } from "../controllers/order.controller.js";
import { Router } from "express";
import { completeOnboard, verifyOTP } from "../controllers/user.controller.js";
import { Test } from "../controllers/tests.controller.js";
import { listAvailableCouriers, listAvailableCouriersdelhivery } from "../controllers/shiping.controller.js";
import { getProductsByCollectionId, getShiprocketCollections, getShiprocketProducts } from "../controllers/shiprocket.controller.js";

const router = Router()


router.route("/fetch-product").get(showProductAtHome)

router.route("/shop-all").get(shopAllProducts)
 
router.get("/shiprocket/fetch-products", getShiprocketProducts);

router.get("/shiprocket/collections", getShiprocketCollections);

router.get("/shiprocket/products-by-collection", getProductsByCollectionId);

router.route("/products/:sku").get(showProductPage)

router.route("/fetchsku").get(fetchAllSkus)





router.route("/view-orders").get(viewOrder)

router.route("/confirm-order").post(confirmOrder)

router.route("/list-available-couriers").post(listAvailableCouriers)

router.route("/list-available-couriers-delhivery").post(listAvailableCouriersdelhivery) // needed for frontend

router.route("/test").post(Test)

router.route("/msg91verifyotp").post(verifyOTP)

router.route("/completeonboarding").put(completeOnboard)



export default router;