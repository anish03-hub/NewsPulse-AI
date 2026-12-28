import json
from datetime import datetime, timezone
from pathlib import Path
from backend.ai import Intelligence

ai = Intelligence()
path = Path("data/candidate-articles.json")
if path.exists():
    articles = json.loads(path.read_text())
    for i, a in enumerate(articles):
        a["id"] = str(i)
    ai.analyze(articles, {"high":90,"medium":70,"low":50}, datetime.now(timezone.utc))
    Path("data/candidate-analysis.json").write_text(json.dumps(articles, indent=2))
    for a in articles:
        print(a['id'], a['score'], a['priority'], 'duplicate=' + str(a['duplicate_of']), a['headline'])
print("Local MiniLM model ready")
