const express = require("express");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const { spawn } = require("child_process");

const router = express.Router();

const TIMEOUT_MS = 8000;
function randomId() {
  return crypto.randomBytes(8).toString("hex");
}

router.post("/", async (req, res) => {
  try {
    const { code, language = "python" } = req.body;
    if (!code) return res.status(400).json({ error: "No code provided" });

    const id = randomId();
    const tmp = path.join(os.tmpdir(), `sandbox-${id}`);
    fs.mkdirSync(tmp, { recursive: true });

    let filename;
    let dockerImage;
    let cmd;

    /** ----------------------------
     *  LANGUAGE: PYTHON
     * ----------------------------*/
    if (language === "python") {
      filename = "code.py";
      dockerImage = "python:3.11-slim";
      cmd = ["python", "/sandbox/code.py"];
    }

    /** ----------------------------
     *  LANGUAGE: JAVASCRIPT / NODE
     * ----------------------------*/
    else if (language === "javascript" || language === "node") {
      filename = "code.js";
      dockerImage = "node:18-slim";
      cmd = ["node", "/sandbox/code.js"];
    }

    /** ----------------------------
     *  LANGUAGE: C
     * ----------------------------*/
    else if (language === "c") {
      filename = "code.c";
      dockerImage = "gcc:14.2.0";
      cmd = [
        "bash",
        "-c",
        "gcc /sandbox/code.c -o /sandbox/a.out && /sandbox/a.out"
      ];
    }

    /** ----------------------------
     *  LANGUAGE: C++
     * ----------------------------*/
    else if (language === "cpp") {
      filename = "code.cpp";
      dockerImage = "gcc:14.2.0";
      cmd = [
        "bash",
        "-c",
        "g++ /sandbox/code.cpp -o /sandbox/a.out && /sandbox/a.out"
      ];
    }

    /** ----------------------------
     *  LANGUAGE: JAVA
     * ----------------------------*/
    else if (language === "java") {
      filename = "Main.java";
      dockerImage = "openjdk:22-slim";
      cmd = [
        "bash",
        "-c",
        "javac /sandbox/Main.java && java -cp /sandbox Main"
      ];
    }

    /** ----------------------------
     *  UNSUPPORTED
     * ----------------------------*/
    else {
      fs.rmSync(tmp, { recursive: true, force: true });
      return res.json({
        stdout: "",
        stderr: `Language "${language}" is not supported.`
      });
    }

    /** ----------------------------
     *  WRITE CODE TO TMP FILE
     * ----------------------------*/
    const filePath = path.join(tmp, filename);
    fs.writeFileSync(filePath, code, { mode: 0o600 });

    const dockerFilePath = filePath
      .replace(/\\/g, "/")
      .replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`);

    const dockerArgs = [
      "run",
      "--rm",
      "--network",
      "none",
      "--memory",
      "256m",
      "--cpus",
      "0.5",
      "--pids-limit",
      "64",
      "--security-opt",
      "no-new-privileges",
      "-v",
      `${dockerFilePath}:/sandbox/${filename}:ro`,
      dockerImage,
      ...cmd
    ];

    /** ----------------------------
     *  EXECUTE DOCKER COMMAND
     * ----------------------------*/
    const proc = spawn("docker", dockerArgs, {
      stdio: ["ignore", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      proc.kill("SIGKILL");
    }, TIMEOUT_MS);

    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));

    proc.on("close", (exitCode, signal) => {
      clearTimeout(timer);
      try {
        fs.rmSync(tmp, { recursive: true, force: true });
      } catch {}

      return res.json({ exitCode, stdout, stderr, timedOut, signal });
    });

    proc.on("error", (err) => {
      clearTimeout(timer);
      try {
        fs.rmSync(tmp, { recursive: true, force: true });
      } catch {}
      return res.status(500).json({
        error: "Docker Error: " + String(err)
      });
    });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

module.exports = router;
