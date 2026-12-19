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

  try {
    const query = encodeURIComponent(String(topic).trim());
    const url = `https://serpapi.com/search.json?engine=google&q=${query}&gl=us&hl=en&api_key=${serpKey}`;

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
      title: String(topic).trim().slice(0, 16).toUpperCase(),
      subtitle: r(0).title ? r(0).title.slice(0, 68) : `${topic} — Latest Search Results`,
      stat1Val: `${results.length} Hits`,
      stat1Lbl: "GOOGLE RESULTS",
      stat2Val: "2026–27",
      stat2Lbl: "LIVE WEB DATA",
      tagline: topAnswer ? topAnswer.slice(0, 95) : `Top Google findings for ${topic}.`,
      midHeading: "TOP GOOGLE SEARCH RESULTS",
      card1Title: r(0).title ? r(0).title.slice(0, 26) : "Result 1",
      card1Desc: r(0).snippet ? r(0).snippet.slice(0, 115) : "No snippet available.",
      card2Title: r(1).title ? r(1).title.slice(0, 26) : "Result 2",
      card2Desc: r(1).snippet ? r(1).snippet.slice(0, 115) : "No snippet available.",
      card3Title: r(2).title ? r(2).title.slice(0, 26) : "Result 3",
      card3Desc: r(2).snippet ? r(2).snippet.slice(0, 115) : "No snippet available.",
      tlHeading: "ADDITIONAL SOURCES",
      tl1Lbl: "SOURCE 1",
      tl1Val: r(0).link ? getHost(r(0).link) : "Google",
      tl1End: r(3).title ? r(3).title.slice(0, 52) : "Verify latest policy details",
      tl2Lbl: "SOURCE 2",
      tl2Val: r(1).link ? getHost(r(1).link) : "Google",
      tl2End: r(4).title ? r(4).title.slice(0, 52) : "Cross-check payer updates",
      chk1: r(3).snippet ? r(3).snippet.slice(0, 72) : `Verify official updates for ${topic}`,
      chk2: r(4).snippet ? r(4).snippet.slice(0, 72) : "Cross-check effective dates and codes",
      chk3: r(5).snippet ? r(5).snippet.slice(0, 72) : "Update EHR templates if applicable",
      impact: topAnswer ? topAnswer.slice(0, 110) : `Live Google Search summary for ${topic}.`,
      hashtags: "#HealthcareRCM #MedicalBilling #PriorAuthorization #MedawakeLLC"
    };

    return res.status(200).json({ data: posterData });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
