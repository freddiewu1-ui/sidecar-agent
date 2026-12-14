#!/bin/sh
cd "$(dirname "$0")"
echo "Sidecar Agent 已启动： http://127.0.0.1:8765"
open "http://127.0.0.1:8765"
python3 server.py
