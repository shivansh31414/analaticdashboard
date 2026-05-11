from collections import defaultdict
from dataclasses import asdict, dataclass
from datetime import datetime
from statistics import mean

from app.models import HealthEvent
from app.sample_data import RAW_EVENTS


@dataclass
class PatientSummary:
    patient_id: str
    patient_name: str
    avg_heart_rate: float
    avg_steps: float
    avg_sleep_hours: float
    risk_level: str
    alerts: int
    last_check_in: str


def load_seed_events() -> list[HealthEvent]:
    return [HealthEvent.model_validate(event) for event in RAW_EVENTS]


def score_event(event: HealthEvent) -> tuple[int, list[str]]:
    score = 0
    reasons: list[str] = []

    if event.systolic_bp >= 140 or event.diastolic_bp >= 90:
        score += 2
        reasons.append("blood pressure is elevated")
    if event.glucose_mg_dl >= 150:
        score += 2
        reasons.append("glucose is above target")
    if event.sleep_hours < 6.5:
        score += 1
        reasons.append("sleep duration is low")
    if event.heart_rate >= 90:
        score += 1
        reasons.append("heart rate is elevated")

    return score, reasons


def risk_level(score: int) -> str:
    if score >= 4:
        return "critical"
    if score >= 2:
        return "watch"
    return "stable"


def process_events(events: list[HealthEvent]) -> dict:
    ordered_events = sorted(events, key=lambda event: (event.event_date, event.patient_name))
    grouped: dict[str, list[HealthEvent]] = defaultdict(list)
    timeline: dict[str, dict[str, float]] = defaultdict(lambda: {"steps": 0, "heart_rate": 0, "sleep_hours": 0, "count": 0})
    alerts: list[dict[str, str]] = []

    for event in ordered_events:
        grouped[event.patient_id].append(event)
        score, reasons = score_event(event)
        if score > 0:
            alerts.append(
                {
                    "patientName": event.patient_name,
                    "headline": f"{event.patient_name} needs follow-up",
                    "detail": "; ".join(reasons),
                    "level": risk_level(score),
                }
            )

        key = event.event_date.isoformat()
        bucket = timeline[key]
        bucket["steps"] += event.steps
        bucket["heart_rate"] += event.heart_rate
        bucket["sleep_hours"] += event.sleep_hours
        bucket["count"] += 1

    patient_summaries: list[PatientSummary] = []
    high_risk_count = 0

    for patient_id, patient_events in grouped.items():
        latest_event = max(patient_events, key=lambda event: event.event_date)
        alert_scores = [score_event(event)[0] for event in patient_events]
        score_total = sum(alert_scores)
        if risk_level(score_total) == "critical":
            high_risk_count += 1

        patient_summaries.append(
            PatientSummary(
                patient_id=patient_id,
                patient_name=latest_event.patient_name,
                avg_heart_rate=round(mean(event.heart_rate for event in patient_events), 1),
                avg_steps=round(mean(event.steps for event in patient_events), 0),
                avg_sleep_hours=round(mean(event.sleep_hours for event in patient_events), 1),
                risk_level=risk_level(score_total),
                alerts=sum(1 for score in alert_scores if score > 0),
                last_check_in=latest_event.event_date.isoformat(),
            )
        )

    patient_summaries.sort(key=lambda summary: (summary.risk_level != "critical", summary.risk_level != "watch", summary.patient_name))

    trend = []
    for day, values in sorted(timeline.items()):
        count = max(values["count"], 1)
        trend.append(
            {
                "label": day,
                "steps": int(values["steps"]),
                "heartRate": round(values["heart_rate"] / count, 1),
                "sleepHours": round(values["sleep_hours"] / count, 1),
            }
        )

    all_events = ordered_events
    total_events = len(all_events)
    total_patients = len(grouped)
    avg_heart_rate = round(mean(event.heart_rate for event in all_events), 1) if all_events else 0
    avg_sleep_hours = round(mean(event.sleep_hours for event in all_events), 1) if all_events else 0
    avg_steps = round(mean(event.steps for event in all_events), 0) if all_events else 0

    return {
        "generatedAt": datetime.utcnow().isoformat() + "Z",
        "summary": {
            "totalPatients": total_patients,
            "totalEvents": total_events,
            "avgHeartRate": avg_heart_rate,
            "avgSleepHours": avg_sleep_hours,
            "avgSteps": avg_steps,
            "highRiskPatients": high_risk_count,
        },
        "activityTrend": trend,
        "patientSummaries": [asdict(summary) for summary in patient_summaries],
        "alerts": alerts[:6],
        "events": [event.model_dump(mode="json") for event in ordered_events],
    }
