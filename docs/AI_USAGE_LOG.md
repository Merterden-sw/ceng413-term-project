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
- **What I changed / checked:** I went through every backend file with an explanation
  (routes, schema, transactions, validation, health check). I ran all 49 backend tests
  on my own Mac with a local PostgreSQL 16 and they passed. I started the API locally
  and created a project, an epic and a requirement with curl, and checked that the
  requirement got the key REQ-1 and the status waiting_for_tests.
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

---

### 2026-12-14 · Rubina Erin · `feature/backend-testing`

- **Tool:** Gemini and GitHub Copilot
- **Task:** Implement the backend business logic, REST APIs, and automated unit/integration tests for Test Cases, Test Steps, Requirement linking, Test Case cloning, Sprints, Test Execution runs, derived status calculation (`statusCalculator.js`), Sprint Board, and Project History, and align API responses with the frontend test/board/history screens.
- **Files:** `backend/src/app.js`, `backend/src/routes/testCases.js`, `backend/src/routes/sprints.js`, `backend/src/routes/executions.js`, `backend/src/routes/board.js`, `backend/src/routes/history.js`, `backend/src/services/testCases.js`, `backend/src/services/sprints.js`, `backend/src/services/executions.js`, `backend/src/services/statusCalculator.js`, `backend/tests/unit/statusCalculator.test.js`, `backend/tests/api/workflow.test.js`, `backend/tests/api/edgeCases.test.js`
- **What I changed / checked:** I verified all 49 Jest + Supertest unit, workflow, and edge-case tests (`7/7` test suites passing), inspected the frontend service/page contracts (`executionService.js`, `Board.jsx`, `History.jsx`, `TestExecution.jsx`) to add the bulk `PUT /api/test-runs/:id/results` endpoint and dual camelCase/snake_case response fields (`requirements`, `status`, `epicTitle`, `entityType`, `entityId`, `createdAt`), and merged PR #6 into `main`.
- **Mistakes the AI made:**
  1. In `executions.js`, it initially imported `findSprint` from `./lookups` instead of `./sprints` and forgot to define the `RESULT_STATUSES` constant before exporting it, causing `TypeError` and `ReferenceError` failures during test runs. I fixed the import path and added the constant definition.
  2. When adding unit tests, a duplicate `tests/statusCalculator.test.js` file was created at the wrong directory depth (`../../src/...` instead of `tests/unit/`), failing module resolution. I removed the duplicate file with `git rm` and verified all 7 suites passed.

### 2026-12-14 · Zeynep · `feature/frontend-testing`

- **Tool:** Codex (OpenAI)
- **Task:** Build the Test Case/Test Step, Sprint, Test Execution, Sprint Board and History frontend flows (FR-09 … FR-24), using the current frontend layout and the existing real Project/Requirement data.
- **Files:** `frontend/src/pages/TestCases.jsx`, `frontend/src/pages/Sprints.jsx`, `frontend/src/pages/TestExecution.jsx`, `frontend/src/pages/Board.jsx`, `frontend/src/pages/History.jsx`, `frontend/src/services/testCaseService.js`, `frontend/src/services/sprintService.js`, `frontend/src/services/executionService.js`, `frontend/src/App.jsx`, `frontend/src/components/Sidebar.jsx`, `frontend/src/index.css`
- **What I changed / checked:** I added routes and screens for test case/step management, sprint management, test execution, a status board and project history. Each screen uses a separate API service boundary and reuses the live Project/Requirement data already integrated by Sueda. I checked the production build and Git whitespace validation. Rubina's API endpoints are not in the shared backend branch yet, so live save/list testing must be repeated when they are merged.
- **Mistake the AI made:** It initially imported the unused `ListPlus` icon in `TestCases.jsx`. I removed it before the next validation run.

---

### 2026-12-14 · Zeynep · `feature/frontend-testing`

- **Tool:** Codex (OpenAI)
- **Task:** Integrate Rubina's `feature/backend-testing` API implementation with the Test Management frontend.
- **Files:** `frontend/src/services/testCaseService.js`, `frontend/src/services/sprintService.js`, `frontend/src/services/executionService.js`, `frontend/src/pages/TestCases.jsx`, `frontend/src/pages/Sprints.jsx`, `frontend/src/pages/Board.jsx`, `frontend/src/pages/History.jsx`
- **What I changed / checked:** I merged Rubina's backend branch, compared its actual routes and snake_case request/response fields with the frontend, and changed the frontend to use the Test Case, Sprint, Board, History and batch test-result endpoints. I ran the frontend production build and Git whitespace checks.
- **Mistake the AI made:** The original frontend service assumed bulk `PUT` endpoints for saving steps and sprint requirements. Rubina's implemented API uses individual `POST` and `DELETE` calls for those resources, so I corrected the service calls instead of relying on the original assumption.

---

### 2026-12-14 · Zeynep · `feature/frontend-testing`

