from datetime import date

from pydantic import BaseModel, Field


class HealthEvent(BaseModel):
    patient_id: str
    patient_name: str
    event_date: date
    heart_rate: int = Field(ge=30, le=220)
    systolic_bp: int = Field(ge=60, le=260)
    diastolic_bp: int = Field(ge=30, le=160)
    steps: int = Field(ge=0)
    sleep_hours: float = Field(ge=0, le=24)
    glucose_mg_dl: int = Field(ge=0)


class IngestPayload(BaseModel):
    events: list[HealthEvent]
