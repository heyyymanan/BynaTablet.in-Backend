import { Router } from "express";
import { shopAllProducts, showProductAtHome, showProductPage } from "../controllers/product.controller.js";
// import { makeOrder } from "../controllers/order.controller.js";
const router = Router()


router.route("/fetch-product").get(showProductAtHome)

router.route("/shop-all").get(shopAllProducts)
 
router.route("/products/:sku").get(showProductPage)

// router.route("/products/make-order").get(makeOrder)


export default router;