import { Router } from "express";
import { showProductAtHome, showProductPage } from "../controllers/product.controller.js";
const router = Router()


router.route("/fetch-product").get(showProductAtHome)


 
router.route("/products/:sku").get(showProductPage)


export default router;