# NewsPulse AI workflows

Prepared for Team Diya Bafna by Anish Kumar Sah.

## Frontend workflow

The React application provides the research interface and displays results calculated by the backend.

```mermaid
flowchart TD
    A[Open dashboard] --> B[Select demo or live collection]
    B --> C[Request articles, statistics, settings and notifications]
    C --> D[Display cards, counts and navigation]
    D --> E[Search headlines or publishers]
    D --> F[Choose category, source, priority or date filters]
    E --> G[Filter and sort loaded articles in the browser]
    F --> G
    G --> H[Select a story]
    H --> I[Open analysis drawer]
    I --> J[Inspect scores, rationale, audience, hook and format]
    J --> K[Copy hook or open original source]
    J --> L[Send bookmark update to backend]
    D --> M[Open analytics]
    M --> N[Click chart or legend to filter articles]
    D --> O[Add article, import file or refresh news]
    O --> P[Send request to backend]
    P --> C
    Q[Poll every five seconds] --> C
    C --> R[Show toast for a newly observed unread high-priority alert]
```

1. On load or collection change, the browser requests the selected collection from `/api/dashboard`.
2. It renders the feed and database-derived counts. Search, filters and sorting operate on the articles returned by that API. Search switches to All Articles, and active filters remain visible.
3. Selecting a card opens the analysis drawer with scores and recommendations already calculated by the backend.
4. Bookmarking, marking notifications read, changing thresholds and adding or importing articles call the corresponding backend endpoints. The browser reloads the collection after successful changes.
5. A five-second polling cycle picks up background updates and triggers a toast for newly observed unread notifications.
6. Recharts displays distributions calculated from returned database records. Theme preference is stored in the browser. Responsive CSS adapts navigation and drawers to smaller screens.

The frontend uses React, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts and Framer Motion. It does not calculate semantic embeddings or priority scores.

## Backend workflow

FastAPI collects and validates article records, runs local AI analysis and stores results in SQLite.

```mermaid
flowchart TD
    A[Start FastAPI] --> B[Initialize SQLite and load cached MiniLM model]
    B --> C[Initialize saved demo collection when absent]
    B --> D[Collect live RSS feeds when online]
    E[Thirty-minute scheduler or manual refresh] --> D
    D --> F[Fetch feeds independently with timeouts]
    F --> G[Parse publisher metadata and publication dates]
    F --> H[Retain cached data when sources fail]
    I[Manual entry or CSV/JSON import] --> J[Validate fields, URLs and timestamps]
    G --> K[Select collection and skip previously stored normalized URLs]
    J --> K
    C --> K
    K --> L[Embed headlines and summaries with MiniLM]
    L --> M[Compare with eight reference-topic embeddings]
    M --> N[Calculate five score components and financial-evidence gate]
    N --> O[Assign configurable priority and rejection explanation]
    O --> P[Generate article-specific hook, angle, audience and format suggestions]
    P --> Q[Group duplicate events using URL, headline, semantics, dates and details]
    Q --> R[Persist article analysis in SQLite]
    R --> S{New high-priority event without a prior group alert?}
    S -->|Yes| T[Persist notification]
    S -->|No| U[Keep existing event notification history]
    T --> V[Return current data to frontend]
    U --> V
    H --> V
```

1. Startup initializes tables and loads the pretrained all-MiniLM-L6-v2 model on the CPU. A cached model supports offline operation.
2. Online startup, scheduled refreshes and the Refresh News action collect verified RSS feeds. Each feed has its own timeout and failure handling. Manual entry and imports supply additional records through validation.
3. Processing keeps demo and live collections separate and skips URLs already collected in that collection.
4. MiniLM embeds article headlines and summaries. Cosine similarity against the eight assignment reference topics supplies the semantic relevance component.
5. The scoring pipeline combines semantic relevance, financial impact, freshness, content potential and source credibility. Configurable thresholds determine priority. Nonfinancial stories receive a score cap and a rejection explanation where applicable.
6. Article-specific templates produce hooks, audience descriptions and content angles. Publisher excerpts provide the default factual summaries.
7. Duplicate detection checks normalized identities and semantic similarity with date, numeric and event-direction safeguards. Original source links are retained.
8. SQLite stores article analysis, bookmarks, settings and notification history. A high-priority event produces one stored alert unless its group already has an alert.
9. API responses expose collection results. CSV export returns unique shortlisted stories with spreadsheet formula protection.

The backend uses Python, FastAPI, SQLite, Feedparser, HTTPX, APScheduler and Sentence Transformers. The model is pretrained and requires no training or paid API key.

## Frontend and backend connection

| User action | API route | Backend result |
| --- | --- | --- |
| Load or poll collection | `GET /api/dashboard?mode=demo` | Articles, statistics, settings and notifications |
| Inspect collection health | `GET /api/status` | Model and feed status |
| Refresh news | `POST /api/refresh` | Collect and analyze live records |
| Add an article | `POST /api/articles` | Validate and run analysis |
| Import JSON or CSV | `POST /api/import` | Validate the batch and process accepted records |
| Toggle bookmark | `PATCH /api/articles/{id}/save` | Persist saved status |
| Mark notifications read | `POST /api/notifications/read` | Update notification history |
| Change thresholds | `PUT /api/settings` | Save settings and reanalyze the collection |
| Export shortlist | `GET /api/export` | Download CSV |
| Reset demo | `POST /api/demo/reset` | Reload and analyze 20 genuine saved articles |
| Simulate incoming story | `POST /api/demo/new-story` | Process a separate genuine saved article |
| Optional richer generation | `POST /api/articles/{id}/generate` | Use a separately configured local Ollama model |

Collection-specific requests use the `mode` parameter. Live refresh always targets the live collection. Vite forwards local frontend API requests to FastAPI.

## Demonstration and limitations

- Demo scoring uses a frozen capture clock and preserves original publication dates. Live scoring uses the current time.
- The default hook and angle suggestions use templates informed by semantic matching. Optional generative output requires a separately installed and configured local model.
- Notifications reach the browser through polling, so a background alert may take up to approximately five seconds to appear after processing.
- Duplicate grouping and relevance scoring use documented heuristics and benefit from editorial review.
- Instagram trend detection and learning from historical post performance are proposed extensions described in the README. They are not connected to an Instagram account in the current prototype.
- The application is designed for local, single-user use.
