from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.models import HealthEvent, IngestPayload
from app.pipeline import load_seed_events, process_events

app = FastAPI(title="Health Data Analytics Platform", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATASET: list[HealthEvent] = load_seed_events()


@app.get("/api/health")
def health_check() -> dict:
    return {"status": "ok"}


@app.get("/api/events")
def get_events() -> dict:
    analytics = process_events(DATASET)
    return {"events": analytics["events"]}


@app.get("/api/analytics")
def get_analytics() -> dict:
    return process_events(DATASET)


@app.post("/api/ingest")
def ingest_events(payload: IngestPayload) -> dict:
    DATASET.extend(payload.events)
    return process_events(DATASET)
