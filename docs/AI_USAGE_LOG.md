# AI Usage Log

Course rule: for every AI-assisted task write **which tool**, **what task**,
**what you changed** in its output, and **at least one mistake it made**.
Everyone adds their own entries; newest at the bottom. No keys, passwords or
tokens in prompts, in this file or in the repo.

Template:

```markdown
### YYYY-MM-DD · Name · branch
- **Tool:**
- **Task:**
- **Files:**
- **What I changed / checked:**
- **Mistake the AI made:**
```

---

### 2026-12-12 · Mert · `feature/backend-core`
- **Tool:** Claude (Anthropic, Claude Opus 5.5) in the Claude app
- **Task:** Backend base (Express app, PostgreSQL connection, config from
  environment variables, `/health`), full database schema for the team, and the
  Project, Epic, Requirement and Acceptance Criteria APIs (FR-01 … FR-08) with
  Jest + Supertest tests and `docs/API.md`.
- **Files:** everything under `backend/`, `docs/API.md`
- **What I changed / checked:** _Mert: fill in after reviewing — e.g. what you
  renamed, simplified or tested by hand, and which files you can explain._
- **Mistakes the AI made:**
  1. In the first version of "unarchive epic" it read the epic's `archived_at`
     into JavaScript and compared it back in SQL. JavaScript dates keep
     milliseconds but PostgreSQL keeps microseconds, so the comparison would
     never match and the requirements would stay archived. Fixed by doing the
     comparison inside SQL (`archived_at = (SELECT archived_at FROM epics ...)`).
  2. A test first put several SQL statements in one string and replaced `$1`
     with string replacement instead of real query parameters. It worked but was
     the kind of string-built SQL we should avoid; rewritten as separate
     parameterised queries.
