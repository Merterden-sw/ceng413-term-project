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

### 2026-12-12 · Sueda Yaşar · `feature/frontend-core`

- **Tool:** Grok Build and ChatGPT
- **Task:** Initialize the ReqTrack frontend using React, Vite, Tailwind CSS, React Router, Axios and Lucide React.
- **Files:** `frontend/`, `.gitignore`
- **What I changed / checked:** I checked the frontend folder structure, dependency configuration and Git ignore rules. I verified the local development server and production build before committing the changes and merging PR #1.
- **Mistake the AI made:** The initial setup only provided a basic application screen without actual route definitions or API services. These missing parts were identified during the subsequent frontend review.

---

### 2026-12-12 · Sueda Yaşar · `feature/frontend-core`

- **Tool:** GitHub Copilot and ChatGPT
- **Task:** Implement the responsive dashboard, shared application layout, project management, epic management, functional requirements and acceptance criteria screens.
- **Files:** `frontend/src/App.jsx`, `frontend/src/index.css`, `frontend/src/components/`, `frontend/src/layouts/`, `frontend/src/pages/`, `frontend/src/data/`
- **What I changed / checked:** I manually tested project and epic creation, requirement creation and editing, acceptance criteria operations, search, filtering, form validation and data persistence. I verified the production build and lint results before merging PR #2.
- **Mistake the AI made:** Newly created projects disappeared after refreshing the page because the initial implementation did not persist the data. This also prevented newly created projects from being selected when creating an epic. I identified the issue during manual testing and requested a shared data repository with localStorage persistence. I tested the corrected implementation again.

---

### 2026-12-12 · Sueda Yaşar · `feature/frontend-core`

- **Tool:** GitHub Copilot and ChatGPT
- **Task:** Prepare the frontend API service layer according to the backend API documentation.
- **Files:** `frontend/src/services/`, `frontend/src/pages/Requirements.jsx`, `frontend/vite.config.js`
- **What I changed / checked:** I reviewed the API documentation, service endpoints, request bodies, response mappings and error handling. Copilot reported 23 mocked service call checks. I independently ran the production build and lint commands, which completed successfully, and merged PR #4.
- **Mistake the AI made:** The earlier frontend implementation used long generated requirement identifiers instead of the readable requirement keys defined by the backend API. The requirement ID display and search functionality were updated during API preparation.
- **Limitation:** Live backend integration and PostgreSQL integration testing have not yet been completed.

---

### 2026-12-12 · Sueda Yaşar · `feature/frontend-core`

- **Tool:** GitHub Copilot and ChatGPT
- **Task:** Integrate the frontend with the Express backend and PostgreSQL database, replacing mock data and localStorage-based operations with real API requests.
- **Files:** `frontend/src/data/WorkspaceDataProvider.jsx`, `frontend/src/components/`, `frontend/src/pages/`, `frontend/src/index.css`
- **What I changed / checked:** I configured the local backend environment, verified database connectivity and manually completed 15 frontend-backend integration test scenarios. I tested project, epic, requirement and acceptance criteria operations, archiving, restoration, search, filtering, data persistence and dashboard statistics. I also verified the production build, lint and Git diff checks.
- **Mistake the AI made:** The AI attempted to access the frontend at localhost:5173 while the Vite development server was not running. Therefore, it could not complete browser-based integration testing. I started the frontend server manually and verified the integration through the actual user interface and API responses.
- **Limitation:** Requirement verification status depends on the pending test execution API. Concurrent backend requests and production deployment have not yet been tested.

### 2026-12-13 · Sudenur Yanık · `feature/devops-quality`

- **Tool:** ChatGPT (OpenAI)
- **Task:** Configure DevOps and security infrastructure for ReqTrack, including Dockerfiles, Docker Compose, non-root containers, GitHub Actions CI, Gitleaks secret scanning, Trivy vulnerability scanning, health checks, Nginx reverse proxy, and VibeHub deployment.
- **Files:** `backend/Dockerfile`, `backend/.dockerignore`, `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx.conf`, `docker-compose.yml`, `.github/workflows/ci.yml`, `.gitignore`, `README.md`
- **What I changed / checked:** Reviewed and adapted the generated configurations to the existing project structure. Built and ran the backend, frontend and PostgreSQL services with Docker Compose. Verified backend and frontend health checks, API connectivity, non-root container users and image vulnerability scans. Configured GitHub Actions for backend tests, frontend lint/build and secret scanning. Deployed the API and UI services on VibeHub, configured environment variables and health checks, and verified the live application by creating a project, an epic and a requirement. Confirmed that the public API returned the persisted project data.
- **Mistake the AI made:** The initial Nginx reverse proxy configuration used `backend:8080`, which was the Docker Compose service name. VibeHub used the service name `reqtrack-api`, so the proxy target was updated to `reqtrack-api:8080` before deployment. The initial VibeHub health-check paths also used `/healthz` and `/readyz`, which were not implemented by the application. I corrected them to `/health/live` and `/health`.
- **Additional check:** The first VibeHub deployment attempt for the UI returned a `Failed to fetch` message even though the frontend pod was healthy and returned HTTP 200. I inspected the service logs and verified the public application and API separately.
