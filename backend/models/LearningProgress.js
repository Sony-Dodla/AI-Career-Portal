const mongoose = require("mongoose");

const learningProgressSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
  skill: { type: String, required: true },
  completedLessons: { type: [String], default: [] },
  quizAttempts: [{
    score: Number,
    total: Number,
    attemptedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

learningProgressSchema.index({ student: 1, skill: 1 }, { unique: true });
module.exports = mongoose.model("LearningProgress", learningProgressSchema);
