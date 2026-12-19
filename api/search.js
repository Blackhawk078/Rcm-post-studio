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

  // Cuts only on whole words so nothing ends mid-word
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
    const topAnswer =
      searchData.answer_box?.answer ||
      searchData.answer_box?.snippet ||
      searchData.knowledge_graph?.description ||
      r(0).snippet ||
      "";

    const getHost = (link) => {
      try { return new URL(link).hostname.replace(/^www\./, ""); }
      catch { return "Google"; }
    };

    const posterData = {
      badge: "LIVE GOOGLE SEARCH",
      title: queryText.toUpperCase().length <= 28
        ? queryText.toUpperCase()
        : trimText(queryText.toUpperCase(), 28),
      subtitle: r(0).title ? trimText(r(0).title, 85) : `${queryText} — Latest Search Results`,
      stat1Val: `${results.length} Hits`,
      stat1Lbl: "GOOGLE RESULTS",
      stat2Val: "2026–27",
      stat2Lbl: "LIVE WEB DATA",
      tagline: topAnswer ? trimText(topAnswer, 140) : `Top Google findings for ${queryText}.`,
      midHeading: "TOP GOOGLE SEARCH RESULTS",
      card1Title: r(0).title ? trimText(r(0).title, 36) : "Result 1",
      card1Desc: r(0).snippet ? trimText(r(0).snippet, 165) : "No snippet available.",
      card2Title: r(1).title ? trimText(r(1).title, 36) : "Result 2",
      card2Desc: r(1).snippet ? trimText(r(1).snippet, 165) : "No snippet available.",
      card3Title: r(2).title ? trimText(r(2).title, 36) : "Result 3",
      card3Desc: r(2).snippet ? trimText(r(2).snippet, 165) : "No snippet available.",
      tlHeading: "ADDITIONAL SOURCES",
      tl1Lbl: "SOURCE 1",
      tl1Val: r(0).link ? getHost(r(0).link) : "Google",
      tl1End: r(3).title ? trimText(r(3).title, 68) : "Verify latest policy details",
      tl2Lbl: "SOURCE 2",
      tl2Val: r(1).link ? getHost(r(1).link) : "Google",
      tl2End: r(4).title ? trimText(r(4).title, 68) : "Cross-check payer updates",
      chk1: r(3).snippet ? trimText(r(3).snippet, 115) : `Verify official updates for ${queryText}`,
      chk2: r(4).snippet ? trimText(r(4).snippet, 115) : "Cross-check effective dates and codes",
      chk3: r(5).snippet ? trimText(r(5).snippet, 115) : "Update EHR templates if applicable",
      impact: topAnswer ? trimText(topAnswer, 170) : `Live Google Search summary for ${queryText}.`,
      hashtags: "#HealthcareRCM #MedicalBilling #PriorAuthorization #MedawakeLLC"
    };

    return res.status(200).json({ data: posterData });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
