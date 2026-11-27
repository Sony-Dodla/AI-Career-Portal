ROADMAP = {

    "python": {
        "priority": "High",
        "duration": "2 weeks",
        "recommendation": "Practice Python programming and data structures."
    },

    "sql": {
        "priority": "High",
        "duration": "2 weeks",
        "recommendation": "Learn joins, subqueries, aggregation and window functions."
    },

    "statistics": {
        "priority": "High",
        "duration": "2 weeks",
        "recommendation": "Learn probability, distributions, correlation and hypothesis testing."
    },

    "power bi": {
        "priority": "Medium",
        "duration": "2 weeks",
        "recommendation": "Learn dashboards, data modeling and Power BI visualization."
    },

    "tableau": {
        "priority": "Medium",
        "duration": "2 weeks",
        "recommendation": "Learn Tableau dashboards and interactive visualizations."
    },

    "machine learning": {
        "priority": "High",
        "duration": "3 weeks",
        "recommendation": "Learn supervised learning, unsupervised learning and model evaluation."
    },

    "deep learning": {
        "priority": "High",
        "duration": "3 weeks",
        "recommendation": "Learn neural networks and deep learning architectures."
    },

    "nlp": {
        "priority": "Medium",
        "duration": "2 weeks",
        "recommendation": "Learn text preprocessing, embeddings and NLP models."
    },

    "tensorflow": {
        "priority": "Medium",
        "duration": "2 weeks",
        "recommendation": "Build and train machine learning models using TensorFlow."
    },

    "pytorch": {
        "priority": "Medium",
        "duration": "2 weeks",
        "recommendation": "Learn neural network implementation using PyTorch."
    }
}


def generate_roadmap(missing_skills):

    roadmap = []

    for skill in missing_skills:

        skill_lower = skill.lower()

        if skill_lower in ROADMAP:

            roadmap.append({
                "skill": skill,
                **ROADMAP[skill_lower]
            })

        else:

            roadmap.append({
                "skill": skill,
                "priority": "Medium",
                "duration": "2 weeks",
                "recommendation": f"Learn the fundamentals of {skill}."
            })

    return roadmap