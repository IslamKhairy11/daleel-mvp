#!/bin/bash

echo "[DALEEL] Starting FastAPI backend on port 8000..."
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000 --reload &
FASTAPI_PID=$!

sleep 2

echo "[DALEEL] Starting Express/Vite frontend on port 5000..."
NODE_ENV=development npx tsx server/index.ts &
NODE_PID=$!

trap "kill $FASTAPI_PID $NODE_PID 2>/dev/null" EXIT

wait -n
kill $FASTAPI_PID $NODE_PID 2>/dev/null
