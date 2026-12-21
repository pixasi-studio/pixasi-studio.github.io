#!/usr/bin/env python3
"""Collect the official Antigravity CLI quota JSON and push an authenticated snapshot."""
import json, os, subprocess, sys
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError

WORKER_URL=os.environ["WORKER_URL"].rstrip("/")
INGEST_TOKEN=os.environ["INGEST_TOKEN"]
AGY=os.environ.get("AGY_BIN", "/home/agycollector/.local/bin/agy")

def utcnow():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")

def buckets_from(value, found):
    if isinstance(value, dict):
        if "remaining_fraction" in value and "reset_time" in value:
            found.append({
                "name": str(value.get("name") or value.get("model") or value.get("label") or "Quota bucket"),
                "remaining_fraction": value.get("remaining_fraction"),
                "reset_time": value.get("reset_time")
            })
        for child in value.values():
            buckets_from(child, found)
    elif isinstance(value, list):
        for child in value:
            buckets_from(child, found)

def collect():
    captured=utcnow()
    try:
        proc=subprocess.run([AGY,"usage","--json"],capture_output=True,text=True,timeout=60,check=True)
        raw=json.loads(proc.stdout)
        buckets=[]
        buckets_from(raw,buckets)
        if not buckets:
            return {"captured_at":captured,"providers":[{"provider":"Antigravity","status":"unavailable","remaining":None,"reset_at":None,"source_timestamp":None,"captured_at":captured,"reason":"The CLI returned JSON, but no recognised quota buckets were present.","quota_buckets":[]},{"provider":"Gemini Apps","status":"unavailable","remaining":None,"reset_at":None,"source_timestamp":None,"captured_at":captured,"reason":"Google does not document a public API for personal Gemini Apps subscription quota.","quota_buckets":[]},{"provider":"Gemini Apps","status":"unavailable","remaining":None,"reset_at":None,"source_timestamp":None,"captured_at":captured,"reason":"Google does not document a public API for personal Gemini Apps subscription quota.","quota_buckets":[]}]}
        return {"captured_at":captured,"providers":[{"provider":"Antigravity","status":"live","remaining":buckets[0]["remaining_fraction"] if len(buckets)==1 else None,"reset_at":buckets[0]["reset_time"] if len(buckets)==1 else None,"source_timestamp":None,"captured_at":captured,"timestamp_label":"Collector observation time; the CLI payload does not provide a separate provider-issued timestamp.","reason":"Collected from the signed-in official Antigravity CLI.","quota_buckets":buckets,"raw_usage":raw},{"provider":"Gemini Apps","status":"unavailable","remaining":None,"reset_at":None,"source_timestamp":None,"captured_at":captured,"reason":"Google does not document a public API for personal Gemini Apps subscription quota.","quota_buckets":[]}]}
    except Exception as exc:
        return {"captured_at":captured,"providers":[{"provider":"Antigravity","status":"unavailable","remaining":None,"reset_at":None,"source_timestamp":None,"captured_at":captured,"reason":"Collector could not obtain a valid agy usage --json result: "+str(exc)[:400],"quota_buckets":[]}]}

def main():
    snapshot=collect()
    body=json.dumps(snapshot,separators=(",",":")).encode()
    req=Request(WORKER_URL+"/api/ingest",data=body,headers={"Content-Type":"application/json","Authorization":"Bearer "+INGEST_TOKEN},method="POST")
    try:
        with urlopen(req,timeout=30) as response:
            print(response.read().decode())
    except (HTTPError,URLError) as exc:
        print("Snapshot upload failed:",exc,file=sys.stderr)
        raise SystemExit(1)

if __name__=="__main__":
    main()
