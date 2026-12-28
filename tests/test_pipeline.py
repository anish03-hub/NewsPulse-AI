"""Functional tests use the real cached MiniLM model, never random or mocked scores."""
import json
import os
import asyncio
from datetime import datetime, timedelta, timezone
from pathlib import Path

os.environ['NEWSPULSE_OFFLINE'] = '1'
os.environ['HF_HUB_OFFLINE'] = '1'
import pytest
from fastapi.testclient import TestClient
from backend import main
from backend.ai import Intelligence, norm_url

@pytest.fixture(scope='module')
def ai():
    return Intelligence()

@pytest.fixture
def client(tmp_path, ai, monkeypatch):
    monkeypatch.setattr(main, 'DB', str(tmp_path/'test.sqlite3'))
    monkeypatch.setattr(main, 'AI', ai)
    main.initialize()
    return TestClient(main.app)

def sample(headline, days=0, summary=''):
    """Synthetic text used only in tests; never displayed as real news."""
    return {'id':headline, 'headline':headline, 'publisher':'Test fixture',
        'url':'https://example.org/'+str(abs(hash(headline))), 'summary':summary,
        'published_at':(datetime.now(timezone.utc)-timedelta(days=days)).isoformat()}

def test_actual_semantics_distinguishes_financial_angle(ai):
    rows=[sample('IPL auction earnings and overseas player salaries: how the new rules affect player pay'),
          sample('IPL match results: Chennai beat Mumbai by six wickets'),
          sample('Tax deductions on Bigg Boss prize money: what the winner takes home'),
          sample('Bigg Boss celebrity gossip: contestants argue over dinner')]
    ai.analyze(rows,main.DEFAULTS,datetime.now(timezone.utc))
    assert rows[0]['score']>rows[1]['score'] and rows[0]['priority']!='Rejected'
    assert rows[2]['score']>rows[3]['score'] and rows[2]['priority']!='Rejected'
    assert rows[1]['priority']==rows[3]['priority']=='Rejected'

def test_duplicate_identity_and_event_safety(ai):
    rows=[sample('RBI raises repo rate to 6.5 percent'),sample('Reserve Bank increases policy interest rate to 6.5 percent'),sample('RBI cuts repo rate to 6.0 percent'),sample('RBI raises repo rate to 6.5 percent',days=30)]
    for i,row in enumerate(rows):row['id']=str(i);row['url']=f'https://example.org/decision/{i}'
    ai.analyze(rows,main.DEFAULTS,datetime.now(timezone.utc))
    assert sum(bool(a['duplicate_of']) for a in rows[:2])==1
    assert rows[2]['duplicate_of'] is None
    assert rows[3]['duplicate_of'] is None

def test_demo_and_new_story_notifications(client):
    assert client.post('/api/demo/reset').status_code==200
    before=client.get('/api/dashboard?mode=demo').json()
    assert before['stats']['total']==20
    assert before['stats']['high']>=1
    assert before['stats']['duplicates']>=1
    assert before['stats']['rejected']>=3
    count=len(before['notifications'])
    assert client.post('/api/demo/new-story').json()['added']==1
    after=client.get('/api/dashboard?mode=demo').json()
    assert after['stats']['total']==21
    assert len(after['notifications'])==count+1
    assert client.post('/api/demo/new-story').json()['added']==0
    assert len(client.get('/api/dashboard?mode=demo').json()['notifications'])==count+1
    assert client.get('/api/dashboard?mode=live').json()['stats']['total']==0

def test_import_atomic_validation_and_bookmarks(client):
    record=json.loads((main.DATA/'demo-articles.json').read_text())[0]
    bad=dict(record,published_at='not-a-date')
    response=client.post('/api/import?mode=live',files={'file':('bad.json',json.dumps([record,bad]),'application/json')})
    assert response.status_code==422
    assert client.get('/api/dashboard?mode=live').json()['stats']['total']==0
    assert client.post('/api/articles?mode=live',json=record).json()['added']==1
    item=client.get('/api/dashboard?mode=live').json()['articles'][0]
    assert client.patch(f"/api/articles/{item['id']}/save?mode=demo").status_code==404
    assert client.patch(f"/api/articles/{item['id']}/save?mode=live").status_code==200
    assert client.get('/api/dashboard?mode=live').json()['stats']['saved']==1
    assert client.get('/api/export?mode=live').headers['content-type'].startswith('text/csv')

def test_settings_validation(client):
    assert client.put('/api/settings',json={'low':90,'medium':70,'high':50}).status_code==422
    assert client.put('/api/settings',json={'low':45,'medium':65,'high':85}).status_code==200

def test_url_normalization():
    assert norm_url('https://www.example.com/story/?utm_source=x&b=2#top')=='https://example.com/story?b=2'

def test_failure_keeps_cached_articles(client,monkeypatch):
    item=json.loads((main.DATA/'demo-articles.json').read_text())[0]
    client.post('/api/articles?mode=live',json=item)
    monkeypatch.setattr(main,'collect',lambda:([],[{'ok':False,'error':'offline'}]))
    result=client.post('/api/refresh').json()
    assert result['data_state']=='cached'
    assert client.get('/api/dashboard?mode=live').json()['stats']['total']==1

def test_offline_startup_uses_cached_model_and_genuine_demo(tmp_path, monkeypatch):
    monkeypatch.setattr(main, 'DB', str(tmp_path/'offline.sqlite3'))
    main.initialize()
    import socket
    def blocked(*args, **kwargs):
        raise AssertionError('Offline startup attempted a network connection')
    monkeypatch.setattr(socket.socket, 'connect', blocked)
    asyncio.run(main.startup_work())
    assert main.STATUS['state']=='ready', main.STATUS['error']
    assert len(main.get_articles('demo'))==20
