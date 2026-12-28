import os
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

os.environ.setdefault("HF_HOME", str(Path(__file__).resolve().parents[1] / ".cache/huggingface"))
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
if os.environ.get("NEWSPULSE_OFFLINE") == "1":
    os.environ["HF_HUB_OFFLINE"] = "1"
import numpy as np
from sentence_transformers import SentenceTransformer

TOPICS = [
    "New UPI rules and their impact on everyday transactions.",
    "RBI repo rate changes and their impact on borrowers.",
    "India-US trade deal and its impact on Indian consumers and businesses.",
    "India-EU trade deal and changes in import duties.",
    "IPL auction rules and how much overseas players earn.",
    "Tax deductions on Bigg Boss prize money.",
    "World Economic Forum's report on future jobs.",
    "Saudi Arabia's purple gold coin and its economics.",
]

def norm_url(url):
    parts = urlsplit(url)
    query = [(k, v) for k, v in parse_qsl(parts.query) if not k.lower().startswith("utm_") and k not in {"fbclid", "gclid", "at_medium", "at_campaign"}]
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower().removeprefix("www."), parts.path.rstrip("/"), urlencode(sorted(query)), ""))

def norm_headline(title):
    return re.sub(r"[^a-z0-9 ]", "", title.lower()).strip()

def date(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)

def matches(pattern, text):
    return bool(re.search(pattern, text, re.I))

