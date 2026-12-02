import Razorpay from "razorpay";

const required = ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"];
if (required.some((key) => !process.env[key])) {
  throw new Error("Razorpay credentials are required");
}

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

export default razorpay;
