<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>StudyQuiz AI — Chapter PDF to Quiz</title>
  <script>
    const s = document.createElement("script");
    s.src = ["https://cdnjs.cloudflare", ".com/ajax/libs/pdf.js/3.11.174/pdf.min.js"].join("");
    document.head.appendChild(s);
  </script>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f4f7fb; color: #1e293b; max-width: 720px; margin: 30px auto; padding: 20px; }
    .card { background: #fff; padding: 26px; border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
    h1 { text-align: center; margin-bottom: 6px; color: #0f172a; }
    p.sub { text-align: center; color: #64748b; margin-top: 0; }
    .badge { display: inline-block; background: #e0f2fe; color: #0369a1; font-weight: 700; padding: 4px 12px; border-radius: 999px; font-size: 13px; }
    .pro-badge { background: #fef3c7; color: #b45309; }
    .upload-box { border: 2px dashed #cbd5e1; border-radius: 12px; padding: 14px; text-align: center; margin: 14px 0; background: #f8fafc; }
    textarea { width: 100%; height: 130px; padding: 12px; border: 1px solid #cbd5e1; border-radius: 10px; font-size: 14px; box-sizing: border-box; }
    .controls { display: flex; gap: 10px; margin-top: 12px; }
    select, button { padding: 12px 16px; border-radius: 10px; font-size: 15px; font-weight: 600; }
    select { border: 1px solid #cbd5e1; background: #fff; }
    button.primary { flex: 1; background: #2563eb; color: #fff; border: none; cursor: pointer; }
    button.primary:hover { background: #1d4ed8; }
    .paywall { display: none; background: #fffbeb; border: 2px solid #f59e0b; border-radius: 14px; padding: 20px; margin-top: 18px; text-align: center; }
    .pay-btn { display: inline-block; background: #16a34a; color: #fff; text-decoration: none; padding: 12px 22px; border-radius: 10px; font-weight: 700; margin: 10px 0; }
    .unlock-row { display: flex; gap: 8px; justify-content: center; margin-top: 10px; }
    .unlock-row input { padding: 10px; border: 1px solid #cbd5e1; border-radius: 8px; width: 170px; text-transform: uppercase; }
    .unlock-row button { background: #0f172a; color: #fff; border: none; padding: 10px 16px; border-radius: 8px; cursor: pointer; }
    .score-bar { position: sticky; top: 10px; background: #0f172a; color: #fff; padding: 10px 16px; border-radius: 10px; font-weight: 700; display: none; justify-content: space-between; margin: 16px 0; z-index: 10; }
    .q-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-top: 14px; }
    .opt { display: block; width: 100%; text-align: left; background: #fff; border: 1px solid #cbd5e1; margin-top: 8px; padding: 10px 14px; border-radius: 8px; cursor: pointer; font-weight: 500; }
    .opt.correct { background: #dcfce7; border-color: #16a34a; color: #14532d; }
    .opt.wrong { background: #fee2e2; border-color: #dc2626; color: #7f1d1d; }
    .why { font-size: 13px; color: #475569; margin-top: 8px; display: none; }
  </style>
</head>
<body>
<div class="card">
  <div style="text-align:center;"><span id="planBadge" class="badge">Free Plan: 2 Quizzes Left</span></div>
  <h1>StudyQuiz AI</h1>
  <p class="sub">Upload a chapter PDF or paste your study notes below</p>

  <div class="upload-box">
    <label><strong>Upload Chapter PDF (Optional)</strong></label><br/>
    <input type="file" id="pdfInput" accept="application/pdf" style="margin-top:8px;" />
  </div>

  <textarea id="notes" placeholder="Your PDF text will appear here automatically—or paste notes directly..."></textarea>

  <div class="controls">
    <select id="qCount">
      <option value="5">5 Questions</option>
      <option value="10">10 Questions</option>
      <option value="15" selected>15 Questions</option>
    </select>
    <button class="primary" onclick="generateQuiz()">Generate Quiz</button>
  </div>

  <div id="status" style="text-align:center; margin-top:12px; color:#475569; font-weight:600;"></div>

  <!-- PAYWALL BOX -->
  <div id="paywall" class="paywall">
    <h2 style="margin:0 0 6px;">Unlock Unlimited Quizzes — ₹49</h2>
    <p style="margin:0 0 10px; color:#78350f;">You used your 2 free quizzes! Pay ₹49 via UPI to get your instant Pro Unlock Code.</p>
    <a id="payLink" class="pay-btn" href="https://topmate.io" target="_blank">Pay ₹49 & Get Unlock Code →</a>
    <div class="unlock-row">
      <input type="text" id="proCodeInput" placeholder="Enter Code (STUDYPRO49)" />
      <button onclick="unlockPro()">Unlock</button>
    </div>
    <div id="unlockMsg" style="font-size:13px; margin-top:6px; font-weight:600;"></div>
  </div>

  <div id="scoreBar" class="score-bar">
    <span>StudyQuiz AI</span>
    <span id="scoreText">Score: 0 / 0</span>
  </div>
  <div id="quizContainer"></div>
</div>

<script>
  const SECRET_PRO_CODE = "STUDYPRO49";
  const FREE_LIMIT = 2;

  function updatePlanUI() {
    const isPro = localStorage.getItem("studyquiz_pro") === "true";
    const used = parseInt(localStorage.getItem("studyquiz_used") || "0", 10);
    const badge = document.getElementById("planBadge");
    if (isPro) {
      badge.textContent = "PRO UNLIMITED ACTIVE";
      badge.classList.add("pro-badge");
      document.getElementById("paywall").style.display = "none";
    } else {
      const left = Math.max(0, FREE_LIMIT - used);
      badge.textContent = `Free Plan: ${left} of ${FREE_LIMIT} Quizzes Left`;
    }
  }
  updatePlanUI();

  function unlockPro() {
    const entered = document.getElementById("proCodeInput").value.trim().toUpperCase();
    const msg = document.getElementById("unlockMsg");
    if (entered === SECRET_PRO_CODE) {
      localStorage.setItem("studyquiz_pro", "true");
      msg.style.color = "#16a34a";
      msg.textContent = "Unlocked! You now have Unlimited Pro Quizzes.";
      updatePlanUI();
    } else {
      msg.style.color = "#dc2626";
      msg.textContent = "Invalid code. Pay ₹49 above to get your code!";
    }
  }

  document.getElementById("pdfInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    document.getElementById("status").textContent = "Reading PDF...";
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    let text = "";
    for (let i = 1; i <= Math.min(pdf.numPages, 15); i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map(item => item.str).join(" ") + "\n";
    }
    document.getElementById("notes").value = text.trim();
    document.getElementById("status").textContent = "PDF loaded! Click Generate Quiz.";
  });

  async function generateQuiz() {
    const isPro = localStorage.getItem("studyquiz_pro") === "true";
    const used = parseInt(localStorage.getItem("studyquiz_used") || "0", 10);
    if (!isPro && used >= FREE_LIMIT) {
      document.getElementById("paywall").style.display = "block";
      document.getElementById("status").textContent = "";
      return;
    }

    const notes = document.getElementById("notes").value.trim();
    const count = parseInt(document.getElementById("qCount").value, 10);
    if (!notes) { alert("Please upload a PDF or paste some notes first!"); return; }

    const status = document.getElementById("status");
    const container = document.getElementById("quizContainer");
    status.textContent = "Generating your quiz...";
    container.innerHTML = "";

    try {
      const res = await fetch("/.netlify/functions/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, count })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Quiz generation failed");

      const questions = data.questions;
      if (!isPro) {
        localStorage.setItem("studyquiz_used", String(used + 1));
        updatePlanUI();
      }

      let score = 0;
      const scoreBar = document.getElementById("scoreBar");
      const scoreText = document.getElementById("scoreText");
      scoreBar.style.display = "flex";
      scoreText.textContent = `Score: 0 / ${questions.length}`;
      status.textContent = "Quiz Ready! Click an answer to test yourself.";

      questions.forEach((item, idx) => {
        const box = document.createElement("div");
        box.className = "q-box";
        box.innerHTML = `<strong>${idx + 1}. ${item.q}</strong>`;
        const whyDiv = document.createElement("div");
        whyDiv.className = "why";
        whyDiv.textContent = "Explanation: " + item.why;

        let answered = false;
        item.options.forEach((optText, optIdx) => {
          const btn = document.createElement("button");
          btn.className = "opt";
          btn.textContent = optText;
          btn.onclick = () => {
            if (answered) return;
            answered = true;
            if (optIdx === item.answer) {
              btn.classList.add("correct");
              score++;
              scoreText.textContent = `Score: ${score} / ${questions.length}`;
            } else {
              btn.classList.add("wrong");
              box.querySelectorAll(".opt")[item.answer].classList.add("correct");
            }
            whyDiv.style.display = "block";
          };
          box.appendChild(btn);
        });
        box.appendChild(whyDiv);
        container.appendChild(box);
      });
    } catch (err) {
      status.textContent = "Error: " + err.message;
    }
  }
</script>
</body>
</html>
