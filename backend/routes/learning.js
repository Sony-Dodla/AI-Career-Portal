
const express = require("express");
const axios = require("axios");
const auth = require("../middleware/auth");
const LearningProgress = require("../models/LearningProgress");

const router = express.Router();

const AI_URL = (
  process.env.AI_SERVICE_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const AI_TIMEOUT = 90000;
const MAX_ATTEMPTS = 3;

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Retry temporary AI service failures
async function callAI(url, options = {}) {
  let lastError;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await axios({
        url,
        timeout: AI_TIMEOUT,
        ...options
      });
    } catch (error) {
      lastError = error;

      const status = error.response?.status;

      const temporaryFailure =
        !error.response ||
        [502, 503, 504].includes(status) ||
        error.code === "ECONNABORTED";

      if (!temporaryFailure || attempt === MAX_ATTEMPTS) {
        break;
      }

      console.warn(
        `AI service request failed (attempt ${attempt}/${MAX_ATTEMPTS}). Retrying...`,
        {
          message: error.message,
          status,
          url
        }
      );

      await sleep(attempt * 3000);
    }
  }

  console.error("AI service request failed after retries:", {
    message: lastError?.message,
    code: lastError?.code,
    status: lastError?.response?.status,
    url
  });

  throw lastError;
}

// Get Learning Hub catalog
router.get("/catalog", async (_req, res) => {
  try {
    const response = await callAI(
      `${AI_URL}/learning/catalog`
    );

    return res.json(response.data);
  } catch (error) {
    console.error("Learning catalog proxy failed:", {
      message: error.message,
      code: error.code,
      status: error.response?.status,
      url: `${AI_URL}/learning/catalog`
    });

    return res.status(503).json({
      error: "Learning service is temporarily unavailable. Please try again."
    });
  }
});

// Get lessons for a selected skill
router.get("/skill/:skill", async (req, res) => {
  try {
    const skill = encodeURIComponent(req.params.skill);

    const response = await callAI(
      `${AI_URL}/learning/skill/${skill}`
    );

    return res.json(response.data);
  } catch (error) {
    console.error("Learning skill proxy failed:", {
      message: error.message,
      code: error.code,
      status: error.response?.status,
      skill: req.params.skill
    });

    return res.status(503).json({
      error: "Lessons are temporarily unavailable. Please try again."
    });
  }
});

// Evaluate quiz and save progress
router.post("/quiz", auth, async (req, res) => {
  try {
    const { skill, answers } = req.body;

    if (!skill || !Array.isArray(answers)) {
      return res.status(400).json({
        error: "skill and answers are required"
      });
    }

    const result = await callAI(
      `${AI_URL}/learning/quiz/evaluate`,
      {
        method: "POST",
        data: { skill, answers },
        headers: {
          "Content-Type": "application/json"
        }
      }
    );

    const progress = await LearningProgress.findOneAndUpdate(
      { student: req.studentId, skill },
      {
        $push: {
          quizAttempts: {
            score: result.data.score,
            total: result.data.total
          }
        }
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      }
    );

    return res.json({
      ...result.data,
      progress
    });
  } catch (error) {
    console.error("Quiz evaluation failed:", error.message);

    return res.status(error.response?.status || 503).json({
      error: "Quiz evaluation failed. Please try again."
    });
  }
});

// Mark a lesson as completed
router.post("/lesson/complete", auth, async (req, res) => {
  try {
    const { skill, lessonId } = req.body;

    if (!skill || !lessonId) {
      return res.status(400).json({
        error: "skill and lessonId are required"
      });
    }

    const progress = await LearningProgress.findOneAndUpdate(
      { student: req.studentId, skill },
      {
        $addToSet: {
          completedLessons: lessonId
        }
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      }
    );

    return res.json({
      message: "Lesson marked complete",
      progress
    });
  } catch (error) {
    console.error("Lesson completion failed:", error.message);

    return res.status(500).json({
      error: "Could not save lesson progress"
    });
  }
});

// Get student learning progress
router.get("/progress", auth, async (req, res) => {
  try {
    const progress = await LearningProgress.find({
      student: req.studentId
    }).lean();

    return res.json({ progress });
  } catch (error) {
    console.error("Learning progress fetch failed:", error.message);

    return res.status(500).json({
      error: "Could not load learning progress"
    });
  }
});

module.exports = router;
