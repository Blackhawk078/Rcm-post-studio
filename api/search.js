export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { topic } = req.body || {};
  if (!topic || !String(topic).trim()) {
    return res.status(400).json({ error: "Topic is required" });
  }

  const serpKey = process.env.SERPAPI_KEY;
  if (!serpKey) {
    return res.status(500).json({ error: "SERPAPI_KEY is missing in Vercel Environment Variables." });
  }

  const trimText = (str, max) => {
    const clean = String(str || "").replace(/\s+/g, " ").trim();
    if (!clean) return "";
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max);
    const lastSpace = cut.lastIndexOf(" ");
    const safe = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
    return safe.replace(/[.,;:\-–—]+$/, "") + "...";
  };

  try {
    const queryText = String(topic).trim();
    const url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(queryText)}&gl=us&hl=en&api_key=${serpKey}`;

    const searchResp = await fetch(url);
    const searchData = await searchResp.json();

    if (!searchResp.ok || searchData.error) {
      return res.status(searchResp.status || 500).json({
        error: searchData.error || `SerpApi error ${searchResp.status}`
      });
    }

    const results = searchData.organic_results || [];
    const r = (i) => results[i] || { title: "", snippet: "", link: "" };
    const allText = results.map((x) => `${x.title || ""} ${x.snippet || ""}`).join(" ");

    // Extract real dollar figures / percentages / years from the search text
    const moneyMatches = [...new Set(allText.match(/\$[\d,]+(?:\.\d{1,2})?/g) || [])];
    const pctMatches = [...new Set(allText.match(/\d+(?:\.\d+)?%/g) || [])];
    const yearMatch = allText.match(/\b202[6-9]\b/)?.[0] || "2027";
    const cmsRuleMatch = allText.match(/CMS-\d{4}-[A-Z0-9]+/i)?.[0]?.toUpperCase();

    const stat1Val = moneyMatches[0] || pctMatches[0] || `CY ${yearMatch}`;
    const stat1Lbl = moneyMatches[0] ? "KEY RATE / AMOUNT" : pctMatches[0] ? "KEY PERCENTAGE" : "POLICY YEAR";

    const stat2Val = moneyMatches[1] || pctMatches[1] || "Jan 1, " + yearMatch;
    const stat2Lbl = moneyMatches[1] ? "UPDATED FIGURE" : pctMatches[1] ? "CHANGE / RATE" : "EFFECTIVE TARGET";

    const topAnswer =
      searchData.answer_box?.answer ||
      searchData.answer_box?.snippet ||
      searchData.knowledge_graph?.description ||
      r(0).snippet ||
      "";

    const getHost = (link) => {
      try { return new URL(link).hostname.replace(/^www\./, "").toUpperCase(); }
      catch { return "CMS.GOV"; }
    };

    const posterData = {
      badge: cmsRuleMatch ? `${cmsRuleMatch} • ${yearMatch} UPDATE` : `CMS & RCM • ${yearMatch} UPDATE`,
      title: queryText.toUpperCase().length <= 28
        ? queryText.toUpperCase()
        : trimText(queryText.toUpperCase(), 28),
      subtitle: r(0).title
        ? trimText(r(0).title, 78)
        : `What practices need to know for ${queryText}.`,
      stat1Val,
      stat1Lbl,
      stat2Val,
      stat2Lbl,
      tagline: topAnswer
        ? trimText(topAnswer, 130)
        : `Key regulatory and billing updates practices need to prepare for ${queryText}.`,
      midHeading: "KEY CHANGES FOR PROVIDERS & PLANS",
      card1Title: "Key Update",
      card1Desc: r(0).snippet ? trimText(r(0).snippet, 150) : "Review official payer policy guidance.",
      card2Title: "Coding & Billing",
      card2Desc: r(1).snippet ? trimText(r(1).snippet, 150) : "Align templates, modifiers, and edits.",
      card3Title: "Revenue Impact",
      card3Desc: r(2).snippet ? trimText(r(2).snippet, 150) : "Monitor claims, denials, and collections.",
      tlHeading: "SOURCES & EFFECTIVE TIMELINES",
      tl1Lbl: "PRIMARY",
      tl1Val: r(0).link ? getHost(r(0).link) : "CMS.GOV",
      tl1End: `Review final guidance for ${yearMatch}`,
      tl2Lbl: "SECONDARY",
      tl2Val: r(1).link ? getHost(r(1).link) : "MEDICARE.GOV",
      tl2End: "Audit workflows & train billing staff",
      chk1: r(3).snippet ? trimText(r(3).snippet, 110) : `Verify official policy updates for ${queryText}`,
      chk2: r(4).snippet ? trimText(r(4).snippet, 110) : "Update EHR templates, fee schedules, and claim scrubbers",
      chk3: r(5).snippet ? trimText(r(5).snippet, 110) : "Educate providers, coders, and track denial trends weekly",
      impact: topAnswer
        ? trimText(topAnswer, 165)
        : `Proactive preparation helps practices protect revenue and stay compliant with ${queryText}.`,
      hashtags: "#HealthcareRCM #MedicalBilling #PriorAuthorization #MedawakeLLC"
    };

    return res.status(200).json({ data: posterData });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
