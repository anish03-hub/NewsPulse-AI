# NewsPulse AI — News Intelligence Dashboard

Task 2 · AI & Automation Internship · Team Diya Bafna  
Submitted by **Anish Kumar Sah**

A working local research dashboard built with React, TypeScript, Vite, Tailwind, Lucide, Recharts, Framer Motion, FastAPI, SQLite, Feedparser and APScheduler. Real sentence-transformer embeddings run on the CPU; no paid API, model training, or API key is required.

## Open the application

- Dashboard: http://127.0.0.1:5173
- Interactive API documentation: http://127.0.0.1:8000/docs

From this project directory, after installation:

```sh
rtk proxy .venv/bin/python scripts/start.py
```

Stop both servers with Ctrl+C. If ports 8000 or 5173 are already occupied by this application, use the existing running instance or stop it before launching another.

For a fully offline screen recording after the initial installation and model download:

```sh
rtk proxy .venv/bin/python scripts/start.py --offline
```

The model is loaded directly from `.cache/huggingface` when available, avoiding network checks. Article images and original publisher pages are remote; unavailable images are hidden. All core demo workflows, text, fonts, scores, imports, charts and notifications work offline.

## Installation

Tested on this Apple Silicon Mac with Python 3.13 and Node 22. Python 3.11–3.13 and Node 20.19+ are recommended. `rtk` is the command wrapper requested by this workspace; the program following `rtk proxy` is the ordinary executable.

```sh
rtk proxy uv --cache-dir .cache/uv venv .venv --python 3.13
rtk proxy uv --cache-dir .cache/uv pip install --python .venv/bin/python -r requirements.lock.txt
rtk proxy npm ci --cache .cache/npm
rtk proxy .venv/bin/python -m scripts.prepare_model
rtk proxy .venv/bin/python scripts/start.py
```

The first model setup requires internet. MiniLM is a pretrained embedding model, not a generative language model. CPU inference uses two Torch threads and batches of 16 to keep the application practical on an 8 GB MacBook Air. The entire dependency environment, particularly PyTorch, is larger than the model itself. Only one backend worker is needed.

## What works

- Automatic RSS collection on backend startup, then every 30 minutes; manual refresh; bounded parallel fetches with timeouts and per-source error reporting.
- Independent live and demo SQLite collections, with persisted bookmarks, thresholds, analysis and notification history.
- Full-text headline/publisher search, topic/source/priority/date filters, score/newest sorting, list/grid view, light/dark themes and mobile navigation.
- Five data-derived statistics, five interactive charts, and chart legends that filter the relevant collection.
- Article analysis drawer with component scores, nearest reference topic, rejection rationale, affected audiences, grounded editorial suggestions and source links.
- JSON/CSV import, manual article entry, shortlist CSV export, hook copying and optional local generation.
- High-priority event alerts and toast notifications, unread counts, mark-as-read controls, and deduplication of repeated alerts. The browser polls SQLite-backed results every five seconds.

## Real data and provenance

