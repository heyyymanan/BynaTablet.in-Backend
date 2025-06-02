import { Router } from "express";

import { initPayment, verifyPayment } from "../controllers/payment.controller.js";


const router = Router()

router.route("/init-payment").get(initPayment)
router.route("/verify-payment").get(verifyPayment)









export default router;