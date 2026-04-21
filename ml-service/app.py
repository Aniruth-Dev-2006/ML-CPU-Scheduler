import os

import uvicorn


def _to_bool(value: str) -> bool:
    return str(value).strip().lower() in {"1", "true", "yes", "on"}


if __name__ == "__main__":
    host = os.getenv("ML_HOST", "0.0.0.0")
    port = int(os.getenv("ML_PORT", "8000"))
    reload = _to_bool(os.getenv("ML_RELOAD", "true"))

    uvicorn.run("app.main:app", host=host, port=port, reload=reload)
