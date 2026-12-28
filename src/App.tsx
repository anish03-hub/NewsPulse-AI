import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bookmark,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Filter,
  Flame,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  List,
  Loader2,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import type { Article, Dashboard, Settings } from "./types";
import { matchesSearch, istDay } from "./search";

type Mode = "demo" | "live";
const nav = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "all", label: "All Articles", icon: FileText, count: "total" },
  { key: "high", label: "High Priority", icon: Flame, count: "high" },
  {
    key: "relevant",
    label: "AI Shortlisted",
    icon: Sparkles,
    count: "shortlist",
  },
  { key: "saved", label: "Saved Articles", icon: Bookmark, count: "saved" },
  {
    key: "duplicates",
    label: "Duplicate Articles",
    icon: Layers,
    count: "duplicates",
  },
  {
    key: "rejected",
    label: "Rejected Articles",
    icon: XCircle,
    count: "rejected",
  },
];
const titles: Record<string, string> = {
  dashboard: "Your news, distilled.",
  all: "The complete picture.",
  high: "Stories worth moving on.",
  relevant: "Signal, selected.",
  saved: "Your next great story.",
  duplicates: "One event. Every source.",
  rejected: "Outside the brief.",
  notifications: "Stay ahead of the story.",
  analytics: "Intelligence in numbers.",
  settings: "Make it your own.",
};
const ist = (date: string, full = false) =>
  new Date(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    ...(full
      ? { day: "numeric", month: "short", year: "numeric" }
      : { day: "numeric", month: "short" }),
    hour: "2-digit",
    minute: "2-digit",
  }) + " IST";
