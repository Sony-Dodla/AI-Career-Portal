import re


SKILLS = {
    "Programming": [
        "python",
        "java",
        "c++",
        "c",
        "javascript",
        "typescript"
    ],

    "Data": [
        "sql",
        "excel",
        "pandas",
        "numpy",
        "power bi",
        "tableau",
        "statistics"
    ],

    "AI/ML": [
        "machine learning",
        "deep learning",
        "tensorflow",
        "pytorch",
        "nlp",
        "scikit-learn"
    ],

    "Web Development": [
        "html",
        "css",
        "react",
        "node.js",
        "express",
        "mongodb"
    ],

    "Tools": [
        "git",
        "github",
        "docker",
        "aws"
    ]
}


def extract_skills(text):

    text = text.lower()

    found_skills = []

    for category, skill_list in SKILLS.items():

        for skill in skill_list:

            pattern = r"\b" + re.escape(skill.lower()) + r"\b"

            if re.search(pattern, text):
                found_skills.append(skill)

    return sorted(list(set(found_skills)))