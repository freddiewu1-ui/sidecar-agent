import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path


ROOT = Path(__file__).parents[1]


def request(url, method="GET", payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=3) as response:
        raw = response.read()
        content_type = response.headers.get("Content-Type", "")
        return response.status, json.loads(raw) if "json" in content_type else raw.decode()


def test_task_endpoint_and_static_page():
    process = subprocess.Popen([sys.executable, "server.py"], cwd=ROOT, stdout=subprocess.DEVNULL)
    try:
        time.sleep(0.25)
        status, page = request("http://127.0.0.1:8765/")
        assert status == 200 and "Sidecar" in page
        status, state = request("http://127.0.0.1:8765/api/task", "POST", {"task": "加入购物车但不要支付"})
        assert status == 200
        assert state["phase"] == "running"
        assert state["task"] == "加入购物车但不要支付"
    finally:
        process.terminate()
        process.wait(timeout=3)


if __name__ == "__main__":
    test_task_endpoint_and_static_page()
    print("sidecar-agent smoke test: OK")
