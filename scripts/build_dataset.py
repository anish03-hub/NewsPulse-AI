import json
from pathlib import Path

root = Path('data')
pool = json.loads((root / 'candidate-articles.json').read_text())
# Curated coverage mix, not classifications. Every score is computed at runtime.
indices = [0,1,5,6,9,10,13,15,20,21,37,46,71,88,89,98,105,134,140,142]
records = [pool[i] for i in indices]
(root / 'demo-articles.json').write_text(json.dumps(records, indent=2, ensure_ascii=False))
(root / 'demo-new-story.json').write_text(json.dumps(pool[2], indent=2, ensure_ascii=False))
capture = max(a['verified_at'] for a in records)
(root / 'demo-manifest.json').write_text(json.dumps({
    'captured_at':capture, 'reference_time':capture, 'count':len(records),
    'provenance':'Publisher RSS metadata retrieved directly; titles, URLs and publication timestamps are unmodified.',
    'purpose':'Personal non-commercial internship demonstration; follow original links for full reporting.',
    'freshness':'Frozen capture clock used only for demo scoring; live mode uses current UTC.',
    'incoming_story':'Separate genuine ICRA export-projection article. Simulates new arrival, not a new publication.'
},indent=2))
print('Saved 20 genuine articles and one separate incoming-story record.')