The dashboard uses the public reader organization in [Feedly's reference](https://feedly.com/news-reader) as inspiration, with an original NewsPulse identity and layout.

RSS endpoints were discovered from the publishers' directories and verified by fetching actual feeds:

| Source | Verified feed |
| --- | --- |
| Economic Times | https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms |
| BBC Business | https://feeds.bbci.co.uk/news/business/rss.xml |
| Indian Express Business | https://indianexpress.com/section/business/feed/ |
| Indian Express Sports | https://indianexpress.com/section/sports/feed/ |
| Indian Express Bollywood | https://indianexpress.com/section/entertainment/bollywood/feed/ |

Publisher directories: [Economic Times](https://economictimes.indiatimes.com/rss.cms), [Indian Express](https://indianexpress.com/rss/). Only successfully verified feeds are integrated. This implementation does not claim to collect from Mint, Business Standard, Moneycontrol or RBI.

`data/feed-verification.json` records the successful checks and timestamps. Each of the 20 demo records and the separate incoming story retains an original URL, publisher, unmodified publication date, feed URL and verification timestamp. `data/article-verification.json` records HTTP 200 responses for all 21 original links. Missing summaries were filled from the original page's metadata description, with provenance recorded. Summaries are publisher excerpts, not invented reporting.

Live refresh takes up to four recent records from each successful feed (around 20 total). It skips already collected URLs and retains previously saved articles. A failed source does not cancel successful sources; total feed failure returns cached data. With no cached data, the collection is empty and import/add remain available.

Data is saved for this personal, non-commercial internship demonstration. RSS access does not grant rights to republish full articles or images. Economic Times and Indian Express publish personal/non-commercial feed terms; preserve attribution and original links. Recheck permissions before commercial deployment or redistribution.

## Scoring methodology

Eight assignment reference topics are embedded with `sentence-transformers/all-MiniLM-L6-v2`. Headlines plus available summaries are embedded with the same model and normalized; the dot product therefore equals cosine similarity. Embeddings are reused in memory during refreshes.

| Component | Maximum | Calculation |
| --- | ---: | --- |
| Semantic relevance | 40 | `40 × clip((best_cosine − 0.12) / 0.43, 0, 1)` |
| Audience/financial impact | 25 | 10 for financial evidence; +5 each for Indian context, policy/rule/report relevance, and a practical audience signal |
| Freshness | 15 | `15 × max(0, 1 − age_in_hours / 168)` |
| Creation potential | 15 | 5 for financial evidence; +5 each for explanatory policy content and audience implications |
| Source credibility | 5 | 5 for an allowlisted publisher hostname, otherwise 2; the display-name field cannot spoof this |

Component values are rounded to one decimal; their sum is rounded to a whole number. A financial-evidence gate caps nonfinancial sports, celebrity or general stories at 49. This transparent gate supplements semantic similarity because sports/gossip can otherwise match the entertainment reference topics. Olympic gold without a financial context is excluded from the precious-metal signal.

Default levels: **90–100 High**, **70–89 Medium**, **50–69 Low**, **below 50 Rejected**. Thresholds are editable per collection. These are editorial ranking heuristics, not probabilities, factuality guarantees, or validated predictions of social-media engagement. The source score is a hostname heuristic, not an article-level credibility judgment.

Demo freshness uses the **frozen verified capture clock** in `data/demo-manifest.json`. Article publication timestamps are never rewritten. Live data uses the current UTC clock. The UI explains this distinction in Settings and score analysis. The separate incoming story simulates *arrival* of a genuine saved article, not a newly published report.

## Duplicate detection

Exact URL normalization removes tracking parameters/fragments and normalizes hostnames and trailing slashes. The database prevents repeated URLs within each collection. Identical normalized headlines within 72 hours are grouped. Semantic matching requires cosine ≥0.78 within 48 hours, shared significant headline words, compatible numeric details and no contradictory rate direction. A narrowly scoped RBI policy signature resolves Reserve Bank/RBI and repo/policy-interest-rate synonyms within 24 hours, checking direction, numbers and forecast-versus-decision wording.

The earliest publication is the representative (ID breaks ties). Reports and all original links remain available. Different dates, rates or directions are kept separate. Notifications are checked against every member of an event group, including when an older representative arrives later. This conservative method can miss paraphrases and should be inspected by editors; it is not a full named-entity/event extraction system.

## Recommendations and optional generation

Default factual summaries are publisher excerpts. Audience, angle, hook and format suggestions are **article-specific templates**, informed by semantic matching and textual evidence. They avoid inventing figures. A question about a possible impact is an editorial prompt, not a confirmed causal claim.

An optional generative adapter supports an existing **local Ollama** model. Install/run Ollama and a suitable small model separately, then set `OLLAMA_MODEL` to its installed name before launching. The “Generate with optional local model” button calls only `127.0.0.1:11434`, returns schema-checked JSON, and labels generated output for review. No cloud API or key is used. The optional runtime is not installed or downloaded by this project; the default tested application does not depend on it.

## Import format

JSON accepts an array of 1–200 articles. CSV uses these same column names. Limit: 2 MB. Required: `headline`, `publisher`, `url`, `published_at`. Optional: `summary`, `image_url`. Timestamps must be ISO 8601 with timezone and must not be in the future. The manual form converts the user's local time to UTC. Filters operate on IST calendar dates.

Use the genuine `data/demo-new-story.json` record as a manual-entry reference, or `data/demo-articles.json` as a complete JSON import sample. Validation is atomic: if any row is invalid, nothing is imported. Repeated URLs are skipped. CSV export protects spreadsheet clients against formula injection.

## Bonus — Instagram trends and learning from past performance

The prototype already suggests a hook and format for each shortlisted story. An extension could rank topics using recent public news coverage and authorized Instagram insights alongside the existing relevance score.

1. Group related stories by topic and compare mention counts across recent and previous time windows. Deduplicate syndicated reports so a single event does not inflate the trend signal.
2. With the team's permission, import historical post performance from Instagram Insights exports or an approved Meta API integration. Store format, topic, publication time, reach, saves, shares and watch time where available.
3. Compare similar formats and observation windows. Use saves and shares per reached account, plus watch time for reels, to estimate which topics resonate. Track sample sizes and avoid strong conclusions from sparse data.
4. Combine the trend signal and historical performance with semantic relevance as a configurable ranking input. Show the contributing evidence and let editors override suggestions. Evaluate on later posts to check whether the ranking improves.
5. Keep account access optional, restrict access to imported insights and avoid collecting follower identities. The current app does not connect to Instagram or claim live Instagram trend data.

## Recording walkthrough

1. Start offline and open the dashboard in Demo mode.
2. Settings → Reset demo data. The pipeline recalculates all 20 saved records.
3. Inspect a high-priority story, its score breakdown and suggested hook. Copy the hook and save the article.
4. Open Saved Articles, then Duplicate Articles and Rejected Articles to explain filtering.
5. Use a source/topic filter, switch to grid view and explore clickable analytics.
6. Click **Simulate incoming story**. The separate ICRA article is analyzed and triggers a high-priority notification under default thresholds. A second click does not create another record or alert.
7. Open notifications and mark the story as read. Demonstrate an import or add a genuine article manually.
8. Switch to live mode only when online; click Refresh News to collect current sources.

## Validation and project map

```sh
rtk proxy .venv/bin/python -m pytest -q
rtk proxy npm run build
rtk proxy npm exec playwright install chromium
rtk proxy npm run test:e2e
```

The backend tests run actual cached MiniLM embeddings and use a temporary SQLite database. They cover sport/entertainment financial distinctions, date/number-aware duplicates, genuine demo results, event notification uniqueness, import validation, bookmark isolation, threshold validation, URL normalization and cached fallback. Browser tests require both local servers and cover research workflows and mobile layout. Screenshots are saved in `artifacts/`.

- `backend/ai.py`: semantic matching, explainable scores, duplicate detection and recommendations.
- `backend/main.py`: API, SQLite persistence, scheduling, notifications and optional local generation.
- `backend/feeds.py`: verified RSS endpoints, bounded network collection and metadata parsing.
- `src/`: responsive React dashboard and styles.
- `data/`: genuine demo snapshots, provenance and verification reports; SQLite is ignored by Git.
- `scripts/`: launcher, model download and reproducible data capture tools.
- `tests/`: real-model backend tests and browser integration tests.

This is a single-user local application bound to loopback. Authentication, multi-user authorization, cloud deployment, email delivery and full-article crawling are outside the implemented scope. Keep it local unless those deployment concerns are added deliberately.
