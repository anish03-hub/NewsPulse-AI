"""Capture genuine RSS metadata for a personal, offline demonstration."""
import json
from pathlib import Path
from backend.feeds import collect

root = Path(__file__).resolve().parents[1] / "data"
root.mkdir(exist_ok=True)
articles, statuses = collect()
(root / "feed-verification.json").write_text(json.dumps(statuses, indent=2))
(root / "candidate-articles.json").write_text(json.dumps(articles, indent=2))
for status in statuses:
    print(status)
for index, article in enumerate(articles):
    print(index, article['published_at'], article['publisher'], article['headline'])
