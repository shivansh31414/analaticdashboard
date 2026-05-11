# Health Data Analytics Platform

A full-stack health analytics platform built with FastAPI and React. It includes a lightweight processing pipeline that normalizes sample health events, computes patient-level insights, and serves them to a modern dashboard.

## Stack

- Backend: Python, FastAPI, Pydantic, Uvicorn
- Frontend: React, Vite, TypeScript
- UI: Custom CSS with a dashboard-focused layout

## Local Run

1. Start the backend:

```powershell
cd backend
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

2. Start the frontend in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

3. Open http://127.0.0.1:5173

## API

- `GET /api/health`
- `GET /api/analytics`
- `GET /api/events`
- `POST /api/ingest`

## GitHub

The project is initialized to be git-friendly. If you want, I can also connect it to a GitHub remote once you provide access or a repository target.
