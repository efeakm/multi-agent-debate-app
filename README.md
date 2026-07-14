# Multi-Agent Debate App

Ask a question, watch three AI personas — a Proponent, a Skeptic, and a Pragmatist — argue it live in parallel, then get a synthesized verdict. Built as a portfolio project to demonstrate an async multi-agent LLM pipeline with real-time streaming, auth, and persistence, on a **FastAPI + Celery + Redis + PostgreSQL** backend calling **Google Gemini**, a **React 19 + TypeScript + Tailwind** frontend, and a **Docker + Kubernetes** deployment.

![Demo: submitting a question, watching three personas argue live, and reading the synthesized verdict](docs/demo.gif)

## How it works

A logged-in user submits a question. The backend fans it out to three Celery tasks — one per persona — that call Gemini in parallel and stream their arguments token-by-token back to the browser over a WebSocket, backed by Redis pub/sub. Once all three finish, a Celery chord callback makes a fourth LLM call to synthesize a verdict from all three arguments. Every debate is persisted in Postgres, so a user can browse and reopen past debates without re-running anything.

```mermaid
flowchart LR
    subgraph Browser
        UI[React app]
    end

    UI -- "REST (JWT) + WebSocket" --> API[FastAPI]

    subgraph Backend
        API
        Worker[Celery workers]
        API -- "dispatches chord" --> Worker
        Worker -- "3x argue() in parallel, streamed" --> Gemini[(Gemini API)]
        Worker -- "synthesize_verdict() chord callback" --> Gemini
    end

    Worker -- "publish progress" --> Redis[(Redis: pub/sub + broker)]
    Redis -- "forward events" --> API
    API -- "WS events: running / token / done / verdict" --> UI

    API -- "read/write users + debates" --> DB[(PostgreSQL)]
    Worker -- "write debate state" --> DB
```

## Features

- **Live multi-agent debate**: 3 personas argue in parallel via a Celery chord, with each argument streamed token-by-token over a WebSocket.
- **Auth**: JWT-based signup/login (email + password), protecting both REST endpoints and the WebSocket.
- **Debate history**: past debates are persisted in Postgres and can be listed and reopened without re-running the LLM calls.
- **Dark theme** toggle.
- **Containerized**: Dockerfiles for the backend, worker, and frontend, plus a full set of Kubernetes manifests (`k8s/`) for a local cluster deployment.

## Tech stack

**Backend:** FastAPI, Celery, Redis (broker + pub/sub), PostgreSQL + SQLAlchemy, JWT auth (`python-jose`, `passlib`), Google Gemini (`google-genai`)
**Frontend:** React 19, TypeScript, Tailwind v4, Vite
**Infra:** Docker, Kubernetes (hand-written manifests, no Helm)

## Running locally

You'll need Redis and PostgreSQL running locally, plus 4 terminals for the app itself.

```bash
# Redis
docker run -d --name redis -p 6379:6379 redis:latest   # or `docker start redis` if it already exists

# Postgres — any local instance works, just point DATABASE_URL at it
```

Backend (from `backend/`):

```bash
source .venv/bin/activate
uvicorn app.main:app --reload                              # FastAPI dev server
celery -A app.clients.celery_app worker --loglevel=info     # Celery worker (separate terminal)
```

Frontend (from `frontend/`):

```bash
npm install
npm run dev
```

Copy `backend/.env.sample` → `backend/.env` and `frontend/.env.sample` → `frontend/.env` and fill in real values before starting (see [Environment variables](#environment-variables) below).

## Environment variables

Backend (`backend/.env`):

| Variable | Required | Default | Notes |
|---|---|---|---|
| `GEMINI_API_KEY` | yes | — | Used for all LLM calls |
| `GEMINI_MODEL` | no | `gemini-flash-lite-latest` | |
| `DATABASE_URL` | yes | — | Postgres connection string |
| `JWT_SECRET` | yes | — | Signs access tokens |
| `JWT_ALGORITHM` | no | `HS256` | |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | no | `60` | |
| `REDIS_URL` | no | `redis://localhost:6379/0` | |
| `CORS_ORIGINS` | no | `http://localhost:5173` | Comma-separated |

Frontend (`frontend/.env`):

| Variable | Required | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | yes | Base URL for the FastAPI backend, e.g. `http://localhost:8000`; the WebSocket URL is derived from it |

## Running on Kubernetes

```bash
kind create cluster --name debate-app
docker build -t debate-backend:latest -f backend/Dockerfile backend
docker build -t debate-frontend:latest -f frontend/Dockerfile frontend --build-arg VITE_API_BASE_URL=http://localhost:8000
kind load docker-image debate-backend:latest debate-frontend:latest --name debate-app

cp k8s/secret.yaml.sample k8s/secret.yaml   # fill in real values
kubectl apply -f k8s/
kubectl get pods                             # confirm everything reaches Running

kubectl port-forward svc/backend-service 8000:8000 &
kubectl port-forward svc/frontend-service 3000:80 &
# open localhost:3000
```

## Project structure

```
backend/app/
  personas.py     # the 3 persona prompts + synthesis prompt
  llm.py          # single chokepoint for Gemini calls (call_llm, stream_llm)
  clients.py      # Celery app, Redis clients, pub/sub helpers
  db.py           # SQLAlchemy engine/session
  models.py       # User, Debate tables
  auth.py         # JWT + password hashing
  tasks.py        # the Celery chord: argue() x3 -> synthesize_verdict()
  main.py         # FastAPI routes + WebSocket handler

frontend/src/
  context/        # AuthContext, ThemeContext
  hooks/          # useDebate (WS), useDebateList, useDebateStatus
  components/     # LoginForm, SignupForm, DebateForm, DebateView,
                  # DebateDetail, PersonaCard, VerdictCard, Sidebar

k8s/              # Deployment + Service manifests for backend, worker,
                  # frontend, Redis, and Postgres
```

## Known limitations

This is a scoped portfolio build, not a production system:

- Auth is intentionally minimal — no refresh tokens, password reset, or email verification.
- If a persona's `argue` task errors mid-debate, the chord doesn't yet publish a graceful "failed" status.
- No example questions/suggestions on the submit form yet.

## License

[MIT](LICENSE)