class Intelligence:
    def __init__(self):
        import torch
        torch.set_num_threads(2)
        snapshots = Path(os.environ["HF_HOME"]) / "hub/models--sentence-transformers--all-MiniLM-L6-v2/snapshots"
        cached = next((p for p in snapshots.glob("*") if (p / "modules.json").exists()), None)
        self.model = SentenceTransformer(str(cached) if cached else "sentence-transformers/all-MiniLM-L6-v2", device="cpu", local_files_only=bool(cached))
        self.references = self.encode(TOPICS)
        self.cache = {}

    def encode(self, texts):
        return self.model.encode(texts, normalize_embeddings=True, show_progress_bar=False, batch_size=16)

    def vectors(self, articles):
        texts = [a["headline"] + ". " + a.get("summary", "") for a in articles]
        missing = list(dict.fromkeys(t for t in texts if t not in self.cache))
        if missing:
            self.cache.update(zip(missing, self.encode(missing)))
        return np.asarray([self.cache[t] for t in texts])

    def analyze(self, articles, settings, now):
        if not articles:
            return []
        embeddings = self.vectors(articles)
        similarities = embeddings @ self.references.T
        for i, a in enumerate(articles):
            t = (a["headline"] + " " + a.get("summary", "")).lower()
            best = int(np.argmax(similarities[i]))
            similarity = float(similarities[i, best])
            # Financial evidence is required to prevent sport/gossip topic leakage.
            finance = matches(r"\b(tax|taxes|taxation|tariff\w*|trade|econom\w*|inflation|repo|interest rate|rbi|reserve bank|upi|payment\w*|loan\w*|borrow\w*|bank\w*|auction\w*|salary|salaries|earning\w*|prize money|job\w*|employment|gold|invest\w*|market\w*|rupee|gdp|cost\w*|price\w*|budget|fund\w*|profit\w*|revenue|import\w*|export\w*)\b", t)
            finance = finance or matches(r"\b(fta|gst|dividend\w*|divestment|disinvestment|bond\w*|pay|money|wage\w*|fee\w*)\b", t)
            if matches(r"olympic gold|gold medal", t) and not matches(r"money|pay|tax|auction|prize|salary|earning", t):
                finance = False
            india = matches(r"\b(india\w*|rbi|upi|rupee|ipl|bigg boss|reserve bank)\b", t)
            policy = matches(r"\b(rule\w*|polic\w*|rate\w*|tax\w*|tariff\w*|trade|report|reform\w*|auction|job\w*)\b", t)
            personal = matches(r"\b(consumer\w*|borrow\w*|loan\w*|emi|household\w*|salary|salaries|worker\w*|payment\w*|taxpayer\w*|job\w*|cost\w*|price\w*)\b", t)
            personal = personal or matches(r"\b(export\w*|import\w*|farmer\w*|pay|money|wage\w*)\b", t)
            semantic = 40 * float(np.clip((similarity - .12) / .43, 0, 1))
            impact = (10 + 5 * india + 5 * policy + 5 * personal) if finance else 0
            age = max(0, (now - date(a["published_at"])).total_seconds() / 3600)
            freshness = 15 * max(0, 1 - age / 168)
            potential = (5 + 5 * policy + 5 * personal) if finance else 0
            host = urlsplit(a["url"]).hostname or ""
            known = any(host == d or host.endswith("." + d) for d in ["bbc.com", "bbc.co.uk", "indiatimes.com", "indianexpress.com", "livemint.com", "business-standard.com", "rbi.org.in", "weforum.org", "moneycontrol.com"])
            credibility = 5 if known else 2
            breakdown = {"Semantic relevance": round(semantic, 1), "Audience impact": impact, "Freshness": round(freshness, 1), "Content potential": potential, "Source credibility": credibility}
            raw = round(sum(breakdown.values()))
            score = min(raw, 49) if not finance else raw
            priority = "High" if score >= settings["high"] else "Medium" if score >= settings["medium"] else "Low" if score >= settings["low"] else "Rejected"
            if not finance:
                category = "Sports" if matches(r"cricket|ipl|match|football|player|tournament", t) else "Entertainment" if matches(r"actor|film|celebrity|movie|bollywood", t) else "World"
            else:
                category = "Banking & Policy" if matches(r"rbi|repo|bank|interest rate|loan", t) else "Trade & Economy" if matches(r"trade|tariff|gdp|econom|import|export", t) else "Personal Finance" if matches(r"tax|upi|payment|salary|prize money", t) else "Business & Jobs" if matches(r"jobs|employment|worker|company|business", t) else "Markets"
            audiences = ["Indian consumers and businesses", "Borrowers and savers", "Indian consumers and exporters", "Importers and Indian consumers", "Cricket fans interested in player economics", "Viewers interested in prize-money taxation", "Workers, students and employers", "People following precious metals and collectibles"]
            themes = ["everyday payments", "borrowing costs", "India–US trade", "import duties", "player earnings", "prize-money taxation", "the future of work", "the economics of gold"]
            theme = themes[best]
            # A nearest reference is not proof of the same facts. Ground editorial
            # language in the actual article, especially with weak topic matches.
            if category == "Trade & Economy":
                theme = "trade and the economy"
            elif category == "Banking & Policy":
                theme = "banking and borrowing"
            elif category == "Markets":
                theme = "markets and public finances"
            elif category == "Personal Finance":
                theme = "everyday money"
            elif category == "Business & Jobs":
                theme = "businesses and workers"
            if best == 4 and finance:
                theme = "the money behind sport"
            fmt = "Carousel" if matches(r"report|rules|tax|tariff|jobs", t) else "Reel" if personal or policy else "Story"
            a.update(score=score, priority=priority, category=category, breakdown=breakdown,
                raw_score=raw, financial_evidence=finance, similarity=round(similarity, 4), reference_topic=TOPICS[best],
                rejection_reason=("No clear financial or economic angle; sports results and celebrity coverage are outside the brief." if not finance else f"Score {score} is below the shortlist threshold of {settings['low']}.") if priority == "Rejected" else None,
                why=f"This report connects to {theme}. It is worth checking for practical implications for {audiences[best].lower()}." if finance else "The article does not establish a financial angle for this team's audience.",
                audience=audiences[best] if finance else "Outside the team's current content preferences",
                hook=f"What could this mean for {theme}? {a['headline'].rstrip('.')}" if finance else "No content recommendation: outside the current brief.",
                angle=f"Use ‘{a['headline']}’ as the starting point: explain what the source confirms, who may be affected, and what remains uncertain. Connect to {theme} only where supported.",
                format=fmt, recommendation_method="Article-specific template + semantic topic matching", duplicate_of=None)
        # Stable representative chosen by publication time, then ID. Compare only to representatives.
        order = sorted(range(len(articles)), key=lambda i: (articles[i]["published_at"], articles[i]["id"]))
        representatives = []
        for i in order:
            a = articles[i]
            for j in representatives:
                b = articles[j]
                same_identity = norm_url(a["url"]) == norm_url(b["url"]) or norm_headline(a["headline"]) == norm_headline(b["headline"])
                hours = abs((date(a["published_at"]) - date(b["published_at"])).total_seconds()) / 3600
                nums_a = set(re.findall(r"\b\d+(?:\.\d+)?%?", a["headline"]))
                nums_b = set(re.findall(r"\b\d+(?:\.\d+)?%?", b["headline"]))
                words_a = set(re.findall(r"\b[a-z]{4,}\b", a["headline"].lower())) - {"with", "from", "that", "this", "says", "after", "amid"}
                words_b = set(re.findall(r"\b[a-z]{4,}\b", b["headline"].lower()))
                overlap = len(words_a & words_b)
                direction_a = set(re.findall(r"\b(cut|cuts|raise|raises|hike|hikes|hold|holds)\b", a["headline"].lower()))
                direction_b = set(re.findall(r"\b(cut|cuts|raise|raises|hike|hikes|hold|holds)\b", b["headline"].lower()))
                polarity = lambda terms: "down" if terms & {"cut", "cuts"} else "up" if terms & {"raise", "raises", "hike", "hikes"} else "hold" if terms else ""
                conflict = bool(polarity(direction_a) and polarity(direction_b) and polarity(direction_a) != polarity(direction_b))
                cosine = float(embeddings[i] @ embeddings[j])
                semantic_duplicate = hours <= 48 and cosine >= .78 and overlap >= 2 and (not nums_a or not nums_b or nums_a == nums_b) and not conflict
                def policy_signature(headline):
                    text = headline.lower()
                    text = re.sub(r"reserve bank(?: of india)?", "rbi", text)
                    text = re.sub(r"policy (?:interest )?rate|repo rate", "policy_rate", text)
                    text = re.sub(r"\b(increases?|raises?|hikes?)\b", "raise", text)
                    text = re.sub(r"\b(cuts?|reduces?|lowers?)\b", "cut", text)
                    return {w for w in text.split() if w in {"rbi", "policy_rate", "raise", "cut", "holds"}}
                signature_a, signature_b = policy_signature(a["headline"]), policy_signature(b["headline"])
                forecast = r"\b(may|might|could|likely|expected|forecast|predict\w*)\b"
                same_modality = matches(forecast, a["headline"]) == matches(forecast, b["headline"])
                policy_duplicate = hours <= 24 and len(signature_a) >= 3 and signature_a == signature_b and same_modality and (not nums_a or not nums_b or nums_a == nums_b) and (cosine >= .55 or bool(nums_a and nums_a == nums_b))
                if (same_identity and hours <= 72) or semantic_duplicate or policy_duplicate:
                    a["duplicate_of"] = b["id"]
                    break
            if not a["duplicate_of"]:
                representatives.append(i)
        return articles
