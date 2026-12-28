NEWSPULSE AI - TASK 2 SUBMISSION
Team Diya Bafna AI & Automation Internship Assignment
Submitted by: Anish Kumar Sah
Submitted to: Team Diya Bafna
Source and runtime review: 25 December 2026

1. OVERVIEW
NewsPulse AI is a local news research dashboard that collects RSS metadata,
matches headlines and summaries against eight content preferences, calculates
an explainable relevance score, groups duplicate reports and alerts the user
to high-priority events. Demo and Live records are stored separately in SQLite.
The dashboard and application functionality were not redesigned for submission.
The accompanying ZIP contains the current source, not dependencies or credentials.

Read Project Documentation - NewsPulse AI.pdf for the architecture and separate
frontend/backend workflow diagrams, assignment mapping, evidence and proposals.
The original standalone assignment sheet was not present in the inspected
project; coverage is mapped to the requested features and eight coded topics.

2. PREREQUISITES AND VERIFIED STACK
Verified local environment: macOS, Python 3.13.7, Node.js 22.23.4, npm 10.9.9.
Use Python 3.13 and Node.js 22 to match this reviewed environment. Other OS and
Python versions were not tested in this review. Install uv for the setup below.
The rtk prefix is the workspace command wrapper; if unavailable elsewhere,
remove only "rtk proxy " and execute the remaining command normally.

Frontend: React 19, TypeScript 5.7, Vite 6 (build used 6.4.6), Tailwind CSS 4,
Lucide React, Recharts 2, Framer Motion 12, bundled Inter fonts.
Backend: Python, FastAPI, Uvicorn, Pydantic, HTTPX, Feedparser, APScheduler 3,
SQLite (Python standard library), NumPy, Sentence Transformers and PyTorch.
requirements.txt also declares scikit-learn and python-multipart; scikit-learn
is not directly used for the scoring formula. Test tools: pytest and Playwright.
package-lock.json and requirements.lock.txt preserve dependency versions.
AI: sentence-transformers/all-MiniLM-L6-v2, pretrained CPU embedding model.
This is semantic similarity, not a trained news classifier or default LLM.
No paid AI service, API key or password is required for the core application.
Internet is needed for initial installation/model download and live RSS feeds.

3. FOLDER STRUCTURE (INSIDE THE SOURCE ZIP)
NewsPulse-AI/
  README.txt                     This submission setup and demo guide
  README.md                      Existing detailed project notes
  WORKFLOWS.md                   Editable Mermaid workflow diagrams
  package.json, package-lock.json Frontend commands and dependency lock
  requirements*.txt              Python dependencies and environment lock
  vite.config.ts                 Vite plugins and /api proxy to port 8000
  tsconfig.json, index.html      TypeScript configuration and HTML entry
  playwright.config.ts           Browser test setup
  src/                           React dashboard, styles, search and types
  backend/                       main.py API/SQLite; ai.py; feeds.py
  data/                          Demo, incoming story, candidate data, manifest
                                 and historical URL/feed verification reports
  scripts/                       Launcher, model preparation, dataset tools
                                 and optional screen-recording script
  tests/                         Backend and browser tests
  artifacts/                     Verified dashboard PNG screenshots
  tools/build_submission.py      Editable PDF generation code (ReportLab)
  tools/submission-evidence/     Runtime snapshots used for document generation
  Submission/                    PDF and this README

SQLite is intentionally excluded. Startup creates data/newspulse.sqlite3 and
loads the 20 demo records if that collection is empty. Live starts empty.
Dependencies, model cache, .env files, credentials, build output, test caches,
recorded audio/video and temporary review files are excluded from the ZIP.

4. INSTALLATION (RUN FROM THE EXTRACTED NewsPulse-AI DIRECTORY)
Commands below target macOS/Linux shell paths:

  rtk proxy uv --cache-dir .cache/uv venv .venv --python 3.13
  rtk proxy uv --cache-dir .cache/uv pip install --python .venv/bin/python -r requirements.lock.txt
  rtk proxy npm ci --cache .cache/npm
  rtk proxy .venv/bin/python -c 'from backend.ai import Intelligence; Intelligence(); print("Local MiniLM model ready")'

