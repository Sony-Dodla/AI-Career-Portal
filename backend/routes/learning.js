const express = require("express");
const axios = require("axios");
const auth = require("../middleware/auth");
const LearningProgress = require("../models/LearningProgress");
const router = express.Router();
const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

router.get("/catalog", async (_req, res) => {
  try {
    const response = await axios.get(`${AI_URL}/learning/catalog`);
    res.json(response.data);
    } catch (error) {
    console.error("Learning catalog proxy failed:", {
      message: error.message,
      code: error.code,
      status: error.response?.status,
      url: `${AI_URL}/learning/catalog`
    });

    res.status(502).json({ error: "Learning service unavailable" });
  }
});

router.get("/skill/:skill", async (req, res) => {
  try {
    const response = await axios.get(`${AI_URL}/learning/skill/${encodeURIComponent(req.params.skill)}`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 502).json(error.response?.data || { error: "Learning service unavailable" });
  }
});

router.post("/quiz", auth, async (req, res) => {
  try {
    const { skill, answers } = req.body;
    if (!skill || !Array.isArray(answers)) return res.status(400).json({ error: "skill and answers are required" });
    const result = await axios.post(`${AI_URL}/learning/quiz/evaluate`, { skill, answers });
    const progress = await LearningProgress.findOneAndUpdate(
      { student: req.studentId, skill },
      { $push: { quizAttempts: { score: result.data.score, total: result.data.total } } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ ...result.data, progress });
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: "Quiz evaluation failed" });
  }
});

router.post("/lesson/complete", auth, async (req, res) => {
  try {
    const { skill, lessonId } = req.body;
    if (!skill || !lessonId) return res.status(400).json({ error: "skill and lessonId are required" });
    const progress = await LearningProgress.findOneAndUpdate(
      { student: req.studentId, skill },
      { $addToSet: { completedLessons: lessonId } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ message: "Lesson marked complete", progress });
  } catch (error) {
    res.status(500).json({ error: "Could not save lesson progress" });
  }
});

router.get("/progress", auth, async (req, res) => {
  const progress = await LearningProgress.find({ student: req.studentId }).lean();
  res.json({ progress });
});
module.exports = router;
