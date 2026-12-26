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

  try {
    const res = await fetch(`${base}/v1beta/models/gemini-3.5-flash-lite:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          thinkingConfig: { thinkingBudget: 0 }
        }
      })
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        statusCode: res.status,
        body: JSON.stringify({ error: data.error ? data.error.message : "Model busy, tap Generate Quiz again" })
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
 
 




