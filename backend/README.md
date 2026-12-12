# ReqTrack API (backend)

Node.js 22 + Express 5 + PostgreSQL. Stateless: all data lives in PostgreSQL.

## Run locally

```bash
cd backend
npm install
cp .env.example .env          # then edit DATABASE_URL
export $(grep -v '^#' .env | xargs)   # or set the variables any other way
npm run dev                   # http://localhost:8080
```

Tables are created automatically on start (`MIGRATE_ON_START=true`).
To create them by hand: `npm run migrate`.

Quick check:

```bash
curl http://localhost:8080/health
```

## Tests

The tests need a PostgreSQL database that may be emptied at any time:

```bash
createdb reqtrack_test
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/reqtrack_test npm test
```

`tests/unit` holds pure unit tests, `tests/api` calls the real endpoints with Supertest.

## Environment variables

| Name | Default | Meaning |
|---|---|---|
| `PORT` | `8080` | HTTP port (VibeHub services use 8080) |
| `DATABASE_URL` | – | PostgreSQL connection string. If empty, `PGHOST`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGPORT` are used |
| `DATABASE_SSL` | `false` | `true` to connect with SSL |
| `DB_POOL_MAX` | `10` | Max database connections |
| `MIGRATE_ON_START` | `true` | Create/update tables when the server starts |
| `CORS_ORIGIN` | `*` | Browser origins allowed to call the API (comma separated) |

## Folder layout

```
backend/
  migrations/          SQL files, run once each in name order (never edit a merged one)
  src/
    server.js          starts the app (migrations, listen, clean shutdown)
    app.js             builds the Express app and mounts the routers
    config.js          reads environment variables
    db.js              PostgreSQL pool + withTransaction helper
    migrate.js         migration runner
    routes/            one file per resource
    services/          shared helpers (lookups, activity log)
    middleware/        CORS and error handling
    utils/             validation, errors, snake_case -> camelCase
  tests/
    unit/              no database needed
    api/               endpoint tests against a real database
```

## Adding a new resource (for Rubina's part)

1. New tables: add `migrations/002_xxx.sql` (the main tables already exist in `001`).
2. New router in `src/routes/`, copy the style of `requirements.js`.
3. Mount it in `src/app.js` where the comment says.
4. Add tests in `tests/api/`.

API reference: [`../docs/API.md`](../docs/API.md).
