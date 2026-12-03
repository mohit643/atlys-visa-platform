import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
const placeholderKey = !apiKey || /(?:demo|dummy|placeholder|example|your[_ -]?key|replace[_ -]?me)/i.test(apiKey);

export const geminiConfigured = !placeholderKey;
export const gemini = geminiConfigured
  ? new GoogleGenerativeAI(apiKey).getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash"
  })
  : null;
