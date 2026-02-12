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
router.route("/get-exsisting-customer").get(getReturningCustomer);
router.route("/track").post(trackCheckoutEvent)
router.route("/create-order-guest").post(createGuestOrder)
router.route("/verify-phone-otp").post(verifyPhoneOTP)
router.route("/get-shipping-charge").get(getShippingCharge)
router.get("/health", (req, res) => {
  res.sendStatus(200);
});



// -----------------------------------------------------------------------------------------------------------------------------------------
router.route("/fetch-product").get(showProductAtHome)

router.route("/create-order-shprcktWebhook").post(orderShprcktWebhook)

router.route("/shop-all").get(shopAllProducts)



 
router.route("/products/:sku").get(showProductPage)

router.route("/fetchsku").get(fetchAllSkus)



router.route("/confirm-order").post(confirmOrder) // NOT USED ?

router.route("/list-available-couriers").post(listAvailableCouriers)

router.route("/list-available-couriers-delhivery").post(listAvailableCouriersdelhivery) // needed for frontend

router.route("/test").post(Test)

router.route("/msg91verifyotp").post(verifyOTP)

router.route("/completeonboarding").put(completeOnboard)

// ----------------------------------------------------------------------------------------------------------------- SHipRocket Checkout API---------------------------------

router.get("/shiprocket/fetch-products", getShiprocketProducts);

router.get("/shiprocket/collections", getShiprocketCollections);

router.get("/shiprocket/products-by-collection", getProductsByCollectionId);

// --------------------------------------------------------------------------

router.post("/shiprocket/generate-access-token", generateAccessToken);


export default router;