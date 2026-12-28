# SecondBrain: architecture and implementation plan

Status: approved. Decisions are recorded in [section 10](#10-decisions).

## Contents

1. [Requirements analysis](#1-requirements-analysis)
2. [Architecture](#2-architecture)
3. [Database schema](#3-database-schema)
4. [Folder structures](#4-folder-structures)
5. [API endpoints](#5-api-endpoints)
6. [Feature dependencies](#6-feature-dependencies)
7. [Milestones](#7-milestones)
8. [Technical challenges](#8-technical-challenges)
9. [Security risks](#9-security-risks)
10. [Decisions](#10-decisions)

---

## 1. Requirements analysis

### What the product really is

Three things on one data model:

1. **A library**: capture and organize (CRUD, tags, collections, files).
2. **A retrieval engine**: find things again (keyword, meaning, graph).
3. **An assistant**: answer from what you saved, with sources.

Each layer depends on the one below. A weak item model or weak text extraction makes search and the assistant weak too.

### Gaps in the brief

| Gap | Proposal |
|---|---|
| Import/export, Settings, Landing page and Note Editor are not in the 10-phase roadmap | Assigned in [section 7](#7-milestones) |
| The dashboard (Phase 4) asks for related suggestions, which need embeddings (Phase 6) | Phase 4 suggests by shared tags; Phase 7 upgrades to meaning |
| Saving a link: store the URL only, or also read the page? | Fetch title and readable text in the background, so links are searchable |
| Semantic search is described around documents | Embed **every** item type, not only PDFs |
| Password reset and email verification are not listed | Leave out of v1 (they need an email service) |
| Scanned PDFs have no text | Mark as "no readable text"; OCR is out of scope for v1 |

---

## 2. Architecture

### Overview

```
                  Browser
                     |
              Caddy (one origin)
              /              \
        /  -> Next.js     /api -> FastAPI -----> LLM provider (Claude or Ollama)
                                    |
              +---------------------+---------------------+
              |                     |                     |
         PostgreSQL              Redis               File storage
         + pgvector         (queue, rate limits)   (local disk or S3)
              |                     |                     |
              +------------- Celery worker --------------+
                     (extract, chunk, embed, fetch URLs)
```

A **modular monolith**: one API, one worker, one codebase for both. Microservices would add work and no benefit at this size.

### Key decisions

| # | Decision | Why | Alternative rejected |
|---|---|---|---|
| 1 | One origin through a small reverse proxy (Caddy) | Simple secure cookies, no CORS, clean streaming and uploads, HTTPS when deployed | Next.js rewrites: extra limits on streaming and upload size |
| 2 | FastAPI owns authentication | Authorization lives where the data is | NextAuth or Better Auth: a second backend for auth |
| 3 | Server-side sessions: random token in an `HttpOnly` cookie, only its hash stored | Logout and revocation work immediately | JWT: hard to revoke |
| 4 | Argon2id password hashing | Current recommended standard | bcrypt |
| 5 | One `items` table with a `type` column | All types share search, tags, collections, graph | One table per type: every query becomes seven |
| 6 | Markdown is the stored note format | Portable, safe to render, easy export | Storing HTML: larger XSS surface |
| 7 | Keyword and vector search both in PostgreSQL | One database, one permission model | Separate search engine or vector database |
| 8 | Swappable providers for AI, embeddings and storage | Required by the brief; also lets tests run without network | Calling vendor SDKs from business code |
| 9 | Embeddings run locally by default | Free, private; Anthropic has no embedding model | A paid embeddings API (can be added as a provider, e.g. Voyage AI) |
| 10 | Cytoscape.js for the graph | Built for networks with automatic layout | React Flow: built for diagram editors |
| 11 | TypeScript types generated from the API's OpenAPI schema | Frontend and backend cannot silently drift | Hand-written types |

### Backend layers

```
api (HTTP, validation)  ->  services (rules)  ->  repositories (SQL)  ->  database
                                 |
                                 +->  providers (LLM, embeddings, storage)
```

Routers hold no business logic. Every repository function requires a `user_id`.

### Versions (December 2026)

| Layer | Choice |
|---|---|
| Frontend | Next.js 16.5, React 19.3, Tailwind 4.3, shadcn/ui 4, TanStack Query 5, Zod 4 |
| TypeScript | **6.0.3, not 7.1**: the lint tooling (`typescript-eslint`) does not support 7 yet |
| Backend | Python 3.14, FastAPI 0.169, Pydantic 2.14, SQLAlchemy 2.1, Alembic 1.20, psycopg 3.3, Celery 5.7 |
| Data | PostgreSQL 18 with pgvector 1.0, Redis 8 |
| PDF text | `pypdf` (permissive license; PyMuPDF is AGPL) |
| Tests | pytest, Vitest, Playwright |
| Tooling | `uv` (Python), npm, Ruff, ESLint |

Exact versions get locked in lockfiles in Phase 1.

### AI design

**Embeddings:** `intfloat/multilingual-e5-small` (384 dimensions, MIT license, lists Persian among its languages), run locally. To be confirmed with a small quality test in Phase 6.

**Assistant flow:**

1. Embed the question.
2. Retrieve candidate chunks, only from this user, by meaning and by keyword, then merge the two rankings.
3. If nothing passes the relevance threshold, say "I couldn't find this in your library" and **do not call the model**.
4. Send the chunks as sources and stream the answer.
5. Check that every citation points to a chunk that was actually sent, then save it.

**Providers**, chosen by environment variables. **Decided: local Ollama is the only provider built for now**
(model `qwen3.5:4b`, configurable). No paid API is needed.

| Provider | Cost | Status | Citations |
|---|---|---|---|
| Ollama (local) | Free, private | **Built first** | The model writes markers like `[2]`; the server validates them |
| Any OpenAI-compatible API (Gemini, Groq, Mistral, OpenRouter, OpenAI) | Free tiers with limits, or paid | Optional later: one adapter covers all | Same markers |
| Claude API | Paid per use | Optional later | Built in (`search_result` blocks) |

Free tiers change often and some may use your text for training, so check the provider's terms before
sending private notes.

Note for Phase 8: Ollama's default context window is small and must be raised for retrieval.

**An honest limit:** no system can guarantee a language model never states something unsupported. We reduce the risk with the threshold, a sources-only instruction, visible citations, visually marking uncited text, and a test set of questions that have no answer in the library.

### Design system

| Token | Value |
|---|---|
| Background / sidebar surface / card | `#101010` / `#161615` / `#181817` |
| Text / muted text | `#EEEBE3` / `#97948B` |
| Primary button | Warm cream on dark |
| Small accents | Muted gold `#C4AB6E`, olive `#939A6C` |
| Typeface | Geist for Latin text, Vazirmatn for Persian |

v1 is dark only, built on tokens so a light theme can be added later. The interface is fully bilingual
(English and Persian, right-to-left). Motion is limited to short fades and respects "reduce motion".

---

## 3. Database schema

All ids are UUIDs. All timestamps are `timestamptz`.

```
users --< sessions
  |
  +--< items --< attachments
  |      |  \--< item_chunks
  |      |
  |      +--< item_tags >-- tags
  |      +--< collection_items >-- collections
  |      +--< item_links >-- items
  |
  +--< chat_sessions --< chat_messages --< message_citations >-- items
```

| Table | Main columns | Constraints and indexes |
|---|---|---|
| `users` | id, email, password_hash, display_name, settings (jsonb), is_admin, created_at | unique on `lower(email)` |
| `invites` | id, token_hash, email (optional), created_by, expires_at, used_at, used_by | unique `token_hash`; single use |
| `sessions` | id, user_id, token_hash, user_agent, created_at, last_seen_at, expires_at | unique `token_hash` |
| `items` | id, user_id, type, title, description, content, source_url, source_author, metadata (jsonb), is_favorite, processing_status, processing_error, content_hash, last_viewed_at, created_at, updated_at, search_vector | check on `type` and status; indexes on `(user_id, updated_at)`, `(user_id, last_viewed_at)`, favorites; GIN on `search_vector`; trigram on title |
| `tags` | id, user_id, name, created_at | unique `(user_id, lower(name))` |
| `item_tags` | user_id, item_id, tag_id | primary key `(item_id, tag_id)` |
| `collections` | id, user_id, name, description, created_at, updated_at | unique `(user_id, lower(name))` |
| `collection_items` | user_id, collection_id, item_id, added_at | primary key `(collection_id, item_id)` |
| `item_links` | id, user_id, item_a_id, item_b_id, label, created_at | check `item_a_id < item_b_id` (no self-links or mirrored copies); unique pair |
| `attachments` | id, user_id, item_id, storage_key, original_name, mime_type, size_bytes, sha256, page_count, created_at | unique `storage_key` |
| `item_chunks` | id, user_id, item_id, position, page_number, text, embedding `vector(384)`, embedding_model | unique `(item_id, position)`; index on `(user_id, item_id)` |
| `chat_sessions` | id, user_id, title, created_at, updated_at | |
| `chat_messages` | id, user_id, session_id, role, content, status, model, input_tokens, output_tokens, created_at | index `(session_id, created_at)` |
| `message_citations` | id, user_id, message_id, item_id (nullable), ordinal, cited_text, page_number | cited text is cleared when its item is deleted |

### Isolation rules

1. Every user-owned table has `user_id`.
2. Join tables use **composite foreign keys** such as `(user_id, item_id) -> items(user_id, id)`. The database itself then rejects linking one user's item to another user's collection.
3. **Row-level security** as a second wall: the app connects as a non-owner role and sets the current user in each transaction.
4. Another user's record returns `404`, not `403`.

### Notes on the design

- The brief lists an `Embeddings` table. I merge it into `item_chunks`: it is one-to-one, and it avoids a join on every search. A model with a different vector size needs a migration and a re-index job.
- Start with exact vector search filtered by user. It is accurate and fast at this size. Add an HNSW index when measurements show a need.
- Deletes are permanent in v1, with a confirmation dialog. A trash can is a possible later feature.

---

## 4. Folder structures

```
secondbrain/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/            config, security, logging, errors, rate limits
│   │   ├── db/              session, base, row-level security
│   │   ├── models/          SQLAlchemy tables
│   │   ├── modules/         one folder per feature
│   │   │   └── items/       router.py, schemas.py, service.py, repository.py
│   │   │       (also: auth, tags, collections, files, search,
│   │   │        chat, graph, transfer, dashboard)
│   │   ├── providers/       llm/, embeddings/, storage/
│   │   ├── ingestion/       extract, chunk, safe URL fetch
│   │   └── worker/          Celery app and tasks
│   ├── migrations/
│   ├── tests/               unit/, integration/, security/
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (marketing)/          landing
│   │   │   ├── (auth)/               login, register
│   │   │   └── (app)/                dashboard, library, items/[id],
│   │   │                             items/[id]/edit, collections,
│   │   │                             search, graph, assistant, settings
│   │   ├── components/
│   │   │   ├── ui/                   shadcn primitives
│   │   │   └── layout/               navigation, shell
│   │   ├── features/                 items, editor, search, chat, graph ...
│   │   ├── lib/                      api client (generated), utilities
│   │   └── styles/                   design tokens
│   └── tests/
├── e2e/                     Playwright
├── infra/                   Caddyfile, Dockerfiles
├── docs/                    this plan, decision records
├── compose.yaml
├── .env.example
└── README.md
```

---

## 5. API endpoints

Base path `/api/v1`. JSON everywhere except uploads and the chat stream. Lists use cursor pagination. Errors use the standard `application/problem+json` shape.

| Area | Method and path | Purpose |
|---|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout` | Account and session |
| | `GET /auth/me`, `PATCH /auth/me` | Profile and preferences |
| | `POST /auth/password` | Change password, end other sessions |
| | `GET /auth/sessions`, `DELETE /auth/sessions/{id}` | Manage devices |
| | `DELETE /auth/me` | Delete account and all data |
| Invites | `GET, POST /invites`, `DELETE /invites/{id}` | Admin creates and revokes invitations |
| Items | `GET, POST /items` | List with filters; create |
| | `GET, PATCH, DELETE /items/{id}` | Read, edit (including favorite), delete |
| | `POST /items/{id}/view` | Record "recently viewed" |
| | `GET /items/{id}/related` | Similar items |
| Tags | `GET, POST /tags`, `PATCH, DELETE /tags/{id}` | Manage tags |
| Collections | `GET, POST /collections`, `GET, PATCH, DELETE /collections/{id}` | Manage collections |
| | `POST /collections/{id}/items`, `DELETE /collections/{id}/items/{itemId}` | Membership (bulk add) |
| Dashboard | `GET /dashboard` | Counts, recent, favorites, suggestions |
| Files | `POST /files` | Upload, create the item, queue processing |
| | `GET /attachments/{id}/content` | Permission-checked download |
| | `POST /items/{id}/reprocess` | Retry failed processing |
| Search | `GET /search?q=&mode=keyword\|semantic&type=&tag=` | Results with snippet, score, source |
| Graph | `GET /graph` | Nodes and edges, with filters |
| | `POST /links`, `DELETE /links/{id}` | Create and remove connections |
| Assistant | `GET, POST /chats`, `GET, DELETE /chats/{id}` | Conversations |
| | `POST /chats/{id}/messages` | Ask; streams the answer (server-sent events) |
| Transfer | `GET /export?format=json\|markdown` | Download your data as a file or zip |
| | `POST /import` | Import JSON, Markdown, zip |
| System | `GET /health/live`, `/health/ready` | Monitoring |

Item processing status is returned with the item; the interface polls while it is `pending` or `processing`.

---

## 6. Feature dependencies

```
Foundation
   └─ Auth + database
        └─ Items (CRUD, tags)
             ├─ Collections ──┐
             ├─ Dashboard ────┤
             ├─ Keyword search
             ├─ Import / export
             ├─ Manual links ── Graph
             └─ File storage
                  └─ Background processing (text extraction, URL reading)
                       └─ Chunks + embeddings
                            ├─ Semantic search
                            │     └─ AI assistant (RAG + citations)
                            └─ Related suggestions
```

The assistant comes last because it is only as good as retrieval. The graph needs only items and links, so it could move earlier if you want a visual feature sooner.

---

## 7. Milestones

Each phase ends with passing tests, a demo and updated documentation before the next one starts.

| Phase | Delivers | Done when |
|---|---|---|
| 1. Foundation | Repository, Compose stack, design tokens, app shell, **landing page**, CI | One command starts everything; health checks pass |
| 2. Auth and database | Schema, migrations, register/login/logout, account settings | Tests prove one user cannot reach another's data |
| 3. Library | Item CRUD, tags, favorites, library, details, **note editor** | Six types can be created, edited, deleted in the browser; the seventh, files, arrives with uploads in phase 5 |
| 4. Dashboard and collections | Dashboard, quick capture, collections, tag-based suggestions | Items can belong to several collections |
| 5. Search and files | Keyword search, filters, uploads, storage, **import/export** | An export imports into a fresh account without loss of text, tags or collections (attachments included in the zip) |
| 6. Processing and embeddings | Worker, PDF and web page extraction, chunking, embeddings | An uploaded PDF reaches "ready"; bad files fail with a clear message |
| 7. Semantic search | Meaning search, related items | A small test set finds the expected items |
| 8. Assistant | RAG, streaming, citations, chat history | Citations open the right item; unanswerable questions are refused |
| 9. Graph | Interactive graph, connect and disconnect, filters | Stays smooth with 500 items |
| 10. Hardening | Security review, accessibility, performance, deployment, README with screenshots | Deployed and reproducible from the README |

Tests are written inside every phase, not saved for Phase 10.

---

## 8. Technical challenges

| Challenge | Approach |
|---|---|
| PDF text is messy (columns, headers, hyphenation) | Clean-up step; keep page numbers for citations; show extracted text to the user |
| Good chunk boundaries | Split by headings and paragraphs, about 400 tokens with small overlap; adjust using the test set |
| Editing a note must not re-embed on every keystroke | Compare `content_hash`, wait for a pause, then queue |
| A job gets lost or runs twice | Database holds the status; tasks are safe to repeat; a periodic task requeues stuck ones |
| Choosing the relevance threshold | Measure on real questions; keep it configurable |
| Keyword search in several languages | PostgreSQL has no Persian stemmer: use the `simple` configuration plus trigrams, and normalize Persian/Arabic letter variants |
| Right-to-left text | `dir="auto"` on user content; logical CSS properties from the start |
| Large graphs become unreadable | Filters, neighborhood view, node limit |
| Local model and Docker compete for 16 GB | Use a smaller model while developing; Ollama runs outside Docker |
| Scope is large for one portfolio project | Phases stay shippable; after Phase 5 you already have a complete app |

---

## 9. Security risks

| Risk | Protection |
|---|---|
| Reading another user's data | Scoped queries, composite keys, row-level security, two-user tests for every endpoint |
| Password guessing, account discovery | Rate limits per IP and account; identical error messages |
| Session theft | `HttpOnly`, `Secure`, `SameSite=Lax`; expiry; revocation |
| Cross-site request forgery | Origin check on every changing request, plus a CSRF token when signed in |
| XSS through notes, imported files or web pages | Sanitized Markdown, no raw HTML, only `http(s)` links, Content Security Policy |
| SSRF through saved links | Allow only `http(s)` on standard ports; block private, loopback and metadata addresses; connect to the checked address; re-check every redirect; size and time limits |
| Malicious uploads | Check real file type, size and page limits, random storage names, worker time and memory limits |
| Direct file access | No public storage; every download passes a permission check, sent with `nosniff` |
| Zip bombs and path traversal on import | Limit sizes and entry counts; never use archive paths on disk |
| SQL injection | Parameterized queries only |
| **Prompt injection** from a saved page or PDF | Sources are treated as data; the assistant has no tools that change anything; no remote images in answers |
| Strangers using the assistant (your computer or API credit) | Invite-only sign-up, per-user daily limit |
| Private notes leaving your machine | Ollama keeps everything local; any external provider added later must say so in Settings |
| Leaked secrets | `.env` ignored by git, `.env.example` with placeholders, secret scanning in CI |
| Vulnerable dependencies | Lockfiles and automated audits |

---

## 10. Decisions

Made on 2026-12-28.

| # | Question | Decision |
|---|---|---|
| 1 | AI for the assistant | A local Ollama model (`qwen3.5:4b`, chosen to fit ordinary computers). Claude is not used for now |
| 2 | Languages | Both English and Persian, **interface included** |
| 3 | Note editor | Rich text, saved as Markdown |
| 4 | Sign-up | Invite-only |
| 5 | Graph connections | Manual links plus optional dashed "suggested" ones |

The first admin account is created from the command line in Phase 2; there is no public sign-up.

Still open, needed only at Phase 10: where to deploy. A server without a graphics card runs a 14B model
slowly, so the deployed version may need a smaller model or an external provider.
