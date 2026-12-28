# SecondBrain

A personal knowledge space: save notes, links, documents, ideas and quotes, and find them again.
English and Persian. AI runs locally through [Ollama](https://ollama.com).

**Status: phase 1 of 10 (foundation).** The landing page, app frame, both languages, service health
checks and the Docker stack work. Saving content, accounts and the assistant are not built yet.
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the plan.

## Requirements

- Docker with Compose. On a Mac: `brew install colima docker docker-compose docker-buildx`
- Ollama with a model, for the assistant (optional): `ollama pull qwen2.5:14b`

## Start

```bash
colima start --cpu 4 --memory 4 --disk 30   # macOS with Colima only
```

```bash
cp .env.example .env    # then set POSTGRES_PASSWORD
```

```bash
docker compose up --build --detach --wait
```

Open <http://localhost:8080>. Persian is at <http://localhost:8080/fa>.
Service status is on the Settings page. API docs (development only): <http://localhost:8080/api/docs>.

Stop with `docker compose down`. Your data stays in Docker volumes;
`docker compose down --volumes` deletes it.

## Develop

Backend (needs [uv](https://docs.astral.sh/uv/)):

```bash
cd backend && uv run pytest && uv run ruff check . && uv run ruff format --check .
```

Frontend (needs Node 26):

```bash
cd frontend && npm ci && npm test && npm run lint && npm run typecheck && npm run build
```

Code changes reach the running stack with `docker compose up --build --detach --wait`.

## Run it in the cloud

The repository includes a [dev container](.devcontainer/devcontainer.json) for GitHub Codespaces
(**Code → Codespaces → Create**), which starts the stack on GitHub's machines. The local AI model is
not available there. This has not been tried yet.

## Layout

| Folder | Contents |
|---|---|
| `backend/` | FastAPI API and Celery worker |
| `frontend/` | Next.js interface; texts are in `messages/en.json` and `messages/fa.json` |
| `infra/` | Reverse proxy configuration |
| `docs/` | Architecture and decisions |

## Configuration

All settings come from `.env` (see `.env.example`). Never commit `.env`.
On Linux, add `extra_hosts: ["host.docker.internal:host-gateway"]` to the backend services
and let Ollama listen on the Docker network.
