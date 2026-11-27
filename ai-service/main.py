from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import shutil, os, tempfile, re
from resume_parser import extract_text_from_pdf
from skills import extract_skills
from career_model import recommend_careers
from roadmap import generate_roadmap
from interview_evaluator import evaluate_answer

app = FastAPI(title="AI Career Guidance and Placement Portal API",
              description="Resume analysis, job matching, interview feedback and learning resources")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])

LEARNING = {
 "python": {"description":"Learn Python fundamentals and problem solving.",
  "lessons":[{"id":"py1","title":"Variables, data types and input","content":"Learn variables, strings, numbers, booleans, input() and type conversion.","example":"name = input('Name: ')\\nprint('Hello', name)"},
             {"id":"py2","title":"Conditions and loops","content":"Use if/elif/else, for loops and while loops to control program flow.","example":"for number in range(1, 6):\\n    print(number)"},
             {"id":"py3","title":"Functions and collections","content":"Practice functions, lists, tuples, dictionaries and sets.","example":"def square(n):\\n    return n * n\\nprint(square(5))"}],
  "videos":[{"title":"Python for Beginners - freeCodeCamp","url":"https://www.youtube.com/results?search_query=freecodecamp+python+for+beginners"}],
  "quiz":[{"question":"Which keyword defines a function in Python?","options":["func","define","def","function"],"answer":2,"explanation":"Python uses def to define a function."},
          {"question":"Which collection stores key-value pairs?","options":["List","Tuple","Dictionary","Set"],"answer":2,"explanation":"A dictionary stores key-value pairs."}]},
 "java": {"description":"Learn Java syntax, OOP and core programming.",
  "lessons":[{"id":"j1","title":"Classes and objects","content":"A class is a blueprint; an object is an instance of a class.","example":"class Student { String name; }"},
             {"id":"j2","title":"Inheritance and polymorphism","content":"Inheritance reuses class behavior. Polymorphism allows one interface with different implementations.","example":"class Dog extends Animal { }"}],
  "videos":[{"title":"Java programming tutorials","url":"https://www.youtube.com/results?search_query=java+programming+full+course"}],
  "quiz":[{"question":"Which keyword creates a subclass in Java?","options":["implements","extends","inherits","super"],"answer":1,"explanation":"extends is used for class inheritance."}]},
 "sql": {"description":"Learn querying, filtering, joins and aggregation.",
  "lessons":[{"id":"s1","title":"SELECT and WHERE","content":"SELECT retrieves columns. WHERE filters rows.","example":"SELECT name FROM students WHERE cgpa > 8;"},
             {"id":"s2","title":"JOIN and GROUP BY","content":"JOIN combines related tables. GROUP BY aggregates rows.","example":"SELECT dept, COUNT(*) FROM students GROUP BY dept;"}],
  "videos":[{"title":"SQL full course","url":"https://www.youtube.com/results?search_query=sql+full+course+beginner"}],
  "quiz":[{"question":"Which clause filters grouped results?","options":["WHERE","ORDER BY","HAVING","LIMIT"],"answer":2,"explanation":"HAVING filters groups after aggregation."}]},
 "dsa": {"description":"Practice data structures and algorithms.",
  "lessons":[{"id":"d1","title":"Arrays and strings","content":"Understand indexing, traversal, searching and common string operations.","example":"arr = [3, 1, 4]\\nprint(max(arr))"},
             {"id":"d2","title":"Stacks and queues","content":"A stack uses LIFO; a queue uses FIFO.","example":"stack = []\\nstack.append(10)\\nstack.pop()"}],
  "videos":[{"title":"DSA course","url":"https://www.youtube.com/results?search_query=data+structures+algorithms+course"}],
  "quiz":[{"question":"Which principle does a stack follow?","options":["FIFO","LIFO","Random","Sorted"],"answer":1,"explanation":"Stack follows Last In, First Out."}]},
 "html": {"description":"Learn semantic structure of web pages.",
  "lessons":[{"id":"h1","title":"HTML document structure","content":"Use doctype, html, head, title and body to create a page.","example":"<!doctype html>\\n<html><head><title>Page</title></head><body>Hello</body></html>"}],
  "videos":[{"title":"HTML beginner course","url":"https://www.youtube.com/results?search_query=html+full+course"}],
  "quiz":[{"question":"Which tag creates a hyperlink?","options":["img","a","p","div"],"answer":1,"explanation":"The a element creates a hyperlink."}]},
 "javascript": {"description":"Learn JavaScript fundamentals for interactive websites.",
  "lessons":[{"id":"js1","title":"Variables and functions","content":"Use const and let for variables, and function or arrow syntax for functions.","example":"const add = (a, b) => a + b;\\nconsole.log(add(2, 3));"}],
  "videos":[{"title":"JavaScript full course","url":"https://www.youtube.com/results?search_query=javascript+full+course"}],
  "quiz":[{"question":"Which keyword declares a block-scoped variable that can be reassigned?","options":["const","let","static","varonly"],"answer":1,"explanation":"let declares a block-scoped variable that can be reassigned."}]}
}
HR_QUESTIONS = [
 "Tell me about yourself.",
 "Why do you want to join our company?",
 "What are your strengths and one area you are improving?",
 "Describe a challenge you faced and how you handled it.",
 "Where do you see yourself in five years?"
]
TECH_QUESTIONS = [
 "Explain the difference between a list and a tuple in Python.",
 "What is object-oriented programming? Explain its main concepts.",
 "What is the difference between primary key and foreign key in SQL?",
 "What is the time complexity of binary search and why?",
 "Explain the difference between frontend and backend."
]

