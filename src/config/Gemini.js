
import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";

// 1. Using the very latest March 2026 Lite model for speed/cost
// 2. Using 2.5 as a stable fallback for when 3.1 is "Busy" (503)
const PRIMARY_MODEL = "gemini-3.1-flash-lite-preview"; 
const FALLBACK_MODEL = "gemini-2.5-flash"; 
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY; // Ensure you generated a NEW key!

const genAI = new GoogleGenerativeAI(API_KEY);

const generationConfig = {
  temperature: 0.7, // Lowered slightly for more consistent responses
  topK: 40,
  topP: 0.95,
  maxOutputTokens: 2048,
};

const safetySettings = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
];

/**
 * Main chat function with built-in 503 error handling
 */
async function runChat(prompt) {
  try {
    // Attempt with the high-performance Gemini 3.1 model
    return await executeQuery(PRIMARY_MODEL, prompt);
  } catch (error) {
    // If server is busy (503) or overloaded, try the stable 2.5 fallback
    if (error.message.includes("503") || error.message.includes("overloaded")) {
      console.warn(`Gemini 3.1 busy, switching to stable ${FALLBACK_MODEL}...`);
      return await executeQuery(FALLBACK_MODEL, prompt);
    }
    
    console.error("Critical API Error:", error.message);
    return "I'm having trouble connecting to my brain right now. Please try again in a moment.";
  }
}

async function executeQuery(modelName, prompt) {
  const model = genAI.getGenerativeModel({ model: modelName });
  const chat = model.startChat({
    generationConfig,
    safetySettings,
    history: [],
  });

  const result = await chat.sendMessage(prompt);
  const response = await result.response;
  return response.text();
}

export default runChat;