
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
  const prompt = `Create ${qCount} multiple-choice questions based ONLY on these study notes. Return ONLY valid JSON without markdown backticks: [{"q":"Question","options":["A","B","C","D"],"answer":0,"why":"1-sentence explanation"}] where answer is index 0-3. Notes: ${notes.slice(0, 15000)}`;

  const isVertexExpress = apiKey.startsWith("AQ.");
  const host = isVertexExpress
    ? "aiplatform." + "googleapis.com"
    : "generativelanguage." + "googleapis.com";
  const path = isVertexExpress
    ? "/v1/publishers/google/models/gemini-2.5-flash:generateContent"
    : "/v1beta/models/gemini-2.5-flash:generateContent";
  const endpoint = `https://${host}${path}?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] })
    });
    const data = await res.json();

    if (!res.ok) {
      return {
        statusCode: res.status,
        body: JSON.stringify({ error: data.error ? data.error.message : "Gemini API error" })
      };
    }

    const raw = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
    const questions = JSON.parse(raw).slice(0, qCount);
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
