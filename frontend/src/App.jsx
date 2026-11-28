import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  BookOpen, Brain, Mic, LogOut, LayoutDashboard, GraduationCap,
  History, Volume2, FileText, BriefcaseBusiness, ChartNoAxesCombined,
  CheckCircle, Clock, Upload, Sparkles
} from "lucide-react";
import "./App.css";

const API = "https://ai-career-portal-backend.onrender.com/api";

// Retry temporary Render cold-start, network, and rate-limit failures.
// Each request can wait up to 90 seconds for a free service to wake up.
async function getWithRetry(url, config = {}, retries = 3) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await axios.get(url, { ...config, timeout: 90000 });
    } catch (error) {
      const retryable =
        !error.response ||
        error.response.status >= 500 ||
        error.response.status === 429;

      if (!retryable || attempt === retries) throw error;

      const delays = [3000, 7000, 12000];
      await new Promise(resolve => setTimeout(resolve, delays[attempt]));
    }
  }
}
const HR = [
  "Tell me about yourself.",
  "Why do you want to join our company?",
  "What are your strengths and one area you are improving?",
  "Describe a challenge you faced and how you handled it.",
  "Where do you see yourself in five years?"
];
const TECH = [
  "Explain the difference between a list and a tuple in Python.",
  "What is object-oriented programming? Explain its main concepts.",
  "What is the difference between primary key and foreign key in SQL?",
  "What is the time complexity of binary search and why?",
  "Explain the difference between frontend and backend."
];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("careerToken") || "");
  const [student, setStudent] = useState(() => {
    try { return JSON.parse(localStorage.getItem("careerStudent") || "null"); } catch { return null; }
  });
  const [page, setPage] = useState("dashboard");
  const [authMode, setAuthMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", college: "", branch: "CSE", graduationYear: "2027" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const headers = useMemo(() => token ? { Authorization: `Bearer ${token}` } : {}, [token]);

  const [resumeFile, setResumeFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [resumeResult, setResumeResult] = useState(null);
  const [resumeHistory, setResumeHistory] = useState([]);
  const [interviewHistory, setInterviewHistory] = useState([]);
  const [learningProgress, setLearningProgress] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [skill, setSkill] = useState("python");
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [category, setCategory] = useState("HR");
  const [qIndex, setQIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [interviewResult, setInterviewResult] = useState(null);
  const recognitionRef = useRef(null);
  const questions = category === "HR" ? HR : TECH;

  useEffect(() => {
    if (token) loadCatalog();
  }, [token]);

  async function loadCatalog() {
    setCatalogLoading(true);
    setCatalogError("");
    try {
      const r = await getWithRetry(`${API}/learning/catalog`, { headers });
      setCatalog(r.data.skills || []);
    } catch (e) {
      setCatalogError(messageOf(e, "Could not load the learning catalog. Please try again."));
    } finally {
      setCatalogLoading(false);
    }
  }

  async function authenticate(e) {
    e.preventDefault(); setError(""); setNotice(""); setBusy(true);
    try {
      const url = authMode === "login" ? "/auth/login" : "/auth/register";
      const payload = authMode === "login"
        ? { email: form.email.trim(), password: form.password }
        : { ...form, email: form.email.trim(), graduationYear: Number(form.graduationYear) };
      const r = await axios.post(`${API}${url}`, payload);
      if (authMode === "register") {
        setNotice("Account created successfully. Please log in using the same email and password.");
        setAuthMode("login");
      } else {
        localStorage.setItem("careerToken", r.data.token);
        localStorage.setItem("careerStudent", JSON.stringify(r.data.student));
        setToken(r.data.token); setStudent(r.data.student); setPage("dashboard");
      }
    } catch (e) { setError(messageOf(e, "Authentication failed")); }
    finally { setBusy(false); }
  }

  function logout() {
    localStorage.removeItem("careerToken"); localStorage.removeItem("careerStudent");
    setToken(""); setStudent(null); setPage("dashboard");
    setResumeResult(null); setResumeFile(null);
  }

  function messageOf(e, fallback) {
    return e.response?.data?.error || e.response?.data?.detail || e.message || fallback;
  }

  async function analyzeResume(e) {
    e.preventDefault(); setError(""); setNotice(""); setResumeResult(null);
    if (!resumeFile) return setError("Please choose your resume PDF.");
    if (!jobDescription.trim()) return setError("Please paste the job description.");
    const data = new FormData();
    data.append("resume", resumeFile);
    data.append("job_description", jobDescription);
    setBusy(true);
    try {
      const r = await axios.post(`${API}/resume/analyze`, data, {
        headers: { ...headers, "Content-Type": "multipart/form-data" },
        timeout: 180000
      });
      setResumeResult(r.data);
      setNotice("Resume analysis and job matching completed. Your result has been saved.");
      loadResumeHistory();
    } catch (e) { setError(messageOf(e, "Resume analysis failed. Check the backend and AI service.")); }
    finally { setBusy(false); }
  }

  async function loadResumeHistory() {
    try { const r = await axios.get(`${API}/resume/history`, { headers }); setResumeHistory(r.data.history || []); }
    catch (e) { setError(messageOf(e, "Could not load resume history")); }
  }
  async function loadInterviewHistory() {
    try { const r = await axios.get(`${API}/interview/history`, { headers }); setInterviewHistory(r.data.history || []); }
    catch (e) { setError(messageOf(e, "Could not load interview history")); }
  }
  async function loadLearningProgress() {
    try { const r = await axios.get(`${API}/learning/progress`, { headers }); setLearningProgress(r.data.progress || []); }
    catch (e) { setError(messageOf(e, "Could not load learning progress")); }
  }

  async function completeLesson(lessonId) {
    try {
      await axios.post(`${API}/learning/lesson/complete`, { skill, lessonId }, { headers });
      setNotice("Lesson completion saved."); loadLearningProgress();
    } catch (e) { setError(messageOf(e, "Could not save lesson progress")); }
  }

  async function submitQuiz(content) {
    const answers = content.quiz.map((_, i) => Number(quizAnswers[i] ?? -1));
    try {
      const r = await axios.post(`${API}/learning/quiz`, { skill, answers }, { headers });
      setQuizResult(r.data); loadLearningProgress();
    } catch (e) { setError(messageOf(e, "Quiz submission failed")); }
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) return setError("Speech playback is not supported in this browser.");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN"; utterance.rate = 0.92; window.speechSynthesis.speak(utterance);
  }
  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return setError("Speech recognition is unavailable. Please type your answer instead.");
    const rec = new SpeechRecognition(); recognitionRef.current = rec;
    rec.lang = "en-IN"; rec.interimResults = false; rec.continuous = false;
    rec.onresult = event => setAnswer(prev => (prev ? prev + " " : "") + event.results[0][0].transcript);
    rec.onerror = () => setError("Microphone failed. Allow microphone permission or type your answer.");
    rec.start();
  }
  async function evaluateAnswer() {
    if (!answer.trim()) return setError("Please speak or type an answer first.");
    setBusy(true); setError(""); setInterviewResult(null);
    try {
      const r = await axios.post(`${API}/interview/evaluate`,
        { category, question: questions[qIndex], answer }, { headers });
      setInterviewResult(r.data); loadInterviewHistory();
    } catch (e) { setError(messageOf(e, "Could not evaluate answer")); }
    finally { setBusy(false); }
  }
  function nextQuestion() {
    setQIndex(i => (i + 1) % questions.length); setAnswer(""); setInterviewResult(null);
  }

  if (!token) return <div className="auth-wrap">
    <form className="auth-card" onSubmit={authenticate}>
      <div className="brand-mark"><Brain size={28}/></div>
      <h1>Career Portal</h1>
      <p>Build skills. Practice interviews. Prepare for placements.</p>
      <div className="tabs">
        <button type="button" className={authMode === "login" ? "active" : ""} onClick={() => {setAuthMode("login");setError("");setNotice("");}}>Login</button>
        <button type="button" className={authMode === "register" ? "active" : ""} onClick={() => {setAuthMode("register");setError("");setNotice("");}}>Register</button>
      </div>
      {authMode === "register" && <>
        <input placeholder="Full name" required value={form.name} onChange={e => setForm({...form,name:e.target.value})}/>
        <input placeholder="College" required value={form.college} onChange={e => setForm({...form,college:e.target.value})}/>
        <input placeholder="Branch" required value={form.branch} onChange={e => setForm({...form,branch:e.target.value})}/>
        <input placeholder="Graduation year" type="number" required value={form.graduationYear} onChange={e => setForm({...form,graduationYear:e.target.value})}/>
      </>}
      <input placeholder="Email" type="email" required value={form.email} onChange={e => setForm({...form,email:e.target.value})}/>
      <input placeholder="Password (minimum 6 characters)" type="password" required value={form.password} onChange={e => setForm({...form,password:e.target.value})}/>
      <button className="primary full" disabled={busy}>{busy ? "Please wait..." : authMode === "login" ? "Login" : "Create account"}</button>
      {error && <p className="error">{error}</p>}{notice && <p className="success">{notice}</p>}
    </form>
  </div>;

  const nav = [
    ["dashboard","Dashboard",LayoutDashboard],
    ["resume","Resume Analysis",FileText],
    ["learning","Learning Hub",BookOpen],
    ["interview","Voice Mock Interview",Mic],
    ["history","Interview History",History],
    ["learningHistory","Learning History",ChartNoAxesCombined]
  ];
  const pageTitle = nav.find(n => n[0] === page)?.[1] || "Dashboard";

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><Brain/><span>Career Portal</span></div>
      <nav>{nav.map(([id,label,Icon]) =>
        <button key={id} className={page === id ? "selected" : ""} onClick={() => {
          setPage(id); setError(""); setNotice("");
          if (id === "history") loadInterviewHistory();
          if (id === "learningHistory") loadLearningProgress();
          if (id === "resume") loadResumeHistory();
        }}><Icon/>{label}</button>
      )}</nav>
      <button className="logout" onClick={logout}><LogOut/>Logout</button>
    </aside>
    <main className="main">
      <header><div><small>AI-POWERED CAREER GUIDANCE & PLACEMENT PORTAL</small><h2>{pageTitle}</h2></div><div className="student-chip">{student?.name || "Student"}</div></header>
      {error && <div className="alert error">{error}<button onClick={() => setError("")}>×</button></div>}
      {notice && <div className="alert success">{notice}<button onClick={() => setNotice("")}>×</button></div>}

      {page === "dashboard" && <>
        <section className="welcome"><div><h2>Welcome back, {student?.name || "Student"}!</h2><p>Your placement preparation workspace is ready.</p></div><GraduationCap size={58}/></section>
        <div className="cards">
          <article onClick={() => setPage("resume")}><FileText/><h3>Resume Analysis</h3><p>Upload your resume and compare it with a job description.</p><b>Analyze resume →</b></article>
          <article onClick={() => setPage("learning")}><BookOpen/><h3>Learning Hub</h3><p>Learn missing skills through lessons, examples and quizzes.</p><b>Explore learning →</b></article>
          <article onClick={() => setPage("interview")}><Mic/><h3>Voice Mock Interview</h3><p>Practice HR and technical questions using your microphone.</p><b>Start interview →</b></article>
          <article onClick={() => {setPage("history");loadInterviewHistory();}}><History/><h3>Interview History</h3><p>Review previous scores and feedback.</p><b>View history →</b></article>
          <article onClick={() => {setPage("learningHistory");loadLearningProgress();}}><ChartNoAxesCombined/><h3>Learning History</h3><p>Track completed lessons and quiz attempts.</p><b>View progress →</b></article>
        </div>
      </>}

      {page === "resume" && <section className="panel">
        <div className="section-heading"><div><h3>Resume Analysis & Job Matching</h3><p className="muted">Upload a text-based PDF resume and paste the job description you want to target.</p></div><Sparkles color="#5148df"/></div>
        <form onSubmit={analyzeResume} className="resume-form">
          <label className="upload-box"><Upload size={25}/><b>{resumeFile ? resumeFile.name : "Choose your resume (PDF)"}</b><span>Maximum file size: 8 MB</span><input type="file" accept="application/pdf,.pdf" onChange={e => {setResumeFile(e.target.files?.[0] || null);setResumeResult(null);}}/></label>
          <label>Job description<textarea rows="8" value={jobDescription} onChange={e => setJobDescription(e.target.value)} placeholder="Paste the complete job description here, including responsibilities and required skills..." required/></label>
          <button className="primary" disabled={busy || !resumeFile}>{busy ? "Analyzing resume..." : "Analyze Resume & Match Job"}</button>
        </form>
        {resumeResult && <ResumeResults result={resumeResult}/>}
        <div className="subsection"><h3>Previous resume analyses</h3>
          {resumeHistory.length === 0 ? <p className="muted">No saved resume analyses yet. Your next analysis will appear here.</p> :
            resumeHistory.map(item => <div className="history-item" key={item._id}><div><b>{item.filename}</b><p>Skills found: {(item.resumeSkills || []).join(", ") || "None identified"}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div><strong>{item.matchScore ?? 0}% match</strong></div>)}
        </div>
      </section>}

      {page === "learning" && <LearningPage catalog={catalog} catalogLoading={catalogLoading} catalogError={catalogError} reloadCatalog={loadCatalog} skill={skill} setSkill={k => {setSkill(k);setQuizAnswers({});setQuizResult(null);}} headers={headers} quizAnswers={quizAnswers} setQuizAnswers={setQuizAnswers} quizResult={quizResult} submitQuiz={submitQuiz} completeLesson={completeLesson}/>}
      {page === "interview" && <section className="panel interview">
        <div className="row-between"><div><h3>Practice interview</h3><p className="muted">Listen to each question and answer by speaking or typing.</p></div><Volume2/></div>
        <div className="tabs"><button className={category === "HR" ? "active" : ""} onClick={() => {setCategory("HR");setQIndex(0);setAnswer("");setInterviewResult(null);}}>HR Interview</button><button className={category === "Technical" ? "active" : ""} onClick={() => {setCategory("Technical");setQIndex(0);setAnswer("");setInterviewResult(null);}}>Technical Interview</button></div>
        <div className="question-box"><small>{category} QUESTION {qIndex+1} OF {questions.length}</small><h2>{questions[qIndex]}</h2><button className="secondary" onClick={() => speak(questions[qIndex])}><Volume2 size={17}/> Hear question</button></div>
        <label>Your answer</label><textarea rows="6" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Click Start microphone and speak, or type your answer here..."/>
        <div className="actions"><button className="secondary" onClick={startListening}><Mic size={17}/> Start microphone</button><button className="primary" disabled={busy} onClick={evaluateAnswer}>{busy ? "Evaluating..." : "Submit answer"}</button></div>
        {interviewResult && <div className="result"><div className="score">{interviewResult.score}<small>/100</small></div><div><h3>Feedback</h3><b>Strengths</b><ul>{(interviewResult.strengths || []).map((x,i)=><li key={i}>{x}</li>)}</ul><b>Improve</b><ul>{(interviewResult.feedback || []).map((x,i)=><li key={i}>{x}</li>)}</ul><small>{interviewResult.evaluation_note}</small></div><button className="primary" onClick={nextQuestion}>Next question</button></div>}
      </section>}

      {page === "history" && <section className="panel"><h3>Your interview attempts</h3>{interviewHistory.length === 0 ? <p className="muted">No interview attempts saved yet.</p> : interviewHistory.map(item => <div className="history-item" key={item._id}><div><b>{item.category} Interview</b><p>{item.question}</p><small>{new Date(item.createdAt).toLocaleString()}</small><p className="muted">{item.answer}</p></div><strong>{item.score}/100</strong></div>)}</section>}

      {page === "learningHistory" && <section className="panel"><h3>Your learning progress</h3>{learningProgress.length === 0 ? <p className="muted">No learning activity saved yet. Complete a lesson or quiz to see your progress.</p> : learningProgress.map(item => <div className="progress-card" key={item._id}><div className="row-between"><b>{item.skill.toUpperCase()}</b><span>{(item.completedLessons || []).length} lessons completed</span></div><p>Completed lesson IDs: {(item.completedLessons || []).join(", ") || "None"}</p><h4>Quiz attempts</h4>{(item.quizAttempts || []).length ? item.quizAttempts.map((q,i)=><p key={i}>Attempt {i+1}: {q.score}/{q.total} correct · {new Date(q.attemptedAt).toLocaleString()}</p>) : <p className="muted">No quiz attempts yet.</p>}</div>)}</section>}
    </main>
  </div>;
}

