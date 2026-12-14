#!/usr/bin/env python3
"""Zero-dependency Sidecar Agent demo server.

The browser UI is intentionally split into a user display and an agent display.
The agent loop observes the simulated shopping app DOM state, chooses an action
from the current state, executes it, and verifies the post-condition.
"""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Lock
from urllib.parse import urlparse

ROOT = Path(__file__).parent
STATIC = ROOT / "static"


class StateStore:
    def __init__(self):
        self.lock = Lock()
        self.state = {
            "task": "",
            "phase": "idle",
            "status": "等待任务",
            "step": 0,
            "total": 0,
            "agent_screen": "home",
            "selected_product": None,
            "cart": [],
            "events": [],
            "handoff": None,
            "user_activity": [],
        }

    def snapshot(self):
        with self.lock:
            return json.loads(json.dumps(self.state, ensure_ascii=False))

    def update(self, **kwargs):
        with self.lock:
            self.state.update(kwargs)
            return json.loads(json.dumps(self.state, ensure_ascii=False))

    def add_event(self, event):
        with self.lock:
            self.state["events"].insert(0, event)
            self.state["events"] = self.state["events"][:30]


STORE = StateStore()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        return

    def send_json(self, payload, code=200):
        raw = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/state":
            self.send_json(STORE.snapshot())
            return
        if parsed.path == "/api/reset":
            STORE.__init__()
            self.send_json(STORE.snapshot())
            return
        path = STATIC / ("index.html" if parsed.path == "/" else parsed.path.lstrip("/"))
        if path.is_file() and STATIC in path.parents:
            content_type = "text/html; charset=utf-8" if path.suffix == ".html" else "text/css; charset=utf-8" if path.suffix == ".css" else "application/javascript; charset=utf-8"
            raw = path.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return
        self.send_error(404)

    def do_POST(self):
        if self.path != "/api/task":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(length) or b"{}")
        task = (body.get("task") or "").strip()
        if not task:
            self.send_json({"error": "请输入任务"}, 400)
            return
        state = STORE.update(
            task=task,
            phase="running",
            status="已接收任务，准备观察目标 App",
            step=0,
            total=7,
            agent_screen="home",
            selected_product=None,
            cart=[],
            events=[],
            handoff=None,
        )
        STORE.add_event({"kind": "system", "text": "任务已进入后台队列"})
        self.send_json(state)


def main():
    host, port = "127.0.0.1", 8765
    print(f"Sidecar Agent running at http://{host}:{port}")
    ThreadingHTTPServer((host, port), Handler).serve_forever()


if __name__ == "__main__":
    main()
