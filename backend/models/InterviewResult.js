const mongoose = require("mongoose");

const interviewResultSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
  category: { type: String, enum: ["HR", "Technical"], required: true },
  question: { type: String, required: true },
  answer: { type: String, required: true },
  score: { type: Number, min: 0, max: 100, required: true },
  feedback: { type: [String], default: [] },
  strengths: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("InterviewResult", interviewResultSchema);
