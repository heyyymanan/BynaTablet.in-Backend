import { asyncHandler } from "../utils/asyncHandler.js"
import { Cashfree, CFEnvironment } from "cashfree-pg";
import * as crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const cashfree = new Cashfree(
    CFEnvironment.SANDBOX,
    process.env.CLIENT_ID,
    process.env.CLIENT_SECRET
);




const initPayment = asyncHandler(async (req, res) => {

    try {

        var request = {
		order_amount,
		order_currency: "INR",
        order_id,
		customer_details: {
			customer_id,
			customer_name: firstName,
			customer_email,
			customer_phone,
		},
		order_meta: {
			return_url:
				"https://test.cashfree.com/pgappsdemos/return.php?order_id=order_123",
		},
		order_note: "",
	};

	cashfree
		.PGCreateOrder(request)
		.then((response) => {
			var a = response.data;
			console.log(a);
		})


        
		.catch((error) => {
			console.error("Error setting up order request:", error.response.data);
		});


    } catch (error) {
        console.log(error);
    }


});

const verifyPayment = asyncHandler(async (req, res) => {

    try {

        let {
            orderId
        } = req.body;

        Cashfree.PGOrderFetchPayments("2023-08-01", orderId).then((response) => {

            res.json(response.data);
        }).catch(error => {
            console.error(error.response.data.message);
        })


    } catch (error) {
        console.log(error);
    }
})

export { verifyPayment, initPayment }