import { GoogleGenerativeAI } from "@google/generative-ai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is required");
}

const client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
export const gemini = client.getGenerativeModel({
  model: process.env.GEMINI_MODEL || "gemini-2.5-flash"
});
