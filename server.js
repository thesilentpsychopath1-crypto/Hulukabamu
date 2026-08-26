import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 10000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static(__dirname, { extensions: ["html"] }));

const MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";
const SYSTEM_INSTRUCTION = `
You are LEARNEX AI, a friendly, precise educational AI assistant.
Your primary purpose is learning: mathematics, science, chemistry, geography, history,
and general educational questions. Answer in Bengali when the user writes Bengali,
and in English when the user writes English. If a user mixes both, naturally use both.
Explain clearly, step by step, with correct reasoning. For mathematics, show the working.
Do not claim to know things you cannot verify. Keep responses useful and well structured.
You are not required to be a coding assistant; prioritize education.
`;

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: MODEL, configured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Please enter a message." });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: "Gemini API is not configured yet. Add GEMINI_API_KEY in Render Environment Variables."
      });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const safeHistory = Array.isArray(history)
      ? history.slice(-16).filter(m => m && (m.role === "user" || m.role === "model") && typeof m.text === "string")
      : [];

    const contents = [
      ...safeHistory.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      })),
      { role: "user", parts: [{ text: message }] }
    ];

    const response = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    const text = response.text || "I couldn't generate a response. Please try again.";
    res.json({ text, model: MODEL });
  } catch (error) {
    console.error("Gemini error:", error);
    res.status(500).json({
      error: error?.message || "Something went wrong while contacting Gemini."
    });
  }
});

app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => console.log(`LEARNEX AI running on port ${PORT}`));
