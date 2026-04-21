from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .model import MODEL_NAME, predict_tasks, train_model
from .schemas import PredictRequest, PredictResponse

app = FastAPI(
    title="CPU Scheduler ML Service",
    description="Regression model for process execution-time prediction.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def bootstrap_model() -> None:
    train_model()


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "model": MODEL_NAME,
    }


@app.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest) -> PredictResponse:
    predictions = predict_tasks(request.tasks)
    return PredictResponse(predictions=predictions, model=MODEL_NAME)


@app.post("/train/synthetic")
def retrain(sample_count: int = 5000) -> dict[str, float | int | str]:
    return train_model(sample_count=sample_count)
