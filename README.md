AI-POWERED CAREER GUIDANCE & PLACEMENT PORTAL
================================================

This source package includes:
- React/Vite frontend
- Express backend with JWT student authentication
- MongoDB persistence for interview, learning and resume analysis history
- FastAPI AI service for PDF resume extraction, career recommendations, job matching,
  interview answer feedback and learning content.

IMPORTANT
---------
1. This archive intentionally excludes node_modules, Python .venv and backend/.env.
2. Create backend/.env from backend/.env.example and set a private JWT_SECRET.
3. Never upload or share your real .env file.
4. The resume PDF must contain selectable text. Scanned/image-only PDFs may not parse.
5. Interview feedback is heuristic educational feedback, not an actual recruiter assessment.
6. Career and job match scores are guidance indicators, not hiring guarantees.

REQUIREMENTS
------------
- Node.js LTS
- Python 3.11+ (Python 3.11 or 3.12 is recommended for easiest package compatibility)
- MongoDB Community Server running locally, or a MongoDB connection URI
- Chrome or Edge recommended for browser speech recognition

SETUP
-----
A. Backend
  Open a terminal in backend:
    npm install
  Copy .env.example to .env and set JWT_SECRET to a long random value.
  Ensure MONGODB_URI points to your MongoDB instance.
  Run:
    npm run dev
  Backend: http://localhost:5000

B. AI service
  Open a terminal in ai-service:
    py -3.12 -m venv .venv
    .\.venv\Scripts\Activate.ps1
    python -m pip install --upgrade pip
    python -m pip install -r requirements.txt
    python -m uvicorn main:app --reload --port 8000
  If Python 3.12 is not installed, use your installed supported Python version.
  AI docs: http://localhost:8000/docs

C. Frontend
  Open a terminal in frontend:
    npm install
    npm run dev
  Frontend: http://localhost:5173

START ORDER
-----------
1. MongoDB service
2. Backend terminal
3. AI service terminal
4. Frontend terminal

MAIN USER WORKFLOW
------------------
Register -> Login -> Resume Analysis -> Upload PDF + paste job description ->
Analyze -> review skills, match score, missing skills and career recommendations.
Then use Learning Hub, Voice Mock Interview, Interview History and Learning History.

API ROUTES
----------
POST /api/auth/register
POST /api/auth/login
POST /api/resume/analyze        (JWT required; multipart fields: resume, job_description)
GET  /api/resume/history        (JWT required)
POST /api/interview/evaluate    (JWT required)
GET  /api/interview/history     (JWT required)
GET  /api/learning/catalog
GET  /api/learning/skill/:skill
POST /api/learning/lesson/complete (JWT required)
POST /api/learning/quiz         (JWT required)
GET  /api/learning/progress     (JWT required)

AI SERVICE ROUTES
-----------------
POST /analyze
POST /match-job
POST /interview/evaluate
GET  /interview/questions
GET  /learning/catalog
GET  /learning/skill/{skill}
POST /learning/quiz/evaluate

TROUBLESHOOTING
---------------
- If backend says JWT_SECRET missing, create backend/.env using .env.example.
- If MongoDB connection fails, start MongoDB or correct MONGODB_URI.
- If resume analysis reports AI service unavailable, confirm FastAPI is running on port 8000.
- If speech recognition is unavailable, type your answer in the interview text box.
- Do not run npm install from the project root. Run it separately in backend and frontend.
