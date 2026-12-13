#!/bin/sh
set -eu

mkdir -p dist
cp server.js package.json run.sh dist/
rm -rf dist/public dist/data
cp -R public dist/public
mkdir -p dist/data
if [ -d data ] && [ -f data/db.json ]; then
  cp data/db.json dist/data/db.json
fi
chmod 755 dist/run.sh
