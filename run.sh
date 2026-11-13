#!/usr/bin/env bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Get it from https://nodejs.org (version 20 or above) and run this again."
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Installing packages, please wait..."
  npm install
fi
if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "Created a .env file. Open it and set MONGODB_URI (see README.md, 'Set up MongoDB'), then run this again."
  exit 1
fi
echo "Starting the app on http://localhost:5173"
npm run dev
