#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "未找到 Node.js。请先安装 Node.js 18 或更新版本：https://nodejs.org/" >&2
  exit 1
fi
if [ ! -f "dist/index.html" ]; then
  node scripts/build-site.mjs
fi
exec node server.mjs
