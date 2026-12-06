#!/bin/sh
# serves /home/claude/galserve (copied models + three) on :8125 for the gallery
cp "$(dirname "$0")/index.html" /home/claude/galserve/ && cd /home/claude/galserve && (setsid nohup python3 -m http.server 8125 >/dev/null 2>&1 &) ; sleep 1
