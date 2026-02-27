import axios from "axios";
import { asyncHandler } from "../utils/asyncHandler.js";

export const Test = asyncHandler(async (req, res) => {
    try {
        const data ={
            origin: {
                number: "",
                postalCode: "313001",
                company: "Comapny_name",
                name: "Admin_name", // Contact person's name (could also map from your DB if needed)
                email: "Email@hello.com",
                phone: "0000000000",
                country: "IN",
                street: "Bakers Street",
                district: "other",
                city: "Udaipur",
                state: "RJ",
                category: 1, // 1 = residential, 2 = commercial
                reference: ""
            },
            destination: {
                number: "",
                postalCode: "302001",
                company: "Tendencys",
                name: "K K", // Contact person's name
                email: "kktest@gmail.com",
                phone: "8180808080",
                country: "IN",
                street: "Jaipur",
                district: "other",
                city: "Jaipur",
                state: "RJ",
                category: 1
            },
            packages: [
                {
                    type: "envelope",
                    content: "Accesorios",
                    amount: 1,
                    name: "Paquete Capacitacion",
                    declaredValue: 0,
                    lengthUnit: "CM",
                    weightUnit: "KG",
                    weight: 0.5,
                    dimensions: {
                        length: 20,
                        width: 2,
                        height: 15
                    },
                    additionalServices: [
                        {
                            data: { amount: 2000 },
                            service: "cash_on_delivery"
                        },
                        {
                            data: { amount: 2000 },
                            service: "insurance"
                        }
                    ]
                }
            ],
            settings: {
                printFormat: "PDF",
                printSize: "STOCK_4X6",
                currency: "INR", // Correct currency for India
                comments: ""
            },
            shipment: {
                type: 1,
                import: 0,
                carrier: "delhivery" // Use a valid Envia carrier for India
            }
        };
        const token = process.env.ENVIA_TOKEN
        console.log(token)

        const response = await axios.post(
            "https://api-test.envia.com/ship/rate/",
            data,
            {
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${process.env.ENVIA_TOKEN}`
                },
                maxBodyLength: Infinity
            }
        );

        console.log(response.data)
        res.status(200).json(response.data);
    } catch (error) {
        console.error(error.response?.data || error.message);
        res.status(500).json({ error: error.response?.data || "Server error" });
    }
});
