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
  const prompt = `Create ${qCount} concise MCQs from these notes. Reply ONLY valid JSON (no markdown): [{"q":"Short question","options":["A","B","C","D"],"answer":0,"why":"Brief 8-word reason"}]. Notes: ${notes.slice(0, 10000)}`;

  const base = ["https://generativelanguage", ".", "googleapis", ".", "com"].join("");
  const models = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-3-flash-preview"];
  let lastError = "Model busy, please try again";

  for (const model of models) {
    try {
      const res = await fetch(`${base}/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { thinkingConfig: { thinkingBudget: 0 } }
        })
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { continue; }

      if (!res.ok) {
        lastError = data.error ? data.error.message : "Gemini API error";
        continue;
      }

      const raw = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
      const questions = JSON.parse(raw).slice(0, qCount);
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions })
      };
    } catch (err) {
      lastError = err.message;
    }
  }

  return { statusCode: 503, body: JSON.stringify({ error: lastError }) };
};
 

  
