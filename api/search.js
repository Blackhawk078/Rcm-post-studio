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
Search the live web for the latest, verified 2026-2027 facts, exact dollar amounts, percentages, CPT/HCPCS codes, CMS rule numbers, and effective dates for: "${topic}".

Return ONLY valid JSON (no markdown, no backticks, no explanation) matching this exact structure:
{
  "badge": "SHORT CMS RULE OR YEAR BADGE",
  "title": "MAX 16 CHAR TITLE",
  "subtitle": "Concise descriptive subtitle",
  "stat1Val": "Exact key number (e.g. $1,776 or 24 Hrs)",
  "stat1Lbl": "SHORT STAT 1 LABEL",
  "stat2Val": "Second exact number (e.g. $292 or 72 Hrs)",
  "stat2Lbl": "SHORT STAT 2 LABEL",
  "tagline": "One crisp summary sentence with the core takeaway",
  "midHeading": "KEY CHANGES FOR PROVIDERS & PLANS",
  "card1Title": "Short title 1",
  "card1Desc": "Specific factual detail with exact numbers/codes",
  "card2Title": "Short title 2",
  "card2Desc": "Specific factual detail with exact numbers/codes",
  "card3Title": "Short title 3",
  "card3Desc": "Specific factual detail with exact numbers/codes",
  "tlHeading": "TIMELINES & MILESTONES",
  "tl1Lbl": "PHASE 1",
  "tl1Val": "Exact date 1",
  "tl1End": "Short milestone description",
  "tl2Lbl": "PHASE 2",
  "tl2Val": "Exact date 2",
  "tl2End": "Short milestone description",
  "chk1": "Specific action item 1 for practices",
  "chk2": "Specific action item 2 for practices",
  "chk3": "Specific action item 3 for practices",
  "impact": "One clear sentence on revenue cycle, billing, or compliance impact",
  "hashtags": "#HealthcareRCM #MedicalBilling #PriorAuthorization #MedawakeLLC"
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || `Gemini API error ${response.status}`
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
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
