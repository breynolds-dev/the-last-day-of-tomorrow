#!/usr/bin/env python3
"""Pinned 2024 SRD retrieval, integrity verification and compact lookups."""
import argparse
import hashlib
import json
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / "manifest.json").read_text())
DATASETS = MANIFEST["datasets"]

def blob_sha(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

def identifier(record):
    return record.get("index") or re.sub(r"[^a-z0-9]+", "-", record["name"].lower()).strip("-")

def cache_path(kind):
    return ROOT / "upstream" / "2024" / (kind + ".json")

def read_verified(kind):
    spec = DATASETS[kind]
    raw = cache_path(kind).read_bytes()
    if blob_sha(raw) != spec["gitBlobSha"]:
        raise ValueError(f"{kind}: Git blob checksum mismatch")
    records = json.loads(raw)
    if not isinstance(records, list) or len(records) != spec["count"]:
        raise ValueError(f"{kind}: unexpected record count or shape")
    ids = [identifier(r) for r in records]
    if len(set(ids)) != len(ids):
        raise ValueError(f"{kind}: duplicate identifiers")
    if any(str(r.get("url", "")).startswith("/api/2014/") for r in records):
        raise ValueError(f"{kind}: legacy record")
    return records

def sync(kind):
    spec = DATASETS[kind]
    url = "https://raw.githubusercontent.com/" + MANIFEST["upstream"] + "/" + MANIFEST["commit"] + "/" + spec["path"]
    request = urllib.request.Request(url, headers={"User-Agent": "everwick-srd-cache/1"})
    with urllib.request.urlopen(request, timeout=45) as response:
        raw = response.read()
    if blob_sha(raw) != spec["gitBlobSha"]:
        raise ValueError(f"{kind}: upstream checksum mismatch; refusing to cache")
    records = json.loads(raw)
    if not isinstance(records, list) or len(records) != spec["count"]:
        raise ValueError(f"{kind}: unexpected upstream record count")
    path = cache_path(kind)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_bytes(raw)
    tmp.replace(path)
    read_verified(kind)
    print(f"{kind}: cached {len(records)} records", file=sys.stderr)

def index(kind):
    records = json.loads((ROOT / DATASETS[kind]["index"]).read_text())
    if len(records) != DATASETS[kind]["count"] or len({r["id"] for r in records}) != len(records):
        raise ValueError(f"{kind}: invalid compact index")
    return records

def lookup(kind, query, full=False):
    rows = read_verified(kind) if full else index(kind)
    q = query.strip().casefold()
    if not q:
        raise ValueError("empty query")
    matches = [r for r in rows if (identifier(r) if full else r["id"]).casefold() == q or r["name"].casefold() == q]
    if not matches:
        matches = [r for r in rows if q in r["name"].casefold()]
    if not matches:
        raise ValueError(f"{kind}: no matching record")
    return matches

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    for command in ("sync", "validate"):
        p = sub.add_parser(command)
        p.add_argument("kind", choices=["all", *DATASETS], default="all", nargs="?")
        if command == "validate":
            p.add_argument("--full", action="store_true", help="also require downloaded raw cache")
    p = sub.add_parser("lookup")
    p.add_argument("kind", choices=DATASETS)
    p.add_argument("query")
    p.add_argument("--full", action="store_true")
    args = parser.parse_args()
    try:
        if args.command == "lookup":
            print(json.dumps(lookup(args.kind, args.query, args.full), indent=2, ensure_ascii=False))
        else:
            for kind in DATASETS if args.kind == "all" else [args.kind]:
                if args.command == "sync":
                    sync(kind)
                else:
                    rows = index(kind)
                    if args.full:
                        full = read_verified(kind)
                        if {r["id"] for r in rows} != {identifier(r) for r in full}:
                            raise ValueError(f"{kind}: index/cache identifier mismatch")
                    print(f"{kind}: {len(rows)} records OK")
    except (ValueError, OSError, KeyError) as exc:
        print(str(exc), file=sys.stderr)
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
