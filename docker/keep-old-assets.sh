#!/bin/sh
# Runs when the web container starts (nginx's /docker-entrypoint.d).
# Copies this build's /assets files into the archive volume, so after a deploy
# open tabs and Clarity recordings made before it still find their CSS and JS
# (nginx.conf serves /assets from the archive when the file isn't in this build).
# Files kept for 90 days are removed.
ARCHIVE=/usr/share/nginx/archive/assets
mkdir -p "$ARCHIVE"
cp -n /usr/share/nginx/html/assets/* "$ARCHIVE"/ 2> /dev/null || true
find "$ARCHIVE" -type f -mtime +90 -delete 2> /dev/null || true
