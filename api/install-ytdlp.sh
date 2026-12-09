#!/usr/bin/env bash
# Unduh biner yt-dlp standalone resmi (Linux, tanpa perlu Python) dari
# GitHub releases yt-dlp/yt-dlp ke api/bin/yt-dlp. Dijalankan saat build.
set -euo pipefail
mkdir -p "$(dirname "$0")/bin"
curl -L -o "$(dirname "$0")/bin/yt-dlp" \
  https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux
chmod +x "$(dirname "$0")/bin/yt-dlp"
"$(dirname "$0")/bin/yt-dlp" --version
