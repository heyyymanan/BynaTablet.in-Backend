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
    console.log("✅ WhatsApp message sent:", result);
    return result;
  } catch (error) {
    console.error("❌ Error sending WhatsApp message:", error);
    throw error;
  }
};
