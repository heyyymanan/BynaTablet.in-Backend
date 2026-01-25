import axios from "axios";
import { asyncHandler } from "../utils/asyncHandler.js";

export const sendWhatsappMessage = async (authKey, phoneNumbers, integrated_number, customer_details, orderNum) => {
  const myHeaders = new Headers();
  myHeaders.append("Content-Type", "application/json");
  myHeaders.append("authkey", authKey);

  var raw = JSON.stringify({
    integrated_number: integrated_number,
    content_type: "template",
    payload: {
      messaging_product: "whatsapp",
      type: "template",
      template: {
        name: "order_confirmation",
        language: {
          code: "en_GB",
          policy: "deterministic"
        },
        namespace: "6b1c838a_f5b0_48d9_877e_f70c9ae09882",
        to_and_components: [
          {
            to: phoneNumbers,
            components: {
              "body_1": {
                "type": "text",
                "value": `${customer_details.firstname}`
              },
              "body_2": {
                "type": "text",
                "value": `${orderNum}`
              }
            }
          }
        ]
      }
    }
  });


  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: raw,
    redirect: 'follow'
  };

  try {
    const response = await fetch("https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/", requestOptions);
    const result = await response.json(); // parse JSON
    console.log("✅ WhatsApp message sent:");
    return result;
  } catch (error) {
    console.error("❌ Error sending WhatsApp message:", error);
    throw error;
  }
};

export const verifyPhoneOTP = asyncHandler(async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ success: false, message: "Missing OTP token" });
  }

  // console.log(token)

  try {
    const response = await axios.post(
      "https://control.msg91.com/api/v5/widget/verifyAccessToken",
      {
        authkey: process.env.MSG91_AUTH_KEY,
        "access-token": token,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }
    );

    const result = response.data;
    // console.log(result)

    if (result && result.type === "success") {
      const mobile = result?.message || result?.data?.message;

      if (!mobile) {
        return res.status(400).json({
          success: false,
          message: "Mobile number not found in verification result",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Phone verified successfully ✅",
        verified: true,
        mobile,
      });
    }

    return res.status(401).json({
      success: false,
      message: "OTP verification failed",
      verified: false,
      result,
    });
  } catch (error) {
    console.error("❌ OTP Verification Error:", error?.response?.data || error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error?.response?.data || error.message,
    });
  }
});


