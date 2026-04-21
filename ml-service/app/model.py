from __future__ import annotations

from typing import Iterable

import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURE_ORDER = (
    "arrivalTime",
    "burstEstimate",
    "priority",
    "ioRatio",
    "queueLength",
    "cpuLoad",
)

MODEL_NAME = "random_forest_regressor_v1"

_model: Pipeline | None = None


def _build_synthetic_dataset(sample_count: int, random_seed: int) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(random_seed)

    arrival = rng.integers(0, 25, sample_count).astype(float)
    burst = rng.uniform(1, 20, sample_count)
    priority = rng.integers(1, 11, sample_count).astype(float)
    io_ratio = rng.uniform(0, 1, sample_count)
    queue_length = rng.integers(0, 40, sample_count).astype(float)
    cpu_load = rng.uniform(0.15, 1.0, sample_count)

    noise = rng.normal(0, 0.8, sample_count)
    target = (
        0.92 * burst
        + 0.21 * queue_length
        + 3.8 * io_ratio
        + 4.2 * cpu_load
        + 0.14 * (11 - priority)
        + 0.06 * np.sqrt(arrival + 1)
        + noise
    )

    x = np.column_stack(
        [arrival, burst, priority, io_ratio, queue_length, cpu_load],
    )
    y = np.clip(target, 1.0, None)
    return x, y


def train_model(sample_count: int = 5000, random_seed: int = 42) -> dict[str, float | int | str]:
    global _model

    sample_count = max(800, int(sample_count))
    x_train, y_train = _build_synthetic_dataset(sample_count, random_seed)

    _model = Pipeline(
        steps=[
            ("scaler", StandardScaler()),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=220,
                    max_depth=18,
                    min_samples_leaf=2,
                    random_state=random_seed,
                    n_jobs=-1,
                ),
            ),
        ],
    )
    _model.fit(x_train, y_train)

    train_predictions = _model.predict(x_train)
    mae = float(np.mean(np.abs(train_predictions - y_train)))
    rmse = float(np.sqrt(np.mean((train_predictions - y_train) ** 2)))

    return {
        "model": MODEL_NAME,
        "samples": sample_count,
        "train_mae": round(mae, 4),
        "train_rmse": round(rmse, 4),
    }


def _ensure_model() -> Pipeline:
    global _model
    if _model is None:
        train_model()
    assert _model is not None
    return _model


def _to_matrix(tasks: Iterable) -> np.ndarray:
    rows = []
    for task in tasks:
        row = [float(getattr(task, key)) for key in FEATURE_ORDER]
        rows.append(row)

    if not rows:
        return np.empty((0, len(FEATURE_ORDER)), dtype=float)
    return np.array(rows, dtype=float)


def predict_tasks(tasks: Iterable) -> list[float]:
    matrix = _to_matrix(tasks)
    if matrix.size == 0:
        return []

    model = _ensure_model()
    raw_predictions = model.predict(matrix)
    bounded = np.clip(raw_predictions, 1.0, None)
    return [round(float(value), 3) for value in bounded]
