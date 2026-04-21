# Machine Learning-Based CPU Scheduler

Adaptive CPU scheduling platform with four layers:

1. React + JavaScript dashboard
2. Node.js + Express orchestrator with MongoDB persistence
3. FastAPI regression service for execution-time prediction
4. Java scheduler engine (FCFS, SJF, SRTF, RR, Priority)

## Workflow

1. Frontend sends tasks to Node API.
2. Node normalizes tasks and requests predictions from FastAPI.
3. Node passes predicted bursts to Java scheduler CLI.
4. Java computes metrics for all algorithms and picks best strategy.
5. Node returns result to frontend and stores run history in MongoDB.

## Project Structure

- `client/` React dashboard
- `server/` Node orchestration API
- `ml-service/` FastAPI regression model
- `java-scheduler/` Java scheduling engine

## Prerequisites

- Node.js 20+
- Python 3.10+
- Java 17+
- MongoDB (local or cloud)

## 1) Start MongoDB

### Local MongoDB

Use local MongoDB for development first.

Default URI already configured in `server/.env.example`:

`mongodb://127.0.0.1:27017/ml_cpu_scheduler`

### Cloud MongoDB (Atlas)

If you want cloud DB, replace `MONGO_URI` in `server/.env` with your Atlas URI:

`mongodb+srv://<username>:<password>@<cluster-url>/<db-name>?retryWrites=true&w=majority`

## 2) Run FastAPI ML Service

```bash
cd ml-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health endpoint: `http://localhost:8000/health`

## 3) Run Node Orchestrator

```bash
cd server
copy .env.example .env
npm install
npm run dev
```

Health endpoint: `http://localhost:5000/api/health`

## 4) Run React Frontend

```bash
cd client
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`

## 5) Google OAuth 2.0 Setup (Passport)

Add these in `server/.env`:

```env
CLIENT_URL=http://localhost:5173
SESSION_SECRET=dev_session_secret_change_me
GOOGLE_CLIENT_ID=<your_google_client_id>
GOOGLE_CLIENT_SECRET=<your_google_client_secret>
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
AUTH_SUCCESS_URL=http://localhost:5173/app/scheduler
AUTH_FAILURE_URL=http://localhost:5173/login?error=oauth_failed
```

Use this Authorized redirect URI in Google Cloud Console:

`http://localhost:5000/api/auth/google/callback`

OAuth endpoints:

- `GET /api/auth/google`
- `GET /api/auth/google/callback`
- `GET /api/auth/me`
- `POST /api/auth/logout`

## Main API Endpoints

- `GET /api/health`
- `GET /api/scheduler/synthetic?count=10`
- `GET /api/scheduler/live?limit=12`
- `POST /api/scheduler/run`
- `GET /api/runs?limit=20`

## Example Run Payload

```json
{
  "source": "manual",
  "tasks": [
    {
      "pid": "P1",
      "arrivalTime": 0,
      "burstEstimate": 5,
      "priority": 3,
      "ioRatio": 0.2,
      "queueLength": 8,
      "cpuLoad": 0.5
    }
  ]
}
```

## Notes

- If FastAPI is unavailable, Node automatically uses a heuristic fallback predictor.
- Java scheduler is compiled automatically from `java-scheduler/src/SchedulerCLI.java`.
- Live process collection uses Windows PowerShell (`Get-Process`) and maps process stats into scheduler features.