The last command downloads/loads only the model; it does not rebuild the demo.
Alternatively, the existing model preparation utility is:
  rtk proxy .venv/bin/python -m scripts.prepare_model
That utility also creates data/candidate-analysis.json if candidate data exists.
On Windows, use .venv\Scripts\python.exe in place of .venv/bin/python.
Windows setup was not executed in this review.

Verification scope: existing locked Python packages were checked for dependency
compatibility (62 packages); a lockfile install dry-run required no changes.
An offline npm ci dry-run completed, and the actual production build passed.
A fresh internet installation into an empty environment was not performed.

5. EXACT STARTUP COMMANDS
Recommended combined launcher (starts frontend and backend):
  rtk proxy .venv/bin/python scripts/start.py

Demo without automatic network collection, AFTER caching the model:
  rtk proxy .venv/bin/python scripts/start.py --offline

Or start the processes in two terminals, both at the project root:
Terminal 1 - backend:
  rtk proxy .venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
Terminal 2 - frontend:
  rtk proxy npm run dev

Dashboard: http://127.0.0.1:5173
API docs:  http://127.0.0.1:8000/docs
Health:    http://127.0.0.1:8000/api/status
Use one backend worker. Wait until Settings shows local semantic AI "ready".
Ctrl+C stops the launcher and its child processes. Do not start a second copy
if the ports are already occupied; Vite can silently choose a higher port.

Optional production frontend build/preview (backend still required):
  rtk proxy npm run build
  rtk proxy npm run preview
Default preview URL: http://127.0.0.1:4173 (use the actual URL Vite prints).

6. ENVIRONMENT VARIABLES
The app reads process environment variables. It does NOT auto-load a .env file.
No environment variables are mandatory for the default local setup.

NEWSPULSE_DB: optional SQLite path; default data/newspulse.sqlite3. Parent
directory must already exist. Use a separate path for isolated demonstrations.
NEWSPULSE_OFFLINE=1: disable automatic startup and 30-minute RSS refresh;
also enables HF_HUB_OFFLINE in backend/ai.py. Manual Refresh News still makes
network requests, so avoid that action when demonstrating offline behavior.
HF_HUB_OFFLINE=1: force the Hugging Face client to use cached files.
HF_HOME: defaults to project .cache/huggingface. Set only for an existing
alternative model cache. The model is not included in the source ZIP.
TOKENIZERS_PARALLELISM: defaults to false.
OLLAMA_MODEL: optional installed local Ollama model name. Leave unset for the
default template-based recommendations. Ollama must run on 127.0.0.1:11434.

Example isolated offline launch (shell prefix sets variables for this process):
  rtk proxy env NEWSPULSE_DB=/tmp/newspulse-review.sqlite3 .venv/bin/python scripts/start.py --offline

Optional generation: install and run Ollama separately, install your chosen
model, set OLLAMA_MODEL to its exact installed name, then restart the backend.
The Generate button returns a temporary drawer result; it is not persisted in
SQLite or used by CSV export. Ollama generation was not runtime-tested here.

7. DEMONSTRATE ALL SUPPORTED FEATURES
1) Select Demo. In Settings choose Reset demo data and confirm. This replaces
   Demo articles, bookmarks and notification history, but keeps saved Demo
   thresholds and all Live data. Set thresholds to high=90, medium=70, low=50
   to reproduce the baseline results below.
2) Dashboard: inspect 20 collected, 16 relevant, 3 high priority, 1 duplicate
   and 4 rejected. AI Shortlisted has 15 unique relevant articles. Priority
   distribution: 3 High, 2 Medium, 11 Low, 4 Rejected. Scores range 26-95.
3) Open View analysis. Expand each score component; inspect the nearest
   preference, publisher excerpt, audience, hook, format, content angle,
   related reports and Original source link. Copy the Instagram hook.
4) Save a story; open Saved Articles; toggle the bookmark off/on. Inspect
   Duplicate Articles (includes representative and grouped reports) and
   Rejected Articles (with reasons). Counts and row counts can differ because
   the duplicate counter counts only secondary reports.
