import { fetchAllSkus, shopAllProducts, showProductAtHome, showProductPage } from "../controllers/product.controller.js";
import { confirmOrder, createOrder, viewOrder } from "../controllers/order.controller.js";
import { Router } from "express";
const router = Router()


router.route("/fetch-product").get(showProductAtHome)

router.route("/shop-all").get(shopAllProducts)
 
router.route("/products/:sku").get(showProductPage)

router.route("/fetchsku").get(fetchAllSkus)

router.route("/create-order").post(createOrder)

router.route("/view-orders").get(viewOrder)

router.route("/confirm-order").post(confirmOrder)


export default router;