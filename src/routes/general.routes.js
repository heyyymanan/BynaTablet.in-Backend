import { fetchAllSkus, shopAllProducts, showProductAtHome, showProductPage } from "../controllers/product.controller.js";
import { confirmOrder, createGuestOrder, orderShprcktWebhook } from "../controllers/order.controller.js";
import { Router } from "express";
import { completeOnboard, getReturningCustomer, verifyOTP } from "../controllers/user.controller.js";
import { Test } from "../controllers/tests.controller.js";
import { listAvailableCouriers, listAvailableCouriersdelhivery } from "../controllers/shiping.controller.js";
import { getProductsByCollectionId, getShiprocketCollections, getShiprocketProducts } from "../controllers/shiprocket.controller.js";
import { generateAccessToken } from "../controllers/shprkt_checkout.controller.js";
import { getShippingCharge } from "../controllers/shippingLogistics.controller.js";
import { verifyPhoneOTP } from "../controllers/msg91.controller.js";
import { trackCheckoutEvent } from "../controllers/tracker.controller.js";

const router = Router()


// Guest Checkout
router.route("").get(getReturningCustomer);
router.route("").post(trackCheckoutEvent)
router.route("").post(createGuestOrder)
router.route("").post(verifyPhoneOTP)
router.route("").get(getShippingCharge)
router.get("", (req, res) => {
  res.sendStatus(200);
});



// -----------------------------------------------------------------------------------------------------------------------------------------
router.route("").get(showProductAtHome)

router.route("").post(orderShprcktWebhook)

router.route("").get(shopAllProducts)



 
router.route("").get(showProductPage)

router.route("").get(fetchAllSkus)



router.route("").post(confirmOrder) // NOT USED ?

router.route("").post(listAvailableCouriers)

router.route("").post(listAvailableCouriersdelhivery) // needed for frontend

router.route("").post(Test)

router.route("").post(verifyOTP)

router.route("").put(completeOnboard)

// ----------------------------------------------------------------------------------------------------------------- SHipRocket Checkout API---------------------------------

router.get("", getShiprocketProducts);

router.get("", getShiprocketCollections);

router.get("", getProductsByCollectionId);

// --------------------------------------------------------------------------

router.post("", generateAccessToken);


export default router;