import { gemini } from "../config/gemini.js";

let warnedUnavailable = false;

function parseJson(text) {
  const clean = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const value = JSON.parse(clean);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("AI response must be a JSON object");
  }
  return value;
}

export async function generateGeminiJson(prompt, parts = []) {
  if (!gemini) {
    if (!warnedUnavailable) {
      console.warn("Gemini is not configured; deterministic fallback responses will be used.");
      warnedUnavailable = true;
    }
    return null;
  }

  try {
    const result = await gemini.generateContent([{ text: prompt }, ...parts]);
    return parseJson(result.response.text());
  } catch (error) {
    console.error("Gemini request failed; using deterministic fallback.", error.message);
    return null;
  }
}