@app.get("/")
def home(): return {"message":"AI Career Guidance Service is running"}

@app.post("/analyze")
async def analyze_resume(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"): raise HTTPException(400, "Upload a PDF file")
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        shutil.copyfileobj(file.file, tmp); file_path = tmp.name
    try:
        resume_text = extract_text_from_pdf(file_path)
        if not resume_text.strip(): raise HTTPException(422, "No readable text found in this PDF")
        skills = extract_skills(resume_text)
        careers = recommend_careers(resume_text, skills)
        top = careers[0] if careers else None
        roadmap = generate_roadmap(top["missing_skills"]) if top else []
        return {"resume_text_length":len(resume_text),"skills":skills,"skill_count":len(skills),
                "career_recommendations":careers,"top_career":top,"roadmap":roadmap}
    finally:
        os.unlink(file_path)

@app.post("/match-job")
async def match_job(file: UploadFile = File(...), job_description: str = Form(...)):
    if not file.filename.lower().endswith(".pdf"): raise HTTPException(400, "Upload a PDF file")
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        shutil.copyfileobj(file.file, tmp); file_path = tmp.name
    try:
        resume_text = extract_text_from_pdf(file_path)
        if not resume_text.strip(): raise HTTPException(422, "No readable text found in this PDF")
        resume_skills, jd_skills = extract_skills(resume_text), extract_skills(job_description)
        matched = sorted(set(resume_skills) & set(jd_skills))
        missing = sorted(set(jd_skills) - set(resume_skills))
        score = len(matched) / len(jd_skills) * 100 if jd_skills else 0
        return {"match_score":round(score,2),"resume_skills":resume_skills,"job_skills":jd_skills,
                "matched_skills":matched,"missing_skills":missing}
    finally:
        os.unlink(file_path)

class InterviewRequest(BaseModel):
    category: str
    question: str
    answer: str

@app.post("/interview/evaluate")
def interview_evaluate(payload: InterviewRequest):
    if payload.category not in ("HR","Technical"): raise HTTPException(400,"category must be HR or Technical")
    if not payload.answer.strip(): raise HTTPException(400,"Answer cannot be empty")
    return evaluate_answer(payload.category, payload.question, payload.answer)

@app.get("/interview/questions")
def interview_questions(category: str = "HR"):
    if category == "HR": return {"category":category,"questions":HR_QUESTIONS}
    if category == "Technical": return {"category":category,"questions":TECH_QUESTIONS}
    raise HTTPException(400,"category must be HR or Technical")

@app.get("/learning/catalog")
def learning_catalog():
    return {"skills":[{"skill":k,"description":v["description"],"lesson_count":len(v["lessons"])} for k,v in LEARNING.items()]}

@app.get("/learning/skill/{skill}")
def learning_skill(skill: str):
    key = skill.lower().strip()
    aliases = {"data structures and algorithms":"dsa","data structures":"dsa","js":"javascript"}
    key = aliases.get(key,key)
    if key not in LEARNING: raise HTTPException(404,"Learning content is not available for this skill yet")
    return {"skill":key, **LEARNING[key]}

class QuizRequest(BaseModel):
    skill: str
    answers: list[int]

@app.post("/learning/quiz/evaluate")
def quiz_evaluate(payload: QuizRequest):
    key = payload.skill.lower().strip()
    if key not in LEARNING: raise HTTPException(404,"Skill not found")
    quiz = LEARNING[key]["quiz"]
    score = sum(1 for i,a in enumerate(payload.answers[:len(quiz)]) if a == quiz[i]["answer"])
    details = [{"question":q["question"],"correct":i < len(payload.answers) and payload.answers[i] == q["answer"],
                "correct_answer":q["options"][q["answer"]],"explanation":q["explanation"]} for i,q in enumerate(quiz)]
    return {"score":score,"total":len(quiz),"percentage":round(score/len(quiz)*100,1),"details":details}
