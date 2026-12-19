export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { topic } = req.body || {};
  if (!topic || !String(topic).trim()) {
    return res.status(400).json({ error: "Topic is required" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is missing in Vercel Environment Variables." });
  }

  const prompt = `
You are a US Healthcare Revenue Cycle Management (RCM), Prior Authorization (PA), and Medical Coding researcher.
Search Google for the most current, verified facts, exact numbers, CPT/HCPCS codes, CMS rule numbers, and effective dates for ANY topic the user asked about: "${topic}".

Fit the REAL extracted facts neatly into this JSON structure so it renders cleanly on a 1200x1500 LinkedIn poster. Never return generic filler text—always use real numbers, dates, and policy details from the search results.

Return ONLY valid JSON (no markdown, no backticks, no explanation):
{
  "badge": "SHORT RULE / YEAR BADGE (max 28 chars)",
  "title": "SHORT PUNCHY TITLE (max 16 chars)",
  "subtitle": "Clear subtitle describing the exact update",
  "stat1Val": "Key number/date #1 (max 10 chars)",
  "stat1Lbl": "LABEL FOR STAT 1 (max 22 chars)",
  "stat2Val": "Key number/date #2 (max 10 chars)",
  "stat2Lbl": "LABEL FOR STAT 2 (max 22 chars)",
  "tagline": "One crisp takeaway sentence with real facts",
  "midHeading": "KEY DETAILS & CHANGES",
  "card1Title": "Short heading 1 (max 22 chars)",
  "card1Desc": "Specific factual detail with exact numbers/codes (max 95 chars)",
  "card2Title": "Short heading 2 (max 22 chars)",
  "card2Desc": "Specific factual detail with exact numbers/codes (max 95 chars)",
  "card3Title": "Short heading 3 (max 22 chars)",
  "card3Desc": "Specific factual detail with exact numbers/codes (max 95 chars)",
  "tlHeading": "TIMELINES & MILESTONES",
  "tl1Lbl": "PHASE 1",
  "tl1Val": "Exact date 1",
  "tl1End": "Short milestone summary",
  "tl2Lbl": "PHASE 2",
  "tl2Val": "Exact date 2",
  "tl2End": "Short milestone summary",
  "chk1": "Actionable step 1 based on this topic",
  "chk2": "Actionable step 2 based on this topic",
  "chk3": "Actionable step 3 based on this topic",
  "impact": "One clear sentence on revenue cycle, billing, or compliance impact",
  "hashtags": "#HealthcareRCM #MedicalBilling #PriorAuthorization #MedawakeLLC"
}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

  async function callGemini(useSearch) {
    const body = { contents: [{ parts: [{ text: prompt }] }] };
    if (useSearch) body.tools = [{ google_search: {} }];
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const d = await r.json();
    return { ok: r.ok, status: r.status, data: d };
  }

  try {
    let result = await callGemini(true);
    if (!result.ok) {
      result = await callGemini(false);
    }

    if (!result.ok) {
      return res.status(result.status).json({
        error: result.data?.error?.message || `Gemini API error ${result.status}`
      });
    }

    const rawText = result.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = rawText.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1) {
      return res.status(502).json({ error: "Model did not return valid JSON." });
    }

    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    return res.status(200).json({ data: parsed });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
