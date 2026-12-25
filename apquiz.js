export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { notes, count } = req.body || {};
  const apiKey = (process.env.GEMINI_API_KEY || "").replace(/['"\s]/g, "");

  if (!apiKey) {
    return res.status(500).json({ error: "Server API key not configured" });
  }
  if (!notes) {
    return res.status(400).json({ error: "No notes provided" });
  }

  const qCount = Math.min(Math.max(parseInt(count, 10) || 5, 1), 15);
  const prompt = `Create ${qCount} multiple-choice questions based ONLY on these study notes. Return ONLY valid JSON in this exact format without markdown backticks: [{"q":"Question text","options":["A","B","C","D"],"answer":0,"why":"Short 1-sentence explanation"}] where answer is the index (0-3) of the correct option. Notes: ${notes.slice(0, 15000)}`;

  const endpoint = [
    "https://generativelanguage" + ".googleapis.com",
    "/v1beta/models/gemini-2.5-flash:generateContent"
  ].join("");

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: (data.error ? data.error.message : "Gemini API error") + " (key starts: " + apiKey.slice(0, 6) + "... len:" + apiKey.length + ")"
      });
    }

    const rawText = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
    const questions = JSON.parse(rawText);
    questions.length = Math.min(questions.length, qCount);
    return res.status(200).json({ questions });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
