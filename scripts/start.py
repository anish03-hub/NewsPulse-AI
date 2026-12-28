"""One-command local launcher. Stops both child processes on Ctrl+C."""
import argparse
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

parser = argparse.ArgumentParser()
parser.add_argument('--offline', action='store_true', help='Use only cached model and saved articles')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
environment = os.environ.copy()
if args.offline:
    environment.update(NEWSPULSE_OFFLINE='1', HF_HUB_OFFLINE='1')
processes=[]
try:
    processes.append(subprocess.Popen([sys.executable,'-m','uvicorn','backend.main:app','--host','127.0.0.1','--port','8000'],cwd=root,env=environment))
    processes.append(subprocess.Popen(['npm','run','dev'],cwd=root,env=environment))
    print('\nNewsPulse AI: http://127.0.0.1:5173\nAPI docs: http://127.0.0.1:8000/docs\nPress Ctrl+C to stop both servers.',flush=True)
    while all(p.poll() is None for p in processes):
        time.sleep(.5)
except KeyboardInterrupt:
    pass
finally:
    for p in processes:
        if p.poll() is None:
            p.terminate()
    for p in processes:
        try:
            p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            p.kill()
