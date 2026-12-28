import concurrent.futures
import json
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
import httpx

class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = {}
    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'meta':
            self.values[values.get('property', values.get('name', ''))] = values.get('content', '')

def verify(a):
    result = {'url':a['url'], 'checked_at':datetime.now(timezone.utc).isoformat()}
    try:
        response = httpx.get(a['url'], timeout=20, follow_redirects=True)
        result['status'] = response.status_code
        if response.status_code == 200:
            parser = Metadata()
            parser.feed(response.text)
            if not a.get('summary'):
                a['summary'] = (parser.values.get('og:description') or parser.values.get('description') or '')[:700]
                a['summary_provenance'] = 'Original article metadata description'
            if not a.get('image_url'):
                a['image_url'] = parser.values.get('og:image', '')
            result['page_title'] = parser.values.get('og:title')
            result['page_publication_metadata'] = parser.values.get('article:published_time')
    except Exception as exc:
        result['error'] = str(exc)
    return a, result

if __name__ == '__main__':
    root = Path('data')
    records = json.loads((root/'demo-articles.json').read_text()) + [json.loads((root/'demo-new-story.json').read_text())]
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        checked = list(pool.map(verify, records))
    (root/'demo-articles.json').write_text(json.dumps([a for a,_ in checked[:-1]],indent=2,ensure_ascii=False))
    (root/'demo-new-story.json').write_text(json.dumps(checked[-1][0],indent=2,ensure_ascii=False))
    (root/'article-verification.json').write_text(json.dumps([r for _,r in checked],indent=2))
    for _, status in checked:
        print(status.get('status',status.get('error')),status['url'])
