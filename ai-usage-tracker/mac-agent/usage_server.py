#!/usr/bin/env python3
import json, os, subprocess, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

BASE = Path.home() / "Library" / "Application Support" / "AIUsageTracker"
CONFIG = json.loads((BASE / "config.json").read_text())
AGY = CONFIG["agy_path"]
TOKEN = CONFIG["token"]
ALLOWED_ORIGIN = "https://pixasi-studio.github.io"
CACHE_SECONDS = 45
_cache = {"at": 0, "data": None}

def usage():
    now = time.time()
    if _cache["data"] is not None and now - _cache["at"] < CACHE_SECONDS:
        return _cache["data"]
    proc = subprocess.run([AGY, "usage", "--json"], capture_output=True, text=True, timeout=30)
    if proc.returncode != 0:
        raise RuntimeError((proc.stderr or proc.stdout or "agy usage failed").strip()[:1000])
    raw = json.loads(proc.stdout)
    # agy 1.5.22+ wraps quota groups in command.data.groups.
    groups = (raw.get("command") or {}).get("data", {}).get("groups")
    if groups is None:
        groups = raw.get("data", {}).get("groups", raw.get("groups", []))
    result = {
        "source": "agy usage --json",
        "status": raw.get("status", "SUCCESS"),
        "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "groups": groups,
    }
    _cache.update(at=now, data=result)
    return result

class Handler(BaseHTTPRequestHandler):
    def send_headers(self, status=200):
        self.send_response(status)
        origin = self.headers.get("Origin", "")
        if origin == ALLOWED_ORIGIN:
            self.send_header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
            self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
    def do_OPTIONS(self):
        self.send_headers(204)
    def do_GET(self):
        if self.path == "/health":
            self.send_headers()
            self.wfile.write(json.dumps({"ok": True}).encode())
            return
        if self.path != "/api/usage":
            self.send_headers(404); self.wfile.write(b'{"error":"not found"}'); return
        if self.headers.get("Authorization", "") != "Bearer " + TOKEN:
            self.send_headers(401); self.wfile.write(b'{"error":"unauthorized"}'); return
        try:
            payload = usage()
            self.send_headers()
            self.wfile.write(json.dumps(payload).encode())
        except Exception as exc:
            self.send_headers(502)
            self.wfile.write(json.dumps({"error": str(exc)}).encode())
    def log_message(self, fmt, *args):
        print("%s - %s" % (self.log_date_time_string(), fmt % args), flush=True)

if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
