"""Publisher-advertised RSS endpoints; only successful feeds are used."""
import concurrent.futures
import html
import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime

import feedparser
import httpx

FEEDS = [
    ("Economic Times", "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms"),
    ("BBC Business", "https://feeds.bbci.co.uk/news/business/rss.xml"),
    ("Indian Express", "https://indianexpress.com/section/business/feed/"),
    ("Indian Express", "https://indianexpress.com/section/sports/feed/"),
    ("Indian Express", "https://indianexpress.com/section/entertainment/bollywood/feed/"),
]

def clean(value):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", value or ""))).strip()

def fetch_one(source):
    publisher, url = source
    status = {"publisher": publisher, "url": url, "checked_at": datetime.now(timezone.utc).isoformat()}
    try:
        response = httpx.get(url, timeout=18, follow_redirects=True, headers={"User-Agent": "NewsPulse-AI/1.0 personal internship research"})
        response.raise_for_status()
        parsed = feedparser.parse(response.content)
        if not parsed.entries:
            raise ValueError("No RSS articles returned")
        articles = []
        for item in parsed.entries[:35]:
            date = item.get("published", item.get("updated", ""))
            try:
                published = parsedate_to_datetime(date)
            except (ValueError, TypeError):
                try:
                    published = datetime.fromisoformat(date.replace("Z", "+00:00"))
                except ValueError:
                    continue  # Never invent a publication date.
            if not published.tzinfo:
                published = published.replace(tzinfo=timezone.utc)
            images = item.get("media_thumbnail", []) or item.get("media_content", [])
            image = images[0].get("url", "") if images else ""
            if not image:
                match = re.search(r'<img[^>]+src=[\"\']([^\"\']+)', item.get("summary", ""))
                image = match.group(1) if match else ""
            if item.get("title") and item.get("link", "").startswith("http"):
                articles.append({"headline": clean(item.title), "publisher": publisher,
                    "url": item.link, "published_at": published.isoformat(),
                    "summary": clean(item.get("summary", ""))[:700], "image_url": image,
                    "feed_url": url, "verified_at": status["checked_at"]})
        status.update(ok=True, count=len(articles))
        return articles, status
    except Exception as exc:
        status.update(ok=False, count=0, error=str(exc)[:200])
        return [], status

def collect():
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(fetch_one, FEEDS))
    return [a for articles, _ in results for a in articles], [s for _, s in results]
