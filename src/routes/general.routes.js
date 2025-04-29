import { Router } from "express";
import { shopAllProducts, showProductAtHome, showProductPage } from "../controllers/product.controller.js";
const router = Router()


router.route("/fetch-product").get(showProductAtHome)

router.route("/shop-all").get(shopAllProducts)
 
router.route("/products/:sku").get(showProductPage)


export default router;