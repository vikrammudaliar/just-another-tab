#!/bin/sh
# Builds the live website into website/public:  sh website/build.sh
# Needs python3, node, and esbuild (npm install --no-save esbuild, or ESBUILD=/path/to/node_modules/esbuild).
set -e
cd "$(dirname "$0")"
rm -rf .build public
python3 kit/build.py web ../dist/site/kit/app .build
ESBUILD="${ESBUILD:-$(cd .. && pwd)/node_modules/esbuild}" node kit/pack.cjs .build public
rm -rf .build
echo "Built website/public. To put it online: cd website && npx wrangler deploy"
