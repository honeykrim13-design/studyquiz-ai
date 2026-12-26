exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const { notes, count } = JSON.parse(event.body || "{}");
  const apiKey = (process.env.GEMINI_API_KEY || "").replace(/['"\s]/g, "");

  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: "Server API key not configured" }) };
  }
  if (!notes) {
    return { statusCode: 400, body: JSON.stringify({ error: "No notes provided" }) };
  }

  const qCount = Math.min(Math.max(parseInt(count, 10) || 5, 1), 15);
  const prompt = `Generate ${qCount} short MCQs from these notes. JSON array only: [{"q":"Question","options":["A","B","C","D"],"answer":0,"why":"6-word reason"}]. Notes: ${notes.slice(0, 6000)}`;
  const base = ["https://generativelanguage", ".", "googleapis", ".", "com"].join("");
  const endpoint = `${base}/v1beta/models/gemini-3.5-flash-lite:generateContent`;

  let lastError = "Model busy, please tap Generate Quiz again";

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      const data = await res.json();
      if (!res.ok) {
        lastError = (data.error && data.error.message) || `API error (${res.status})`;
        continue;
      }

      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (!rawText) {
        lastError = "Empty AI response, tap Generate Quiz again";
        continue;
      }

      const cleaned = rawText.replace(/```json|```/g, "").trim();
      const questions = JSON.parse(cleaned).slice(0, qCount);
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions })
      };
    } catch (err) {
      lastError = err.message || "Network timeout, tap Generate Quiz again";
    }
  }

  return { statusCode: 503, body: JSON.stringify({ error: lastError }) };
};

