import { GoogleGenAI } from "@google/genai";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { topic } = req.body || {};
  if (!topic || !topic.trim()) {
    return res.status(400).json({ error: "Missing topic" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is missing in Vercel." });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
You are a US Healthcare Revenue Cycle Management (RCM), Prior Authorization (PA), and Medical Coding expert.
Generate a detailed, specific, publication-ready 2026-2027 infographic breakdown for: "${topic.trim()}"

Return ONLY a valid JSON object (no markdown fences, no extra text) with this exact structure:
{
  "badge": "SHORT RULE/UPDATE BADGE",
  "title": "SHORT TITLE (max 14 chars)",
  "subtitle": "Clear subtitle for the post",
  "stat1Val": "Key number/date 1",
  "stat1Lbl": "LABEL 1",
  "stat2Val": "Key number/date 2",
  "stat2Lbl": "LABEL 2",
  "tagline": "One punchy summary line.",
  "midHeading": "KEY CHANGES FOR PROVIDERS & PLANS",
  "card1Title": "Card 1 Title",
  "card1Desc": "Specific factual detail with dates/codes (max 95 chars).",
  "card2Title": "Card 2 Title",
  "card2Desc": "Specific factual detail with dates/codes (max 95 chars).",
  "card3Title": "Card 3 Title",
  "card3Desc": "Specific factual detail with dates/codes (max 95 chars).",
  "tlHeading": "TIMELINES & MILESTONES",
  "tl1Lbl": "PHASE 1",
  "tl1Val": "Date/Time",
  "tl1End": "Short milestone outcome",
  "tl2Lbl": "PHASE 2",
  "tl2Val": "Date/Time",
  "tl2End": "Short milestone outcome",
  "chk1": "Action item 1",
  "chk2": "Action item 2",
  "chk3": "Action item 3",
  "impact": "One concise sentence on practice/revenue impact.",
  "hashtags": "#HealthcareRCM #MedicalBilling #PriorAuthorization #MedawakeLLC"
}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt
    });

    const rawText = (response.text || "").trim();
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(502).json({ error: "Invalid JSON returned.", raw: rawText });
    }

    const posterData = JSON.parse(jsonMatch[0]);
    return res.status(200).json({ data: posterData });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Generation failed." });
  }
}
