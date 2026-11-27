import json
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


with open("roles.json", "r", encoding="utf-8") as file:
    ROLES = json.load(file)


def calculate_skill_score(user_skills, required_skills):

    user_skills = set(skill.lower() for skill in user_skills)

    required_skills = set(
        skill.lower() for skill in required_skills
    )

    matched = user_skills.intersection(required_skills)

    missing = required_skills - user_skills

    if len(required_skills) == 0:
        return 0, [], []

    score = (
        len(matched) / len(required_skills)
    ) * 100

    return round(score, 2), list(matched), list(missing)


def calculate_semantic_score(resume_text, role_description):

    documents = [
        resume_text.lower(),
        role_description.lower()
    ]

    vectorizer = TfidfVectorizer(
        stop_words="english"
    )

    vectors = vectorizer.fit_transform(documents)

    similarity = cosine_similarity(
        vectors[0:1],
        vectors[1:2]
    )[0][0]

    return round(similarity * 100, 2)


def calculate_final_score(
    skill_score,
    semantic_score
):

    final_score = (
        0.70 * skill_score
        +
        0.30 * semantic_score
    )

    return round(final_score, 2)


def recommend_careers(
    resume_text,
    user_skills
):

    recommendations = []

    for role, data in ROLES.items():

        skill_score, matched, missing = calculate_skill_score(
            user_skills,
            data["skills"]
        )

        semantic_score = calculate_semantic_score(
            resume_text,
            data["description"]
        )

        final_score = calculate_final_score(
            skill_score,
            semantic_score
        )

        recommendations.append({
            "role": role,
            "skill_score": skill_score,
            "semantic_score": semantic_score,
            "final_score": final_score,
            "matched_skills": matched,
            "missing_skills": missing
        })

    recommendations.sort(
        key=lambda x: x["final_score"],
        reverse=True
    )

    return recommendations