5) Search headlines/publishers using "BBC Business" or "india us trade".
   Search ignores case, repeated spaces and punctuation. It switches to All
   Articles; remaining explicit filters still apply. Clear search/filters.
6) Show filters: combine category, publisher, priority and From/To IST dates.
   Switch highest-relevance/newest sorting, list/grid, light/dark theme.
   Open Analytics and click the five charts/legends to filter stories.
   Resize to mobile; test the navigation drawer and Escape to close analysis.
7) Settings: alter low/medium/high thresholds, save and inspect recalculation.
   Invalid ordering is blocked. Restore 50/70/90 before the incoming demo.
   Inspect the eight preferences, model readiness and feed health.
8) Simulate incoming story. The separate genuine ICRA article is processed
   as a new arrival: total=21, high=4, shortlist=16, notifications=4 from 3.
   Click again: no additional URL or alert is added. Open Notifications,
   follow a story, mark individual notices or all notices read. Background
   alerts reach the open dashboard through a five-second polling interval.
9) Manual entry: reset Demo first, then Add Article using the fields from
   data/demo-new-story.json. Supply publication time in your local timezone;
   the form converts it to UTC. Do not invent a current publication date.
10) JSON import: use data/demo-articles.json in an empty Live collection or
    reset Demo and import a JSON ARRAY containing demo-new-story.json.
    The incoming-story file alone is an object, not a valid import array.
    CSV columns: headline,publisher,url,published_at,summary,image_url.
    The last two are optional. Limit: 1-200 records, at most 2,000,000 bytes.
    published_at needs an ISO timestamp with timezone and cannot be future.
    A bad row rejects the entire batch. Repeated normalized URLs are skipped.
11) Export downloads newspulse-shortlist.csv: all non-rejected, non-duplicate
    articles in the selected mode, regardless of current visible UI filters.
    Spreadsheet formula prefixes are escaped. Saved status is separate.
12) Online demonstration: restart without --offline, select Live and click
    Refresh News. Startup and every 30 minutes also trigger collection.
    Refresh News always targets Live and switches the UI to Live. Review
    per-feed health and source links. Successful sources continue if another
    fails; complete failure retains cached articles. Live counts vary.
13) Optional Generate with local model requires OLLAMA_MODEL and Ollama.
    Without configuration, the expected response is a clear disabled message;
    default article-specific hooks and angles remain available.

8. SOURCES, SCORING AND PERSISTENCE
Configured feeds (five endpoints, three publisher labels):
Economic Times economy:
  https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms
BBC Business:
  https://feeds.bbci.co.uk/news/business/rss.xml
Indian Express business:
  https://indianexpress.com/section/business/feed/
Indian Express sports:
  https://indianexpress.com/section/sports/feed/
Indian Express Bollywood:
  https://indianexpress.com/section/entertainment/bollywood/feed/

Up to 35 entries/feed are parsed; at most four per successful feed are selected
each refresh (20 total before already-known URL removal). This is sampling,
not exhaustive collection. HTTP timeouts are 18 seconds per feed, concurrent.
Demo contains ET=10, BBC=2, Indian Express=8; publication dates are preserved.
Frozen demo reference clock: 2026-12-24T20:09:30.920296+00:00.
Historical verification files record five successful feeds and 21 HTTP-200
article links. These saved checks do not guarantee future source availability.

The model embeds headline + summary, then uses the best cosine similarity to
eight references. Score components total 100: semantic=40, audience impact=25,
freshness=15, content potential=15, source hostname heuristic=5. Nonfinancial
content is capped at 49, so default low=50 rejects it. Lowering low below 50
can admit such stories. Scores are editorial heuristics, not probabilities.
See PDF or backend/ai.py for exact formulas and duplicate rules.

SQLite tables: articles (analysis payload, mode, URL, saved), notifications
(event/article ID, mode, headline, time, read), settings (per-mode thresholds),
metadata (update time/feed status). WAL journaling and a process RLock support
local writes. Duplicate URLs are unique within a mode; history persists.

