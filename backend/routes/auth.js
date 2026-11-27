const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, college, branch, graduationYear } = req.body;
    if (!name || !email || !password || !college || !branch || !graduationYear)
      return res.status(400).json({ error: "Please fill all required fields" });
    if (String(password).length < 6)
      return res.status(400).json({ error: "Password must contain at least 6 characters" });
    const normalizedEmail = String(email).trim().toLowerCase();
    if (await Student.findOne({ email: normalizedEmail }))
      return res.status(409).json({ error: "Email already registered" });
    const hashed = await bcrypt.hash(password, 10);
    const student = await Student.create({
      name: String(name).trim(), email: normalizedEmail, password: hashed,
      college: String(college).trim(), branch: String(branch).trim(),
      graduationYear: Number(graduationYear)
    });
    res.status(201).json({ message: "Registration successful", student: {
      id: student._id, name: student.name, email: student.email
    }});
  } catch (error) {
    res.status(500).json({ error: "Registration failed", details: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
    const student = await Student.findOne({ email: String(email).trim().toLowerCase() });
    if (!student || !(await bcrypt.compare(password, student.password)))
      return res.status(401).json({ error: "Invalid email or password" });
    const token = jwt.sign({ id: student._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, student: {
      id: student._id, name: student.name, email: student.email,
      college: student.college, branch: student.branch, graduationYear: student.graduationYear
    }});
  } catch (error) {
    res.status(500).json({ error: "Login failed", details: error.message });
  }
});
module.exports = router;
