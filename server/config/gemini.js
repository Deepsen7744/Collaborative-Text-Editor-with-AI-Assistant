const { GoogleGenAI } = require('@google/genai');

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
let genAI = null;

const initializeGemini = () => {
  if (!process.env.GEMINI_API_KEY) {
    console.warn('⚠️  GEMINI_API_KEY not set. AI features will be disabled.');
    return null;
  }

  try {
    genAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
    console.log(`✅ Google Gemini client initialized (model: ${DEFAULT_MODEL})`);
    return genAI;
  } catch (error) {
    console.error('Error initializing Gemini:', error.message);
    return null;
  }
};

const getGeminiClient = () => {
  if (!genAI) {
    genAI = initializeGemini();
  }

  if (!genAI) {
    throw new Error('Gemini AI not initialized. Please check your API key.');
  }

  return genAI;
};

const getModelName = () => DEFAULT_MODEL;

module.exports = {
  initializeGemini,
  getGeminiClient,
  getModelName,
  DEFAULT_MODEL,
};


