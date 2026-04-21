from typing import List

from pydantic import BaseModel, Field


class TaskFeatures(BaseModel):
    pid: str = Field(default="P1")
    arrivalTime: float = Field(ge=0)
    burstEstimate: float = Field(gt=0)
    priority: float = Field(ge=1, le=10)
    ioRatio: float = Field(ge=0, le=1)
    queueLength: float = Field(ge=0)
    cpuLoad: float = Field(ge=0, le=1)


class PredictRequest(BaseModel):
    tasks: List[TaskFeatures]


class PredictResponse(BaseModel):
    predictions: List[float]
    model: str
