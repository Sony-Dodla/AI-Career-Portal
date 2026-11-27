import re

FILLER_WORDS = {"um", "uh", "like", "actually", "basically", "you know"}

def evaluate_answer(category: str, question: str, answer: str):
    text = answer.strip()
    words = re.findall(r"[A-Za-z0-9+#.']+", text)
    lower_words = [w.lower() for w in words]
    unique_ratio = len(set(lower_words)) / max(len(lower_words), 1)
    length_score = min(len(words) / (45 if category == "HR" else 35), 1) * 35
    relevance_terms = set(re.findall(r"[a-zA-Z]{4,}", question.lower()))
    answer_terms = set(re.findall(r"[a-zA-Z]{4,}", text.lower()))
    overlap = len(relevance_terms & answer_terms) / max(len(relevance_terms), 1)
    relevance_score = min(30, overlap * 60)
    structure_score = 20 if any(x in text.lower() for x in ["because", "for example", "first", "then", "result", "therefore"]) else 10
    clarity_score = 15 if len(words) >= 12 and unique_ratio >= 0.45 else 7
    score = round(min(100, length_score + relevance_score + structure_score + clarity_score))
    strengths, feedback = [], []
    if len(words) >= 25: strengths.append("You provided a reasonably detailed response.")
    if any(x in text.lower() for x in ["for example", "such as", "when i", "in my project"]):
        strengths.append("You included an example or practical context.")
    if not strengths: strengths.append("You attempted the question; use a clearer structure next time.")
    if len(words) < 20: feedback.append("Expand your answer with a clear explanation and one example.")
    if not any(x in text.lower() for x in ["because", "for example", "first", "then", "result"]):
        feedback.append("Try using a structured format: situation, action, result for HR; definition, explanation, example for technical questions.")
    if len(words) > 130: feedback.append("Keep the answer concise and focus on the most relevant points.")
    if not feedback: feedback.append("Good attempt. Add specific details and keep practicing for a stronger answer.")
    return {
        "score": score,
        "strengths": strengths,
        "feedback": feedback,
        "word_count": len(words),
        "evaluation_note": "This is an educational rule-based estimate, not an LLM or human HR assessment."
    }