function ResumeResults({result}) {
  const a = result.analysis || {}, m = result.jobMatch || {};
  return <div className="analysis-results">
    <h3>Resume analysis results</h3>
    <div className="metric-grid"><div className="metric"><span>Skills identified</span><b>{a.skill_count ?? (a.skills || []).length}</b></div><div className="metric"><span>Job match score</span><b>{m.match_score ?? 0}%</b></div><div className="metric"><span>Career suggestions</span><b>{(a.career_recommendations || []).length}</b></div></div>
    <h4>Skills found in your resume</h4><SkillPills items={a.skills || []}/>
    <h4>Skills required by the job</h4><SkillPills items={m.job_skills || []}/>
    <div className="two-results"><div><h4>Matched skills</h4><SkillPills items={m.matched_skills || []} empty="No matching skills identified."/></div><div><h4>Skills to improve</h4><SkillPills items={m.missing_skills || []} empty="No missing skills identified."/></div></div>
    <h4>Career recommendations</h4>{(a.career_recommendations || []).length ? a.career_recommendations.slice(0,5).map((role,i)=><div className="recommendation" key={role.role || i}><div className="row-between"><b>{role.role}</b><strong>{role.final_score}%</strong></div><div className="meter"><span style={{width:`${Math.min(100,Math.max(0,role.final_score || 0))}%`}}/></div><small>Skill score: {role.skill_score}% · Similarity score: {role.semantic_score}%</small></div>) : <p className="muted">No career recommendations available.</p>}
    <p className="muted note">Scores are calculated from detected skills and text similarity. They are guidance indicators, not hiring decisions.</p>
  </div>;
}
function SkillPills({items,empty="No skills identified."}) {
  return items.length ? <div className="pills">{items.map(item=><span key={item}>{item}</span>)}</div> : <p className="muted">{empty}</p>;
}
function LearningPage({catalog,catalogLoading,catalogError,reloadCatalog,skill,setSkill,headers,quizAnswers,setQuizAnswers,quizResult,submitQuiz,completeLesson}) {
  const [data,setData] = useState(null), [err,setErr] = useState(""), [loading,setLoading] = useState(true);
  const [retryCount,setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function fetchLessons() {
      setData(null);
      setErr("");
      setLoading(true);
      try {
        const r = await getWithRetry(
          `${API}/learning/skill/${encodeURIComponent(skill)}`,
          { headers }
        );
        if (!cancelled) setData(r.data);
      } catch (e) {
        if (!cancelled) {
          setErr(e.response?.data?.error || "Could not load lessons. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchLessons();
    return () => { cancelled = true; };
  }, [skill, headers, retryCount]);

  function retryLessons() {
    setRetryCount(value => value + 1);
  }

  return <section className="panel">
    <h3>Choose a skill to learn</h3>
    <div className="skill-grid">
      {catalog.map(item => <button key={item.skill}
        className={skill === item.skill ? "skill active" : "skill"}
        onClick={() => setSkill(item.skill)}>
        <b>{item.skill.toUpperCase()}</b>
        <small>{item.description}</small>
        <span>{item.lesson_count} lessons</span>
      </button>)}
    </div>

    {catalogLoading && catalog.length === 0 && <p>Connecting to learning service...</p>}
    {catalogError && <div className="error">{catalogError} <button type="button" className="secondary" onClick={reloadCatalog}>Retry catalog</button></div>}
    {catalog.length === 0 && !catalogLoading && !catalogError && <p className="muted">No learning skills are available yet.</p>}
    {loading && <p>Loading {skill.toUpperCase()} lessons... The service may take a little time to wake up.</p>}
    {err && <div className="error">{err} <button type="button" className="secondary" onClick={retryLessons}>Retry lessons</button></div>}

    {data && <div className="learning-content">
      <h3>{data.skill.toUpperCase()} learning path</h3>
      <p>{data.description}</p>
      <div className="lesson-list">
        {(data.lessons || []).map(l => <article className="lesson" key={l.id}>
          <h4>{l.title}</h4><p>{l.content}</p><pre>{l.example}</pre>
          <button className="secondary" onClick={() => completeLesson(l.id)}><CheckCircle size={16}/> Mark completed</button>
        </article>)}
      </div>
      <h3>Video resources</h3>
      {(data.videos || []).map(v => <p key={v.url}><a href={v.url} target="_blank" rel="noreferrer">{v.title} ↗</a></p>)}
      <h3>Knowledge quiz</h3>
      {(data.quiz || []).map((q, i) => <div className="quiz-q" key={i}>
        <b>{i + 1}. {q.question}</b>
        {(q.options || []).map((opt, j) => <label className="option" key={j}>
          <input type="radio" name={`q${i}`} checked={Number(quizAnswers[i]) === j} onChange={() => setQuizAnswers(a => ({...a, [i]: j}))}/>{opt}
        </label>)}
      </div>)}
      <button className="primary" onClick={() => submitQuiz(data)}>Submit quiz</button>
      {quizResult && <div className="quiz-result">
        <b>Score: {quizResult.score}/{quizResult.total} ({quizResult.percentage}%)</b>
        {(quizResult.details || []).map((d, i) => <p key={i}>{d.correct ? "✓" : "✗"} {d.question}<br/><small>Correct answer: {d.correct_answer}. {d.explanation}</small></p>)}
      </div>}
    </div>}
  </section>;
}
