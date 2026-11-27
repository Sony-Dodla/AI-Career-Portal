const mongoose = require("mongoose");

const resumeAnalysisSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
  filename: { type: String, required: true },
  resumeSkills: { type: [String], default: [] },
  careerRecommendations: { type: [mongoose.Schema.Types.Mixed], default: [] },
  jobDescription: { type: String, default: "" },
  jobSkills: { type: [String], default: [] },
  matchedSkills: { type: [String], default: [] },
  missingSkills: { type: [String], default: [] },
  matchScore: { type: Number, default: null },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model("ResumeAnalysis", resumeAnalysisSchema);
