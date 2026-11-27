const express = require("express");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const multer = require("multer");
const path = require("path");
const auth = require("../middleware/auth");
const ResumeAnalysis = require("../models/ResumeAnalysis");

const router = express.Router();
const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";
const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf" || !file.originalname.toLowerCase().endsWith(".pdf")) {
      return cb(new Error("Please upload a PDF resume only."));
    }
    cb(null, true);
  }
});

router.post("/analyze", auth, upload.single("resume"), async (req, res) => {
  let filePath;
  try {
    if (!req.file) return res.status(400).json({ error: "Please select a PDF resume." });
    filePath = req.file.path;
    const jobDescription = String(req.body.job_description || "").trim();
    if (!jobDescription) return res.status(400).json({ error: "Please enter the job description." });

    const analyzeForm = new FormData();
    analyzeForm.append("file", fs.createReadStream(filePath), { filename: req.file.originalname, contentType: "application/pdf" });
    const analyzeResponse = await axios.post(`${AI_URL}/analyze`, analyzeForm, {
      headers: analyzeForm.getHeaders(), timeout: 120000
    });

    const matchForm = new FormData();
    matchForm.append("file", fs.createReadStream(filePath), { filename: req.file.originalname, contentType: "application/pdf" });
    matchForm.append("job_description", jobDescription);
    const matchResponse = await axios.post(`${AI_URL}/match-job`, matchForm, {
      headers: matchForm.getHeaders(), timeout: 120000
    });

    const a = analyzeResponse.data;
    const m = matchResponse.data;
    const saved = await ResumeAnalysis.create({
      student: req.studentId,
      filename: req.file.originalname,
      resumeSkills: a.skills || [],
      careerRecommendations: a.career_recommendations || [],
      jobDescription,
      jobSkills: m.job_skills || [],
      matchedSkills: m.matched_skills || [],
      missingSkills: m.missing_skills || [],
      matchScore: m.match_score ?? 0
    });
    res.json({ analysisId: saved._id, filename: req.file.originalname, analysis: a, jobMatch: m, createdAt: saved.createdAt });
  } catch (error) {
    const status = error.response?.status || 502;
    res.status(status).json(error.response?.data || { error: error.message || "Resume analysis failed. Check that the AI service is running." });
  } finally {
    if (filePath && fs.existsSync(filePath)) fs.unlink(filePath, () => {});
  }
});

router.get("/history", auth, async (req, res) => {
  try {
    const history = await ResumeAnalysis.find({ student: req.studentId })
      .sort({ createdAt: -1 }).limit(30).lean();
    res.json({ history });
  } catch {
    res.status(500).json({ error: "Could not load resume history." });
  }
});

module.exports = router;