9. VALIDATION COMPLETED FOR THIS SUBMISSION
  rtk proxy .venv/bin/python -m pytest -q
    Result: 8 passed; real cached MiniLM and temporary test databases.
  rtk proxy npm run build
    Result: TypeScript and Vite production build passed.
  rtk proxy uv --cache-dir .cache/uv pip check --python .venv/bin/python
    Result: 62 installed packages compatible.
  rtk proxy npm run test:e2e
    Result: 5 existing browser tests passed with an isolated config pointing
    to review frontend 15173/backend 18000 and a temporary database. Default
    config expects 5173 and requires both servers running.

To install the browser if needed:
  rtk proxy npm exec playwright install chromium
Browser tests reset Demo and exercise Live refresh. Run them on a disposable
NEWSPULSE_DB, not on a collection whose bookmarks/history must be retained.
Live review: all five feeds succeeded (35 parsed each); 20 articles were stored.
The 30-minute interval was verified in code, not by waiting a full interval.
No accuracy, engagement uplift, scalability or performance benchmark is claimed.

10. TROUBLESHOOTING AND LIMITATIONS
- UI cannot load: check both servers, /api/status and Vite's printed port.
  Vite proxies /api to port 8000. Do not change only one side of this pairing.
- Model loading/error: first run needs internet; finish model preparation before
  using offline mode. Preserve the Hugging Face cache or download it again.
- Torch aborts or EPERM while binding ports in an execution sandbox: run from
  a normal terminal. These sandbox restrictions occurred during review;
  verification passed outside that sandbox.
- "No module named pip" in a uv-created environment: use uv pip as above.
- Missing packages: rerun locked installs. A clean install on another platform
  may need platform wheels; it was not tested. Keep locks for reproducibility.
- Feed unavailable: inspect Settings. Network failures retain cached data.
  Cached source status is not fully restored into in-memory STATUS on restart.
- Offline mode is not a network firewall: manual refresh, external images and
  original-source links still need internet. Core text/analysis works cached.
- Empty filters: clear chips/date range. Dates are filtered by IST day. The
  relevant count includes duplicates; the shortlist/export excludes them.
- Reset retains customized thresholds. Restore defaults before comparisons.
- No email, Slack, OS push, Instagram connection, automatic posting or trained
  performance-learning system is implemented. Alerts appear in the open app.
- No login/multi-user authorization; use locally. Do not expose the API publicly.
- English semantic matching and keyword heuristics can misclassify. Nearest
  topic is not proof of factual relevance. Source reputation is a hostname list.
- Duplicate comparisons are pairwise against representatives and reanalysis
  covers the collection; no pagination/large-volume scale benchmark exists.
- Default summaries are publisher excerpts, hooks/angles are templates. An
  editor must review factual implications and any optional generated text.
- Live freshness changes when processing/reanalysis runs, not on each read.
- Dataset regeneration uses fixed candidate indices; do not rerun collect_demo,
  build_dataset or verify_dataset casually, since they overwrite saved files.
- SQLite and model cache are excluded intentionally. Preserve attribution and
  original links; the submission uses saved metadata for a personal demo.

11. BONUS PROPOSAL - NOT IMPLEMENTED
Use authorized Instagram Insights exports/API data plus deduplicated news
topic velocity to identify emerging subjects. Store topic, format, posting
time, reach, saves, shares and watch time where available. Compare similar
formats/windows; use saves/shares per reached account with minimum sample
sizes. Combine a transparent trend/performance signal with current relevance,
retain editorial override and evaluate on later held-out posts. No results
or engagement improvements are claimed for this proposed extension.

12. DOCUMENT GENERATION CODE
The source ZIP includes tools/build_submission.py and its evidence snapshots.
From the extracted root, with ReportLab installed in a documentation environment:
  rtk proxy uv venv .docs-venv --python 3.13
  rtk proxy uv pip install --python .docs-venv/bin/python reportlab
  rtk proxy .docs-venv/bin/python tools/build_submission.py
It rebuilds the PDF from captured review evidence; it does not rerun tests.
Use Poppler pdftoppm to render and visually review every regenerated page.

AUTHOR
Anish Kumar Sah
AI & Automation Internship - Task 2
Submitted to Team Diya Bafna
