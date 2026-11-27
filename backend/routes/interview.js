const express = require("express");
const axios = require("axios");
const auth = require("../middleware/auth");
const InterviewResult = require("../models/InterviewResult");
const router = express.Router();
const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

router.post("/evaluate", auth, async (req, res) => {
  try {
    const { category, question, answer } = req.body;
    if (!["HR", "Technical"].includes(category) || !question || !answer?.trim())
      return res.status(400).json({ error: "category, question and answer are required" });
    const evaluated = await axios.post(`${AI_URL}/interview/evaluate`, { category, question, answer });
    const saved = await InterviewResult.create({
      student: req.studentId, category, question, answer,
      score: evaluated.data.score, feedback: evaluated.data.feedback,
      strengths: evaluated.data.strengths
    });
    res.json({ ...evaluated.data, resultId: saved._id });
  } catch (error) {
    res.status(error.response?.status || 502).json(error.response?.data || { error: "Interview evaluation service unavailable" });
  }
});

router.get("/history", auth, async (req, res) => {
  try {
    const history = await InterviewResult.find({ student: req.studentId })
      .sort({ createdAt: -1 }).limit(30).lean();
    res.json({ history });
  } catch {
    res.status(500).json({ error: "Could not load interview history" });
  }
});
module.exports = router;
