console.log(">>> LOADING server.js <<<");
require("dotenv").config();
console.log("KEY FOUND:", (process.env.OPENAI_KEY || "").substring(0, 15));

const express = require("express");
const bodyParser = require("body-parser");

const chatRouter = require("./routes/chat");
const runRouter = require("./routes/run");

const app = express();
app.use(bodyParser.json({ limit: "300kb" }));

// ✅ Test route for Railway
app.get("/", (req, res) => {
  res.send("Backend is live and running!");
});

// Routes
app.use("/api/chat", chatRouter);
app.use("/api/run", runRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend running at http://localhost:${PORT}`));
