const express = require("express");
const router = express.Router();
const axios = require("axios");

router.post("/", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: "No message provided" });
    }

    const API_KEY = process.env.OPENAI_KEY;
    const MODEL = process.env.OPENAI_MODEL || "llama-3.1-8b-instant";

    if (!API_KEY) {
      return res.json({ answer: "ERROR: Missing OPENAI_KEY in .env" });
    }

    const payload = {
      model: MODEL,
      messages: [
        {
          role: "system",
          content: `
You are an AI assistant.

RULE 1 — NORMAL MODE:
- When the user asks normal questions (example: "what is tax", "hi", "what is space"), answer normally in text.
- DO NOT generate code unless the user asks for code.

RULE 2 — CODE MODE:
When the user asks for code, or requests an example:
- Produce EXACTLY ONE code block.
- Do NOT produce explanation inside the code block.
- Do NOT produce multiple code blocks.
- Do NOT generate “example output” blocks.
- Do NOT use input(), prompt(), or require user input.
- Use direct example values (like a = 5, b = 3).
- Make the code runnable immediately.
- Keep code minimal and clean.
- Always specify correct language tag (e.g., \`\`\`python).
- Do NOT add duplicate code examples.

RULE 3 — SANDBOX SAFE CODE:
- Code must run without user input.
- Do not write infinite loops.
- Do not write file I/O unless asked.

Follow these rules strictly.
          `
        },
        { role: "user", content: message }
      ],
      max_tokens: 500
    };

    const response = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      payload,
      {
        headers: {
          "Authorization": `Bearer ${API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    const botText = response.data.choices?.[0]?.message?.content || "No response";

    return res.json({ answer: botText });

  } catch (err) {
    console.error("🔥 Groq Chat Error:", err.response?.data || err.message);
    return res.json({
      answer: "Server error occurred in /api/chat"
    });
  }
});

module.exports = router;
