# SecondBrain

A personal knowledge space: save notes, links, documents, ideas and quotes, and find them again.
English and Persian. AI runs locally through [Ollama](https://ollama.com).

**Status: phase 3 of 10 (library).** Invite-only accounts, notes, links, articles, ideas, quotes and
resources with tags and favorites, a rich text editor saved as Markdown, both languages and the Docker
stack work. Search, file uploads and the assistant are not built yet.
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the plan.

## Download

A ready-made server bundle and an Android app are on the
[Releases page](https://github.com/hiradvayo/secondbrain/releases). The sections below are for building
from source.

## Requirements

- Docker with Compose. On a Mac: `brew install colima docker docker-compose docker-buildx`
- Ollama with a model, for the assistant (optional): `ollama pull qwen2.5:14b`

## Start

```bash
colima start --cpu 4 --memory 4 --disk 30   # macOS with Colima only
```

```bash
cp .env.example .env    # then set POSTGRES_PASSWORD and APP_DB_PASSWORD
```

```bash
docker compose up --build --detach --wait
```

Open <http://localhost:8080>. Persian is at <http://localhost:8080/fa>.
Service status is on the Settings page. API docs (development only): <http://localhost:8080/api/docs>.

Create the first (administrator) account: run this and open the link it prints.

```bash
docker compose exec backend python -m app.cli bootstrap
```

Further people are invited from **Settings → Invitations**.

Stop with `docker compose down`. Your data stays in Docker volumes;
`docker compose down --volumes` deletes it.

## Develop

Backend (needs [uv](https://docs.astral.sh/uv/)):

```bash
docker compose -f compose.test.yaml up --detach --wait
```

```bash
cd backend
export TEST_DATABASE_OWNER_URL=postgresql+psycopg://secondbrain:test-owner-password@127.0.0.1:55432/secondbrain
export TEST_REDIS_URL=redis://127.0.0.1:56379/0
uv run pytest && uv run ruff check . && uv run ruff format --check .
```

After changing the API, regenerate the frontend's types:

```bash
cd backend && DATABASE_URL=x REDIS_URL=x uv run python -m app.cli openapi > openapi.json && cd ../frontend && npm run api:types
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
| `android/` | Android app: a client for a server you run |
| `deploy/` | The downloadable server bundle |
| `docs/` | Architecture and decisions |

## Configuration

All settings come from `.env` (see `.env.example`). Never commit `.env`.
On Linux, add `extra_hosts: ["host.docker.internal:host-gateway"]` to the backend services
and let Ollama listen on the Docker network.
