require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");
const connectDB = require("./db");
const authRoutes = require("./routes/auth");
const learningRoutes = require("./routes/learning");
const interviewRoutes = require("./routes/interview");
const resumeRoutes = require("./routes/resume");

const app = express();
const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "2mb" }));
app.use("/api/auth", authRoutes);
app.use("/api/learning", learningRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/resume", resumeRoutes);

const uploadDirectory = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDirectory)) fs.mkdirSync(uploadDirectory, { recursive: true });
const upload = multer({
  dest: uploadDirectory,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") return cb(new Error("Only PDF resumes are allowed"));
    cb(null, true);
  }
});

app.get("/", (_req, res) => res.json({ message: "Career Portal Backend Running" }));
app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.post("/api/analyze", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Resume PDF is required" });
    const form = new FormData();
    form.append("file", fs.createReadStream(req.file.path), { filename: req.file.originalname });
    const response = await axios.post(`${AI_URL}/analyze`, form, { headers: form.getHeaders(), timeout: 120000 });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 502).json(error.response?.data || { error: "Resume analysis failed" });
  } finally {
    if (req.file && fs.existsSync(req.file.path)) fs.unlink(req.file.path, () => {});
  }
});

app.post("/api/match-job", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Resume PDF is required" });
    const jobDescription = req.body.job_description;
    if (!jobDescription?.trim()) return res.status(400).json({ error: "Job description is required" });
    const form = new FormData();
    form.append("file", fs.createReadStream(req.file.path), { filename: req.file.originalname });
    form.append("job_description", jobDescription);
    const response = await axios.post(`${AI_URL}/match-job`, form, { headers: form.getHeaders(), timeout: 120000 });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 502).json(error.response?.data || { error: "Job matching failed" });
  } finally {
    if (req.file && fs.existsSync(req.file.path)) fs.unlink(req.file.path, () => {});
  }
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || "Bad request" });
});

const PORT = process.env.PORT || 5000;
async function startServer() {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing from backend/.env");
  await connectDB();
  app.listen(PORT, () => console.log(`Backend running at http://localhost:${PORT}`));
}
startServer().catch(error => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});