const palette = [
  "#088366",
  "#7bb9a4",
  "#dca94d",
  "#59789b",
  "#aaa8c1",
  "#d67e76",
];
async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch("/api" + path, options);
  if (!res.ok) {
    let message = "Request failed";
    try {
      const body = await res.json();
      message =
        typeof body.detail === "string"
          ? body.detail
          : JSON.stringify(body.detail);
    } catch {
      message = res.statusText;
    }
    throw new Error(message);
  }
  return res.json();
}
function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const nodes = ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a,input,select,textarea,[tabindex="0"]',
        );
        if (!nodes?.length) return;
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = original;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="modal-shade"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className={"modal " + (wide ? "drawer" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <div className="modal-header">
          <span>{title}</span>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={close}
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState<Dashboard | null>(null),
    [mode, setMode] = useState<Mode>("demo"),
    [section, setSection] = useState("dashboard"),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState(""),
    [priority, setPriority] = useState(""),
    [source, setSource] = useState(""),
    [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [sort, setSort] = useState("score"),
    [view, setView] = useState("list"),
    [filters, setFilters] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [mobileNav, setMobileNav] = useState(false),
    [dark, setDark] = useState(
      () => localStorage.getItem("newspulse-theme") === "dark",
    ),
    [selected, setSelected] = useState<string | null>(null),
    [modal, setModal] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [toast, setToast] = useState<{ text: string; article?: string } | null>(
      null,
    ),
    [generated, setGenerated] = useState<{
      generated: { summary: string; hook: string; angle: string };
      method: string;
    } | null>(null);
  const newAlert = useRef(false);
  const seen = useRef<Set<string> | null>(null),
    fileRef = useRef<HTMLInputElement>(null),
    modeRef = useRef(mode);
  modeRef.current = mode;
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("newspulse-theme", dark ? "dark" : "light");
  }, [dark]);
  async function load(target = mode) {
    try {
      const next = await api<Dashboard>("/dashboard?mode=" + target);
      if (modeRef.current !== target) return;
      setData(next);
      setError("");
      if (seen.current) {
        const incoming = next.notifications.find(
          (n) => !seen.current!.has(n.id) && !n.read,
        );
        if (incoming) {
          newAlert.current = true;
          setToast({
            text: "High-priority story: " + incoming.headline,
            article: incoming.article_id,
          });
        }
      }
      seen.current = new Set(next.notifications.map((n) => n.id));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    setData(null);
    seen.current = null;
    void load(mode);
    const interval = setInterval(() => void load(mode), 5000);
    return () => clearInterval(interval);
  }, [mode]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 7000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  async function action(path: string, options?: RequestInit, message?: string) {
    newAlert.current = false;
    setBusy(true);
    setError("");
    try {
      const result = await api<any>(path, { method: "POST", ...options });
      await load();
      if (message && !newAlert.current) setToast({ text: message });
      return result;
    } catch (e) {
      setError((e as Error).message);
      setToast({ text: (e as Error).message });
      return null;
    } finally {
      setBusy(false);
    }
  }
  function go(key: string) {
    setSection(key);
    setMobileNav(false);
    setCategory("");
    setPriority("");
    setSource("");
    setQuery("");
    setStart("");
    setEnd("");
  }
  function clearFilters() {
    setCategory("");
    setPriority("");
    setSource("");
    setStart("");
    setEnd("");
    setQuery("");
  }
  function updateFilter(
    key: "category" | "priority" | "source" | "start" | "end",
    value: string,
  ) {
    const setters = {
      category: setCategory,
      priority: setPriority,
      source: setSource,
      start: setStart,
      end: setEnd,
    };
    setters[key](value);
    // Explicit choices must not be silently excluded by the curated landing feed.
    const conflictingPriority =
      key === "priority" &&
      value &&
      ((section === "high" && value !== "High") ||
        (section === "rejected" && value !== "Rejected") ||
        (section === "relevant" && value === "Rejected"));
    if ((section === "dashboard" && value) || conflictingPriority)
      setSection("all");
  }
  const activeFilters = [
    { key: "category" as const, label: "Category", value: category },
    { key: "priority" as const, label: "Priority", value: priority },
    { key: "source" as const, label: "Publisher", value: source },
    { key: "start" as const, label: "From", value: start },
    { key: "end" as const, label: "To", value: end },
  ].filter((filter) => filter.value);
  const articles = data?.articles || [],
    stats = data?.stats || {},
    unread = data?.notifications.filter((n) => !n.read).length || 0;
  const article = articles.find((a) => a.id === selected);
  function select(id: string) {
    setSelected(id);
    setGenerated(null);
  }
  function save(a: Article) {
    void action(
      "/articles/" + a.id + "/save?mode=" + mode,
      { method: "PATCH" },
      a.saved ? "Removed from saved articles" : "Article saved",
    );
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast({ text: "Instagram hook copied" });
    } catch {
      setError(
        "Clipboard is unavailable. Select and copy the hook text directly.",
      );
    }
  }
  const filtered = articles
    .filter((a) => {
      if (section === "high" && (a.priority !== "High" || a.duplicate_of))
        return false;
      if (
        section === "relevant" &&
        (a.priority === "Rejected" || a.duplicate_of)
      )
        return false;
      if (section === "saved" && !a.saved) return false;
      if (
        section === "duplicates" &&
        !a.duplicate_of &&
        !articles.some((b) => b.duplicate_of === a.id)
      )
        return false;
      if (section === "rejected" && a.priority !== "Rejected") return false;
      if (
        section === "dashboard" &&
        (a.priority === "Rejected" || a.duplicate_of)
      )
        return false;
      const day = istDay(a.published_at);
      return (
        matchesSearch(a.headline, a.publisher, query) &&
        (!category || a.category === category) &&
        (!priority || a.priority === priority) &&
        (!source || a.publisher === source) &&
        (!start || day >= start) &&
        (!end || day <= end)
      );
    })
    .sort((a, b) =>
      sort === "score"
        ? b.score - a.score
        : new Date(b.published_at).getTime() -
          new Date(a.published_at).getTime(),
    );
  async function importFile(file: File) {
    const form = new FormData();
    form.append("file", file);
    const result = await action("/import?mode=" + mode, { body: form });
    if (result)
      setToast({
        text: `Imported ${result.added} new articles; analysis complete`,
      });
    if (fileRef.current) fileRef.current.value = "";
  }
  async function submitArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    payload.published_at = new Date(String(payload.published_at)).toISOString();
    const result = await action("/articles?mode=" + mode, {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (result) {
      setModal(null);
      setToast({
        text: result.added
          ? "Article added and analyzed"
          : "This article is already in your collection",
      });
    }
  }
  const isFeed = !["settings", "analytics", "notifications"].includes(section);
  return (
    <div
      className={
        "app " + (collapsed ? "collapsed " : "") + (mobileNav ? "nav-open" : "")
      }
    >
      <input
        type="file"
        accept=".json,.csv"
        ref={fileRef}
        hidden
        onChange={(e) =>
          e.target.files?.[0] && void importFile(e.target.files[0])
        }
      />
      {mobileNav && (
        <button
          className="nav-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileNav(false)}
        />
      )}
      <aside className="sidebar">
        <a href="#dashboard" className="brand" onClick={() => go("dashboard")}>
          <span className="brand-mark">
            <Activity size={24} />
          </span>
          <span className="brand-word">
            NewsPulse<span className="brand-ai">AI</span>
          </span>
        </a>
        <div className="workspace">
          <span className="workspace-icon">D</span>
          <div>
            <strong>Team Diya Bafna</strong>
            <small>Content intelligence workspace</small>
          </div>
          <ChevronDown size={14} />
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          {nav.map((n) => (
            <button
              key={n.key}
              aria-label={n.label}
              title={n.label}
              className={"nav-item " + (section === n.key ? "active" : "")}
              onClick={() => go(n.key)}
            >
              <n.icon size={18} />
              <span>{n.label}</span>
              {n.count && <b>{stats[n.count] || 0}</b>}
            </button>
          ))}
        </nav>
        <div className="nav-separator" />
        <nav>
          {[
            { key: "notifications", label: "Notifications", icon: Bell },
            { key: "analytics", label: "Analytics", icon: BarChart3 },
            { key: "settings", label: "Settings", icon: Settings2 },
          ].map((n) => (
            <button
              key={n.key}
              aria-label={n.label}
              title={n.label}
              className={"nav-item " + (section === n.key ? "active" : "")}
              onClick={() => go(n.key)}
            >
              <n.icon size={18} />
              <span>{n.label}</span>
              {n.key === "notifications" && unread > 0 && (
                <b className="unread-count">{unread}</b>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="engine-card">
            <span
              className={
                "status-dot " +
                (data?.status.state === "ready" ? "" : "pending")
              }
            />
            <strong>
              {data?.status.state === "ready"
                ? "Local AI is running"
                : "AI is starting"}
            </strong>
            <p>Small model. Meaningful signals.</p>
            <small>MiniLM · On-device intelligence</small>
          </div>
          <div className="profile">
            <span className="avatar">AS</span>
            <div>
              <strong>Anish Kumar Sah</strong>
              <small>AI & Automation Intern</small>
            </div>
            <button
              className="icon-button collapse-button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? (
                <ChevronRight size={16} />
              ) : (
                <ChevronLeft size={16} />
              )}
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMobileNav(true)}
          >
            <Menu size={20} />
          </button>
          <div className="search-box">
            <Search size={18} />
            <input
              aria-label="Search articles"
              placeholder="Search all headlines, publishers…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSection("all");
              }}
            />
            {query ? (
              <button
                className="icon-button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X size={15} />
              </button>
            ) : (
              <kbd>⌕</kbd>
            )}
          </div>
          <div className="top-actions">
            <button
              className="icon-button theme-button"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="icon-button bell-button"
              aria-label={`Notifications, ${unread} unread`}
              onClick={() => go("notifications")}
            >
              <Bell size={19} />
              {unread > 0 && <i>{unread}</i>}
            </button>
            <span className="top-divider" />
            <button
              className="button refresh-button"
              disabled={busy || data?.status.state !== "ready"}
              onClick={async () => {
                const result = await action("/refresh");
                if (result) {
                  setMode("live");
                  setToast({
                    text:
                      result.data_state === "cached"
                        ? "Sources unavailable. Showing cached articles."
                        : `News refreshed · ${result.added} new articles`,
                  });
                }
              }}
            >
              <RefreshCw size={15} className={busy ? "spin" : ""} />
              <span>Refresh News</span>
            </button>
            <button
              className="button top-import"
              aria-label="Import Articles"
              onClick={() => setModal("import")}
            >
              <Upload size={15} />
              <span>Import Articles</span>
            </button>
            <button
              className="button primary"
              aria-label="Add Article"
              onClick={() => setModal("add")}
            >
              <Plus size={16} />
              <span>Add Article</span>
            </button>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="tiny-line" /> YOUR DAILY INTELLIGENCE BRIEF
              </div>
              <h1>{titles[section]}</h1>
              <p>
                Less noise. More perspective. Find the stories your audience
                will care about.
              </p>
            </div>
            <div className="heading-meta">
              <div className="mode-switch" aria-label="Data mode">
                <button
                  className={mode === "demo" ? "chosen" : ""}
                  onClick={() => setMode("demo")}
                >
                  <Sparkles size={13} /> Demo
                </button>
                <button
                  className={mode === "live" ? "chosen" : ""}
                  onClick={() => setMode("live")}
                >
                  <span className="status-dot" /> Live
                </button>
              </div>
              <small>
                <Clock size={12} />
                {data?.last_updated
                  ? "Updated " + ist(data.last_updated)
                  : "Waiting for first collection"}
              </small>
            </div>
          </div>
          {error && (
            <div className="error-banner" role="alert">
              <XCircle size={18} />
              <span>{error}</span>
              <button
                className="icon-button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {data?.status.state === "error" && (
            <div className="error-banner">
              Semantic AI unavailable: {data.status.error}. Run the model setup
              command in README and restart the backend.
            </div>
          )}
          {mode === "demo" && (
            <div className="demo-banner">
              <span className="demo-icon">
                <Sparkles size={16} />
              </span>
              <div>
                <strong>A real-news sandbox, ready to explore.</strong>
                <span>
                  {" "}
                  Verified saved articles · actual local AI · separate from your
                  live feed
                </span>
              </div>
              <button
                disabled={busy || data?.status.state !== "ready"}
                onClick={() =>
                  void action(
                    "/demo/new-story",
                    undefined,
                    "Demo story processed — check notification history",
                  )
                }
              >
                <Zap size={14} /> Simulate incoming story{" "}
                <ArrowRight size={14} />
              </button>
            </div>
          )}
          {(!data || data.status.state === "starting") && (
            <div className="loading-notice">
              <Loader2 className="spin" size={17} /> Loading the local semantic
              model and processing articles…
            </div>
          )}
          {isFeed && (
            <>
              <section className="stats-grid" aria-label="Article statistics">
                {[
                  {
                    key: "total",
                    label: "Articles collected",
                    icon: FileText,
                    target: "all",
                    note: "Across your trusted sources",
                  },
                  {
                    key: "relevant",
                    label: "Relevant articles",
                    icon: Sparkles,
                    target: "relevant",
                    note: "Aligned with your content brief",
                  },
                  {
                    key: "high",
                    label: "High-priority stories",
                    icon: Flame,
                    target: "high",
                    note: "Ready for a closer look",
                  },
                  {
                    key: "duplicates",
                    label: "Duplicates detected",
                    icon: Layers,
                    target: "duplicates",
                    note: "Grouped into one opportunity",
                  },
                  {
                    key: "rejected",
                    label: "Filtered out",
                    icon: Filter,
                    target: "rejected",
                    note: "Less noise in your feed",
                  },
                ].map((s, i) => (
                  <button
                    key={s.key}
                    className={
                      "stat-card stat-" +
                      i +
                      (section === s.target ? " selected-stat" : "")
                    }
                    onClick={() => go(s.target)}
                  >
                    <div className="stat-top">
                      <span>{s.label}</span>
                      <s.icon size={17} />
                    </div>
                    <strong>
                      {data ? (
                        stats[s.key]
                      ) : (
                        <span className="skeleton number-skeleton" />
                      )}
                    </strong>
                    <small>{s.note}</small>
                  </button>
                ))}
              </section>
              <div className="feed-layout">
                <section className="feed-main">
                  <div className="feed-heading">
                    <div>
                      <h2>
                        {query.trim()
                          ? "Search results"
                          : section === "dashboard"
                            ? "Your curated feed"
                            : nav.find((n) => n.key === section)?.label}
                        <span className="count-pill">{filtered.length}</span>
                      </h2>
                      <p>
                        {section === "duplicates"
                          ? "Related reports, with every original source preserved."
                          : section === "rejected"
                            ? "Every rejection comes with a reason."
                            : "The most useful stories, with the context to create."}
                      </p>
                    </div>
                    <div className="feed-tools">
                      <button
                        className="text-button"
                        onClick={() => setModal("import")}
                      >
                        <Upload size={15} />
                        Import
                      </button>
                      <a
                        className="text-button"
                        href={"/api/export?mode=" + mode}
                        download
                      >
                        <ArrowDownToLine size={15} />
                        Export
                      </a>
                    </div>
                  </div>
                  <div className="filter-bar">
                    <div className="category-tabs">
                      {[
                        "",
                        "Banking & Policy",
                        "Trade & Economy",
                        "Personal Finance",
                      ].map((c) => (
                        <button
                          key={c}
                          className={category === c ? "active" : ""}
                          onClick={() => updateFilter("category", c)}
                        >
                          {c || "All topics"}
                        </button>
                      ))}
                    </div>
                    <div className="view-controls">
                      <button
                        className={"icon-button " + (filters ? "active" : "")}
                        aria-label="Show filters"
                        aria-expanded={filters}
                        onClick={() => setFilters(!filters)}
                      >
                        <SlidersHorizontal size={16} />
                      </button>
                      <span />
                      <button
                        className={
                          "icon-button " + (view === "list" ? "active" : "")
                        }
                        aria-label="List view"
                        onClick={() => setView("list")}
                      >
                        <List size={17} />
                      </button>
                      <button
                        className={
                          "icon-button " + (view === "grid" ? "active" : "")
                        }
                        aria-label="Grid view"
                        onClick={() => setView("grid")}
                      >
                        <LayoutGrid size={16} />
                      </button>
                    </div>
                  </div>
                  {filters && (
                    <div className="advanced-filters">
                      <label>
                        Category
                        <select
                          aria-label="Category"
                          value={category}
                          onChange={(e) =>
                            updateFilter("category", e.target.value)
                          }
                        >
                          <option value="">All categories</option>
                          {[...new Set(articles.map((a) => a.category))].map(
                            (c) => (
                              <option key={c}>{c}</option>
                            ),
                          )}
                        </select>
                      </label>
                      <label>
                        Priority
                        <select
                          aria-label="Priority"
                          value={priority}
                          onChange={(e) =>
                            updateFilter("priority", e.target.value)
                          }
                        >
                          <option value="">All priorities</option>
                          {["High", "Medium", "Low", "Rejected"].map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Publisher
                        <select
                          aria-label="Publisher"
                          value={source}
                          onChange={(e) =>
                            updateFilter("source", e.target.value)
                          }
                        >
                          <option value="">All sources</option>
                          {[...new Set(articles.map((a) => a.publisher))].map(
                            (p) => (
                              <option key={p}>{p}</option>
                            ),
                          )}
                        </select>
                      </label>
                      <label>
                        From (IST)
                        <input
                          type="date"
                          value={start}
                          onChange={(e) =>
                            updateFilter("start", e.target.value)
                          }
                          max={end || undefined}
                        />
                      </label>
                      <label>
                        To (IST)
                        <input
                          type="date"
                          value={end}
                          onChange={(e) => updateFilter("end", e.target.value)}
                          min={start || undefined}
                        />
                      </label>
                      <button className="text-button" onClick={clearFilters}>
                        Clear filters
                      </button>
                    </div>
                  )}
                  {activeFilters.length > 0 && (
                    <div className="active-filters" aria-label="Active filters">
                      {activeFilters.map((filter) => (
                        <button
                          key={filter.key}
                          aria-label={`Remove ${filter.label} filter`}
                          onClick={() => updateFilter(filter.key, "")}
                        >
                          {filter.label}: {filter.value}
                          <X size={12} />
                        </button>
                      ))}
                      <button onClick={clearFilters}>Clear all filters</button>
                    </div>
                  )}
                  {start && end && start > end && (
                    <p className="filter-error" role="alert">
                      The start date must be on or before the end date.
                    </p>
                  )}
                  <div
                    className="results-line"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    <span>
                      {filtered.length}{" "}
                      {filtered.length === 1 ? "story" : "stories"}
                      <span className="muted">
                        {" "}
                        ·{" "}
                        {mode === "demo"
                          ? "Demonstration dataset"
                          : data?.status.data_state === "cached"
                            ? "Cached collection"
                            : "Live collection"}
                      </span>
                    </span>
                    <label>
                      Sort by{" "}
                      <select
                        aria-label="Sort articles"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                      >
                        <option value="score">Highest relevance</option>
                        <option value="newest">Newest first</option>
                      </select>
                    </label>
                  </div>
                  {section === "duplicates" && (
                    <div className="duplicate-groups">
                      {articles
                        .filter(
                          (a) =>
                            !a.duplicate_of &&
                            articles.some((b) => b.duplicate_of === a.id),
                        )
                        .filter((a) =>
                          filtered.some(
                            (b) => b.id === a.id || b.duplicate_of === a.id,
                          ),
                        )
                        .map((a) => (
                          <section
                            className="surface duplicate-group"
                            key={a.id}
                          >
                            <div>
                              <Layers size={17} />
                              <strong>
                                {1 +
                                  articles.filter(
                                    (b) => b.duplicate_of === a.id,
                                  ).length}{" "}
                                reports · one event
                              </strong>
                            </div>
                            <h3>{a.headline}</h3>
                            {[
                              a,
                              ...articles.filter(
                                (b) => b.duplicate_of === a.id,
                              ),
                            ].map((b, i) => (
                              <a
                                href={b.url}
                                key={b.id}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <span>
                                  {b.publisher} ·{" "}
                                  {i === 0
                                    ? "Representative"
                                    : "Duplicate report"}
                                </span>
                                <ExternalLink size={13} />
                              </a>
                            ))}
                            <button
                              className="text-button"
                              onClick={() => select(a.id)}
                            >
                              Inspect grouped sources <ArrowRight size={13} />
                            </button>
                          </section>
                        ))}
                    </div>
                  )}
                  <div className={"articles " + view}>
                    {!data
                      ? Array.from({ length: 4 }, (_, i) => (
                          <div key={i} className="article-skeleton skeleton" />
                        ))
                      : filtered.map((a, i) => (
                          <motion.article
                            initial={{ opacity: 1, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: Math.min(i * 0.025, 0.15) }}
                            key={a.id}
                            className={
                              "article-card " +
                              (a.duplicate_of ? "duplicate-card" : "")
                            }
                          >
                            <div className="article-content">
                              <div className="article-meta">
                                <span
                                  className={
                                    "publisher-mark " +
                                    (a.publisher.includes("Economic")
                                      ? "et"
                                      : a.publisher.includes("BBC")
                                        ? "bbc"
                                        : "ie")
                                  }
                                >
                                  {a.publisher.includes("Economic")
                                    ? "ET"
                                    : a.publisher.includes("BBC")
                                      ? "B"
                                      : "ie"}
                                </span>
                                <strong>{a.publisher}</strong>
                                <span>·</span>
                                <time dateTime={a.published_at}>
                                  {ist(a.published_at)}
                                </time>
                                <button
                                  className={
                                    "icon-button bookmark " +
                                    (a.saved ? "saved" : "")
                                  }
                                  aria-label={
                                    a.saved ? "Unsave article" : "Save article"
                                  }
                                  onClick={() => save(a)}
                                >
                                  <Bookmark
                                    size={17}
                                    fill={a.saved ? "currentColor" : "none"}
                                  />
                                </button>
                              </div>
                              <button
                                className="headline-button"
                                onClick={() => select(a.id)}
                              >
                                <h3>{a.headline}</h3>
                              </button>
                              <p className="article-summary">
                                {a.summary ||
                                  "No summary was supplied. Open the original article for the publisher’s report."}
                              </p>
                              <div className="article-tags">
                                <span
                                  className={
                                    "priority " + a.priority.toLowerCase()
                                  }
                                >
                                  {a.priority === "High" && <Flame size={11} />}{" "}
                                  {a.priority === "Rejected"
                                    ? "Filtered out"
                                    : a.priority + " priority"}
                                </span>
                                <span className="category-tag">
                                  {a.category}
                                </span>
                                <span className="format-tag">
                                  {a.format === "Reel" ? (
                                    <Activity size={12} />
                                  ) : (
                                    <Layers size={12} />
                                  )}{" "}
                                  {a.format}
                                </span>
                                {a.duplicate_of && (
                                  <span className="duplicate-tag">
                                    <Layers size={11} /> Duplicate
                                  </span>
                                )}
                              </div>
                              {section === "rejected" && (
                                <div className="rejection-reason">
                                  {a.rejection_reason}
                                </div>
                              )}
                              <div className="article-footer">
                                <span
                                  className={
                                    "score " +
                                    (a.score >= data!.settings.high
                                      ? "excellent"
                                      : "")
                                  }
                                >
                                  <Sparkles size={13} />
                                  <strong>{a.score}</strong>
                                  <span>/100 relevance</span>
                                </span>
                                <div>
                                  <a
                                    href={a.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={"Open original: " + a.headline}
                                  >
                                    <ExternalLink size={14} />
                                  </a>
                                  <button onClick={() => select(a.id)}>
                                    View analysis <ArrowUpRight size={14} />
                                  </button>
                                </div>
                              </div>
                            </div>
                            {a.image_url && (
                              <div className="article-image">
                                <img
                                  src={a.image_url}
                                  alt=""
                                  loading="lazy"
                                  onError={(e) => {
                                    e.currentTarget.parentElement!.style.display =
                                      "none";
                                  }}
                                />
                              </div>
                            )}
                          </motion.article>
                        ))}
                  </div>
                  {data && !filtered.length && (
                    <div className="empty-state">
                      <Search size={30} />
                      <h3>No stories in this view</h3>
                      <p>
                        Try another topic, clear your filters, or add an article
                        to start the analysis.
                      </p>
                      {(query || activeFilters.length > 0) && (
                        <button className="button" onClick={clearFilters}>
                          Clear search and filters
                        </button>
                      )}
                      <button className="button" onClick={() => go("all")}>
                        View all articles
                      </button>
                    </div>
                  )}
                </section>
                <aside className="insights-rail">
                  <div className="brief-card">
                    <div className="rail-label">
                      <Sparkles size={16} /> THE SIGNAL
                    </div>
                    <h3>
                      Good stories start
                      <br />
                      with better context.
                    </h3>
                    <p>
                      Your AI scans for the financial angle, so you can focus on
                      what to say.
                    </p>
                    <div className="brief-stat">
                      <strong>{stats.high || 0}</strong>
                      <span>
                        high-priority opportunities
                        <br />
                        in your collection
                      </span>
                    </div>
                    <button onClick={() => go("high")}>
                      Explore your top stories <ArrowRight size={15} />
                    </button>
                  </div>
                  <div className="rail-card">
                    <div className="rail-title">
                      <h3>Your content lens</h3>
                      <button
                        className="icon-button"
                        aria-label="View content preferences"
                        onClick={() => go("settings")}
                      >
                        <Settings2 size={15} />
                      </button>
                    </div>
                    <p>Built around your team's interests</p>
                    <div className="lens-tags">
                      <span>Banking & UPI</span>
                      <span>Trade & tariffs</span>
                      <span>Personal finance</span>
                      <span>Jobs & economy</span>
                      <span>The money behind culture</span>
                    </div>
                    <div className="rail-foot">
                      <ShieldCheck size={14} /> 8 reference topics · Semantic
                      matching
                    </div>
                  </div>
                  <div className="rail-card source-card">
                    <h3>Sources in your collection</h3>
                    {[...new Set(articles.map((a) => a.publisher))].map((p) => (
                      <button
                        key={p}
                        onClick={() => {
                          go("all");
                          setSource(p);
                          setFilters(true);
                        }}
                      >
                        <span className="source-dot" />
                        <span>{p}</span>
                        <b>
                          {articles.filter((a) => a.publisher === p).length}
                        </b>
                      </button>
                    ))}
                    <div className="rail-foot">
                      <Clock size={13} /> Live feeds refresh every 30 minutes
                    </div>
                  </div>
                  <div className="quiet-note">
                    <Activity size={19} />
                    <p>
                      Designed for thoughtful research.
                      <br />
                      Always verify the original source.
                    </p>
                  </div>
                </aside>
              </div>
            </>
          )}
          {section === "notifications" && (
            <section className="surface notification-panel">
              <div className="section-title">
                <div>
                  <h2>
                    Notification history{" "}
                    <span className="count-pill">{unread} unread</span>
                  </h2>
                  <p>One alert for each high-priority event.</p>
                </div>
                <button
                  className="button"
                  onClick={() =>
                    void action(
                      "/notifications/read?mode=" + mode,
                      undefined,
                      "All notifications marked as read",
                    )
                  }
                >
                  <CheckCheck size={15} />
                  Mark all as read
                </button>
              </div>
              {data?.notifications.map((n) => (
                <div
                  key={n.id}
                  className={"notification-row " + (!n.read ? "unread" : "")}
                >
                  <span className="notification-icon">
                    <Flame size={19} />
                  </span>
                  <button
                    className="notification-story"
                    onClick={() => {
                      select(n.article_id);
                      void action(
                        "/notifications/read?mode=" +
                          mode +
                          "&notification_id=" +
                          n.id,
                      );
                    }}
                  >
                    <strong>{n.headline}</strong>
                    <small>
                      {ist(n.created_at, true)} · High-priority event
                    </small>
                  </button>
                  {!n.read && (
                    <button
                      className="icon-button"
                      aria-label="Mark as read"
                      onClick={() =>
                        void action(
                          "/notifications/read?mode=" +
                            mode +
                            "&notification_id=" +
                            n.id,
                        )
                      }
                    >
                      <Check size={18} />
                    </button>
                  )}
                </div>
              ))}
              {!data?.notifications.length && (
                <div className="empty-state">
                  <Bell size={30} />
                  <h3>You're all caught up</h3>
                  <p>New qualifying stories will appear here automatically.</p>
                </div>
              )}
            </section>
          )}
          {section === "analytics" && (
            <Analytics
              articles={articles}
              onFilter={(key, value) => {
                go(
                  key === "priority"
                    ? "all"
                    : key === "category" || key === "source"
                      ? "all"
                      : value,
                );
                if (key === "priority") setPriority(value);
                if (key === "category") setCategory(value);
                if (key === "source") setSource(value);
                setFilters(true);
              }}
            />
          )}
          {section === "settings" && data && (
            <SettingsPanel
              data={data}
              mode={mode}
              busy={busy}
              onSave={async (values) => {
                await action(
                  "/settings?mode=" + mode,
                  {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(values),
                  },
                  "Thresholds saved; all articles reanalyzed",
                );
              }}
              onReset={() => setModal("reset")}
            />
          )}
          <footer className="page-footer">
            <span>
              NewsPulse AI <span> / </span> News intelligence, with intent.
            </span>
            <span>Task 2 · Team Diya Bafna · Built by Anish Kumar Sah</span>
          </footer>
        </main>
      </div>
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            className="toast"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <span className="toast-check">
              <Check size={17} />
            </span>
            <button
              onClick={() => {
                if (toast.article) select(toast.article);
                setToast(null);
              }}
            >
              {toast.text}
            </button>
            <button
              className="icon-button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {article && (
        <Modal title="STORY INTELLIGENCE" close={() => setSelected(null)} wide>
          <div className="analysis-body">
            <div className="analysis-meta">
              <span className={"priority " + article.priority.toLowerCase()}>
                {article.priority} priority
              </span>
              <span>{article.category}</span>
            </div>
            <h2>{article.headline}</h2>
            <p className="analysis-byline">
              {article.publisher} · {ist(article.published_at, true)}
            </p>
            <div className="analysis-actions">
              <button
                className={"button " + (article.saved ? "saved" : "")}
                onClick={() => save(article)}
              >
                <Bookmark
                  size={15}
                  fill={article.saved ? "currentColor" : "none"}
                />
                {article.saved ? "Saved" : "Save article"}
              </button>
              <a
                className="button"
                href={article.url}
                target="_blank"
                rel="noreferrer"
              >
                Original source <ExternalLink size={14} />
              </a>
            </div>
            <section className="analysis-section">
              <h3>In a nutshell</h3>
              <p>
                {generated?.generated.summary ||
                  article.summary ||
                  "No publisher summary available. Read the original source."}
              </p>
              <small>
                {generated
                  ? generated.method
                  : "Publisher-provided excerpt · not a generated factual summary"}
              </small>
            </section>
            <div className="score-panel">
              <div>
                <div>
                  <Sparkles size={16} />
                  <strong>Relevance score</strong>
                </div>
                <span>
                  <b>{article.score}</b> /100
                </span>
              </div>
              <p>Closest preference: {article.reference_topic}</p>
              {Object.entries(article.breakdown).map(([name, value], i) => (
                <details className="breakdown" key={name}>
                  <summary>
                    {name}
                    <span>
                      {value} / {[40, 25, 15, 15, 5][i]}
                    </span>
                  </summary>
                  <progress
                    value={value}
                    max={[40, 25, 15, 15, 5][i]}
                    aria-label={name}
                  />
                  <p>
                    {
                      [
                        `The strongest of eight reference-topic cosine similarities is ${article.similarity.toFixed(3)}. It is scaled from 0.12–0.55 into 0–40 points.`,
                        "Financial evidence earns 10 points. Indian context, policy relevance and practical audience signals each add 5.",
                        "Starts at 15 points and falls linearly to zero after seven days. Demo mode uses its saved capture clock.",
                        "Financial content earns 5 points; an explanatory policy angle and audience implications each add 5.",
                        "A recognized publisher hostname earns 5 points; other sources earn 2. This is a source heuristic, not a factuality guarantee.",
                      ][i]
                    }
                  </p>
                </details>
              ))}
              <small>
                Cosine similarity: {article.similarity.toFixed(3)}
                {!article.financial_evidence
                  ? " · Financial-evidence gate caps score at 49."
                  : ""}
                {mode === "demo"
                  ? " · Freshness uses the frozen demo clock."
                  : ""}
              </small>
            </div>
            {article.rejection_reason && (
              <div className="rejection-reason">
                <strong>Why it was filtered out</strong>
                <p>{article.rejection_reason}</p>
              </div>
            )}
            <section className="analysis-section">
              <h3>Why this story matters</h3>
              <p>{article.why}</p>
              <h3>Who could be affected</h3>
              <p>{article.audience}</p>
            </section>
            {article.priority !== "Rejected" && (
              <>
                <div className="hook-panel">
                  <div>
                    <span>
                      <Sparkles size={15} /> YOUR INSTAGRAM HOOK
                    </span>
                    <button
                      aria-label="Copy Instagram hook"
                      onClick={() =>
                        void copy(generated?.generated.hook || article.hook)
                      }
                    >
                      <Copy size={15} /> Copy
                    </button>
                  </div>
                  <blockquote>
                    {generated?.generated.hook || article.hook}
                  </blockquote>
                  <span className="format-tag">
                    Suggested format · {article.format}
                  </span>
                </div>
                <section className="analysis-section">
                  <h3>A content angle to explore</h3>
                  <p>{generated?.generated.angle || article.angle}</p>
                  <small>
                    {generated?.method || article.recommendation_method}
                  </small>
                  <button
                    className="text-button generate-button"
                    disabled={busy}
                    onClick={async () => {
                      const result = await action(
                        "/articles/" + article.id + "/generate?mode=" + mode,
                      );
                      if (result) setGenerated(result);
                    }}
                  >
                    <Sparkles size={14} /> Generate with optional local model
                  </button>
                </section>
              </>
            )}
            <section className="analysis-section">
              <h3>Related & duplicate sources</h3>
              {articles
                .filter(
                  (b) =>
                    b.id !== article.id &&
                    (b.id === article.duplicate_of ||
                      b.duplicate_of === (article.duplicate_of || article.id) ||
                      b.reference_topic === article.reference_topic),
                )
                .slice(0, 8)
                .map((b) => (
                  <a
                    key={b.id}
                    className="related-link"
                    href={b.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <div>
                      <strong>{b.headline}</strong>
                      <small>
                        {b.publisher} ·{" "}
                        {b.id === article.duplicate_of ||
                        b.duplicate_of === (article.duplicate_of || article.id)
                          ? "Same event"
                          : "Related topic, separate event"}
                      </small>
                    </div>
                    <ExternalLink size={14} />
                  </a>
                ))}
              {!articles.some(
                (b) =>
                  b.id !== article.id &&
                  b.reference_topic === article.reference_topic,
              ) && <p>No related reports in this collection yet.</p>}
            </section>
            <div className="analysis-disclaimer">
              <ShieldCheck size={16} />
              <span>
                Suggestions are an editorial starting point. Verify the source
                before publishing.{" "}
                {article.data_origin === "demonstration"
                  ? "This is a saved demonstration article."
                  : ""}
              </span>
            </div>
          </div>
        </Modal>
      )}
      {modal === "add" && (
        <Modal title="Add an article" close={() => setModal(null)}>
          <form className="article-form" onSubmit={submitArticle}>
            <p>
              Add a genuine article. The full semantic, scoring and duplicate
              workflow runs automatically.
            </p>
            <label>
              Headline
              <input
                name="headline"
                required
                minLength={5}
                maxLength={500}
                placeholder="The story's original headline"
              />
            </label>
            <div className="form-row">
              <label>
                Publisher
                <input
                  name="publisher"
                  required
                  minLength={2}
                  placeholder="Original publisher"
                />
              </label>
              <label>
                Publication time (your local time)
                <input type="datetime-local" name="published_at" required />
              </label>
            </div>
            <label>
              Original article URL
              <input type="url" name="url" required placeholder="https://…" />
            </label>
            <label>
              Factual summary
              <textarea
                name="summary"
                maxLength={5000}
                rows={4}
                placeholder="Paste the publisher's short summary or your factual notes"
              />
            </label>
            <label>
              Image URL (optional)
              <input type="url" name="image_url" placeholder="https://…" />
            </label>
            <p className="form-note">
              Adding to your{" "}
              {mode === "demo" ? "separate demonstration" : "live"} collection.
            </p>
            <button
              disabled={busy || data?.status.state !== "ready"}
              className="button primary"
            >
              {busy ? (
                <Loader2 size={16} className="spin" />
              ) : (
                <Sparkles size={16} />
              )}
              Add & analyze article
            </button>
          </form>
        </Modal>
      )}
      {modal === "import" && (
        <Modal title="Import your research" close={() => setModal(null)}>
          <div className="article-form">
            <p>
              Import a CSV or JSON array with up to 200 articles (2 MB maximum).
              All rows are validated before anything is saved.
            </p>
            <div className="import-drop">
              <Upload size={30} />
              <h3>Bring your articles into focus</h3>
              <p>
                Required: headline, publisher, url, published_at
                <br />
                Optional: summary, image_url
              </p>
              <button
                className="button primary"
                onClick={() => {
                  setModal(null);
                  fileRef.current?.click();
                }}
              >
                Choose CSV or JSON file
              </button>
            </div>
            <small>
              Use an ISO publication timestamp with timezone, such as
              2026-01-15T10:00:00+05:30. Original dates are preserved.
            </small>
          </div>
        </Modal>
      )}
      {modal === "reset" && (
        <Modal title="Reset demonstration data?" close={() => setModal(null)}>
          <div className="article-form">
            <p>
              This reloads the 20 verified saved articles and reruns real AI
              analysis. Demo bookmarks, added articles and notification history
              will be replaced. Your live collection stays intact.
            </p>
            <button
              disabled={busy}
              className="button primary"
              onClick={async () => {
                await action(
                  "/demo/reset",
                  undefined,
                  "Demo reset with 20 genuine articles",
                );
                setModal(null);
              }}
            >
              Reset demonstration
            </button>
            <button className="button" onClick={() => setModal(null)}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Analytics({
  articles,
  onFilter,
}: {
  articles: Article[];
  onFilter: (key: string, value: string) => void;
}) {
  const count = (key: keyof Article) =>
    Object.entries(
      articles.reduce<Record<string, number>>((acc, a) => {
        const val = String(a[key]);
        acc[val] = (acc[val] || 0) + 1;
        return acc;
      }, {}),
    ).map(([name, value]) => ({ name, value }));
  const relevant = [
    {
      name: "Relevant",
      value: articles.filter((a) => a.priority !== "Rejected").length,
      filter: "relevant",
    },
    {
      name: "Rejected",
      value: articles.filter((a) => a.priority === "Rejected").length,
      filter: "rejected",
    },
  ];
  const duplicates = [
    {
      name: "Unique events",
      value: articles.filter((a) => !a.duplicate_of).length,
      filter: "all",
    },
    {
      name: "Duplicates",
      value: articles.filter((a) => a.duplicate_of).length,
      filter: "duplicates",
    },
  ];
  return (
    <div className="analytics-grid">
      {[
        {
          title: "Signal vs. noise",
          sub: "Relevant and rejected articles",
          key: "relevance",
          rows: relevant,
        },
        {
          title: "Your coverage mix",
          sub: "Articles by content category",
          key: "category",
          rows: count("category"),
        },
        {
          title: "Priority distribution",
          sub: "Where your attention should go",
          key: "priority",
          rows: count("priority"),
        },
        {
          title: "A balanced source diet",
          sub: "Articles collected by publisher",
          key: "source",
          rows: count("publisher"),
        },
        {
          title: "Duplicate detection",
          sub: "One event, fewer repeated stories",
          key: "duplicates",
          rows: duplicates,
        },
      ].map((chart) => (
        <section className="surface chart-card" key={chart.key}>
          <h2>{chart.title}</h2>
          <p>{chart.sub}</p>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              {chart.key === "source" ? (
                <BarChart
                  data={chart.rows}
                  margin={{ top: 15, right: 20, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="value"
                    fill="#088366"
                    radius={[5, 5, 0, 0]}
                    onClick={(d) => onFilter(chart.key, d.name)}
                    cursor="pointer"
                  />
                </BarChart>
              ) : (
                <PieChart>
                  <Pie
                    data={chart.rows}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={4}
                    onClick={(d) => onFilter(chart.key, d.filter || d.name)}
                    cursor="pointer"
                  >
                    {chart.rows.map((_, i) => (
                      <Cell key={i} fill={palette[i % palette.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>
          <div className="chart-legend">
            {chart.rows.map((r, i) => (
              <button
                key={r.name}
                onClick={() =>
                  onFilter(chart.key, "filter" in r ? String(r.filter) : r.name)
                }
              >
                <i style={{ background: palette[i % palette.length] }} />
                {r.name}
                <b>{r.value}</b>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function SettingsPanel({
  data,
  mode,
  busy,
  onSave,
  onReset,
}: {
  data: Dashboard;
  mode: Mode;
  busy: boolean;
  onSave: (s: Settings) => void;
  onReset: () => void;
}) {
  const [values, setValues] = useState(data.settings);
  useEffect(
    () => setValues(data.settings),
    [data.settings.high, data.settings.medium, data.settings.low],
  );
  return (
    <div className="settings-grid">
      <section className="surface settings-card">
        <div className="section-icon">
          <SlidersHorizontal size={21} />
        </div>
        <h2>Relevance, on your terms</h2>
        <p>
          Adjust the priority cutoffs. Existing articles are reanalyzed when you
          save. Settings apply to the {mode} collection.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(values);
          }}
        >
          {(["high", "medium", "low"] as const).map((key) => (
            <label className="threshold-row" key={key}>
              <span>
                <strong>{key[0].toUpperCase() + key.slice(1)} priority</strong>
                <small>Minimum score out of 100</small>
              </span>
              <input
                aria-label={key + " threshold"}
                type="number"
                min={1}
                max={100}
                value={values[key]}
                onChange={(e) =>
                  setValues({ ...values, [key]: Number(e.target.value) })
                }
                required
              />
            </label>
          ))}
          <button
            disabled={
              busy ||
              !(values.low < values.medium && values.medium < values.high)
            }
            className="button primary"
          >
            Save & reanalyze
          </button>
        </form>
        <p className="form-note">
          Below the low threshold: rejected. Thresholds must increase from low
          to high.
        </p>
      </section>
      <section className="surface settings-card">
        <div className="section-icon">
          <Sparkles size={21} />
        </div>
        <h2>Your team's content preferences</h2>
        <p>
          Eight reference topics are encoded with all-MiniLM-L6-v2. Incoming
          headlines and summaries are compared using cosine similarity.
        </p>
        <ol className="topic-list">
          {data.topics.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>
      <section className="surface settings-card">
        <h2>Model & collection health</h2>
        <div className="health-line">
          <span>Local semantic AI</span>
          <b className={data.status.state === "ready" ? "green-text" : ""}>
            {data.status.state}
          </b>
        </div>
        <div className="health-line">
          <span>Model</span>
          <b>{data.status.model}</b>
        </div>
        <div className="health-line">
          <span>Automatic live refresh</span>
          <b>
            {data.status.offline
              ? "Disabled in offline mode"
              : "Every 30 minutes"}
          </b>
        </div>
        {data.status.feeds.map((feed) => (
          <div className="health-line" key={feed.url}>
            <a href={feed.url} target="_blank" rel="noreferrer">
              {feed.publisher} <ExternalLink size={10} />
            </a>
            <b
              title={feed.error}
              className={feed.ok ? "green-text" : "red-text"}
            >
              {feed.ok ? `${feed.count} records` : "Unavailable"}
            </b>
          </div>
        ))}
        <p>
          Recommendations use article-specific templates. Optional richer
          generation works with an installed local Ollama model configured
          through OLLAMA_MODEL.
        </p>
      </section>
      <section className="surface settings-card">
        <h2>Offline demonstration</h2>
        <p>
          20 genuine saved articles are processed by the same AI pipeline.
          Scores use a frozen capture clock so the recording stays repeatable
          without changing publication dates.
        </p>
        {data.demo_manifest && (
          <div className="demo-date">
            Reference clock: {ist(data.demo_manifest.reference_time, true)}
          </div>
        )}
        <button className="button" disabled={busy} onClick={onReset}>
          <RefreshCw size={15} />
          Reset demo data
        </button>
        <p className="form-note">
          The demo reset affects only the demonstration collection.
        </p>
      </section>
    </div>
  );
}