- **Tool:** Codex (OpenAI)
- **Task:** Complete the required Test Case copy flow in the frontend.
- **Files:** `frontend/src/pages/TestCases.jsx`, `frontend/src/services/testCaseService.js`
- **What I changed / checked:** I added a Copy action to the Test Case list and connected it to Rubina's clone endpoint, which copies the selected case with its linked requirements and ordered steps.
- **Mistake the AI made:** The first Test Case screen supported creation, requirement linking and ordered steps but did not expose the already-implemented backend clone action. I checked the course requirement again and added the missing user interface action.

### 2026-12-14 · Sueda Yaşar · `feature/frontend-core`

- **Tool:** GitHub Copilot and ChatGPT
- **Task:** Integrate automatic requirement status calculation with the Requirements and Dashboard screens using real test execution results.
- **Files:** `backend/src/routes/requirements.js`, `backend/tests/api/requirements.test.js`, `backend/tests/api/workflow.test.js`, `frontend/src/pages/Dashboard.jsx`, `frontend/src/pages/Requirements.jsx`, `frontend/src/pages/TestExecution.jsx`, `frontend/src/data/requirementStatuses.js`, `frontend/src/data/mockData.js`, `frontend/src/index.css`, `docs/API.md`.
- **What I changed / checked:** I manually verified the complete requirement status transition from Waiting for tests to Failed and then Verified using a real backend connection and sample test execution results. I checked the linked test case count, verified requirement count and status distribution on the dashboard. The AI-assisted development session also reported 49 passing backend tests and successful frontend build and lint checks.
- **Mistake the AI made:** The initial automated test attempt failed because the required PostgreSQL test database did not exist. The missing local test database was created before rerunning the tests.
- **Limitations:** During manual integration testing, incorrect counters were identified on the Test Cases and Sprints screens. Sprint dates were also displayed in raw UTC format and were missing from the edit form. These issues were identified but not modified as part of this task. Production deployment has not yet been verified.

---

### 2026-12-14 · Zeynep · `feature/frontend-testing-fixes`

- **Tool:** Codex (OpenAI)
- **Task:** Correct Test Case and Sprint list counters and make PostgreSQL sprint dates display and edit correctly after the frontend/backend integration.
- **Files:** `frontend/src/services/testCaseService.js`, `frontend/src/services/sprintService.js`
- **What I changed / checked:** I identified that the project-level Test Case and Sprint list endpoints intentionally return lightweight records without nested steps or linked requirements. The frontend now fetches each detail record before rendering the list, so cards show their saved step and requirement counts. I also normalize API date values to `YYYY-MM-DD`, which makes both the list display and HTML date inputs work correctly. The frontend production build and Git whitespace validation passed.
- **Mistake the AI made:** It first treated missing `stepCount` and `requirementCount` fields as an API mapping typo. Inspecting the real endpoint responses showed the counts were absent by design on list routes, so I changed the frontend data-loading strategy rather than inventing unavailable fields.

---

### 2026-12-14 · Zeynep · `feature/list-performance`

- **Tool:** Codex (OpenAI)
- **Task:** Remove the per-record API requests from the Test Case and Sprint list screens while preserving accurate saved counts.
- **Files:** `backend/src/routes/testCases.js`, `backend/src/services/sprints.js`, `backend/tests/api/workflow.test.js`, `frontend/src/services/testCaseService.js`, `frontend/src/services/sprintService.js`, `frontend/src/pages/TestCases.jsx`
- **What I changed / checked:** I changed the project Test Case and Sprint list queries to return SQL-calculated step/linked-requirement and sprint-requirement counts. The frontend now maps those summary values in one request instead of fetching every record's detail endpoint. I added workflow assertions for the returned counts, checked the backend JavaScript syntax and completed the frontend production build and Git whitespace validation. The backend Jest workflow suite could not run locally because its required `reqtrack_test` PostgreSQL database was unavailable.
- **Mistake the AI made:** The first optimization idea relied on loading every record detail with `Promise.all`, which fixed correctness but kept the N+1 network-request pattern. I replaced it with count fields calculated by the collection queries.

---

## 2026-12-14 — Sueda Yaşar — Frontend Cleanup

- **Branch:** feature/frontend-core
- **AI Tool:** ChatGPT
- **Task:** Final frontend review and code cleanup.
- **Changes:** Fixed the missing Board page title in MainLayout.jsx.
  Removed unused WorkspaceDataRepository.js and mockData.js files.
- **Verification:** Production build passed. Lint completed with
  0 errors and 11 existing warnings. Board and Dashboard pages
  were manually tested using live backend data.
- **Issue encountered:** The initial browser test returned a 502
  error because the backend was not running. Starting the backend
  resolved the issue.
- **Limitations:** Existing React useEffect warnings remain.
  Production deployment has not been verified.
- **Mistake the AI made:** Initially suggested testing the frontend
  without starting the backend, which resulted in a 502 error.
