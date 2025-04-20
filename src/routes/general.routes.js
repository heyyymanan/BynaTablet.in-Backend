import { Router } from "express";
import { showProduct } from "../controllers/product.controller.js";
const router = Router()


router.route("/fetch-product").get(showProduct)


export default router;