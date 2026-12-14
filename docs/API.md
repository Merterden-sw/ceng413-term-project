# ReqTrack API

Base URL: `http://localhost:8080` locally, the `reqtrack-api` service on VibeHub.
All bodies are JSON. Field names are camelCase.

## Conventions

**Errors** always look like this:

```json
{ "error": { "message": "Validation failed", "details": ["name is required"] } }
```

| Status | When |
|---|---|
| 400 | Invalid body, invalid id, unknown field, bad filter value |
| 404 | Record or route not found |
| 409 | Parent is archived (e.g. adding an epic to an archived project) |
| 500 | Unexpected server error |

**Archived filter** on list endpoints: `?archived=false` (default, only active),
`?archived=true` (only archived), `?archived=all`.

**Priority** values: `low`, `medium` (default), `high`, `critical`.

**Archiving** never deletes data. Every object has `archivedAt` (`null` = active).

## Health

| Method | Path | Result |
|---|---|---|
| GET | `/health` | `200 {"status":"ok","database":"up"}` or `503` if the database is down |
| GET | `/health/live` | `200` while the process runs |

## Projects (FR-01, FR-02)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/projects` | `?archived=`, `?search=` (name) |
| POST | `/api/projects` | `{ "name": "...", "description": "..." }` → `201` |
| GET | `/api/projects/:id` | |
| PATCH | `/api/projects/:id` | any of `name`, `description` |
| POST | `/api/projects/:id/archive` | |
| POST | `/api/projects/:id/unarchive` | |

```json
{
  "id": 1, "name": "ReqTrack", "description": "",
  "archivedAt": null, "createdAt": "...", "updatedAt": "...",
  "epicCount": 2, "requirementCount": 5
}
```

## Epics (FR-03, FR-04)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/projects/:projectId/epics` | `?archived=`, `?priority=`, `?search=`. Sorted critical → low |
| POST | `/api/projects/:projectId/epics` | `{ "title", "description", "priority" }` → `201`. `409` if project archived |
| GET | `/api/epics/:id` | |
| PATCH | `/api/epics/:id` | any of `title`, `description`, `priority` |
| POST | `/api/epics/:id/archive` | also archives the epic's active requirements |
| POST | `/api/epics/:id/unarchive` | brings back the requirements archived together with it |

```json
{
  "id": 1, "projectId": 1, "title": "Login", "description": "", "priority": "high",
  "archivedAt": null, "createdAt": "...", "updatedAt": "...", "requirementCount": 3
}
```

## Requirements (FR-05 … FR-08)

Each requirement gets a key per project: `REQ-1`, `REQ-2`, …

| Method | Path | Notes |
|---|---|---|
| GET | `/api/projects/:projectId/requirements` | `?epicId=`, `?priority=`, `?search=` (title, description or key), `?archived=` |
| POST | `/api/epics/:epicId/requirements` | `{ "title", "description", "priority" }` → `201`. `409` if epic archived |
| GET | `/api/requirements/:id` | includes `acceptanceCriteria` and `testCases` |
| PATCH | `/api/requirements/:id` | any of `title`, `description`, `priority`, `epicId` (same project only) |
| POST | `/api/requirements/:id/archive` | |
| POST | `/api/requirements/:id/unarchive` | `409` while its epic is archived |
| GET | `/api/requirements/:id/test-cases` | linked test cases (FR-08) |

List item:

```json
{
  "id": 4, "projectId": 1, "epicId": 1, "epicTitle": "Login",
  "number": 4, "key": "REQ-4",
  "title": "User can reset password", "description": "", "priority": "high",
  "archivedAt": null, "createdAt": "...", "updatedAt": "...",
  "acceptanceCriteriaCount": 2, "testCaseCount": 1,
  "status": "waiting_for_tests"
}
```

`GET /api/requirements/:id` adds:

```json
{
  "acceptanceCriteria": [
    { "id": 7, "requirementId": 4, "description": "Link expires after 1 hour", "position": 0, "createdAt": "...", "updatedAt": "..." }
  ],
  "testCases": [
    { "id": 2, "title": "Reset with valid email", "archivedAt": null, "stepCount": 4 }
  ]
}
```

The `status` field is included in requirement list and detail responses. It is
calculated by Rubina's existing execution logic and has one of these values:
`waiting_for_tests`, `failed`, or `verified`. It is updated when test execution
results change.

## Acceptance criteria

| Method | Path | Notes |
|---|---|---|
| GET | `/api/requirements/:requirementId/acceptance-criteria` | ordered by `position` |
| POST | `/api/requirements/:requirementId/acceptance-criteria` | `{ "description", "position"? }` → `201`, goes to the end if no position |
| PATCH | `/api/acceptance-criteria/:id` | any of `description`, `position` |
| DELETE | `/api/acceptance-criteria/:id` | `204` |

## Coming next (Rubina)

## Test Cases & Test Steps

| Method | Path | Notes |
|---|---|---|
| GET | `/api/projects/:projectId/test-cases` | list test cases for a project |
| POST | `/api/projects/:projectId/test-cases` | `{ "title", "description"?, "preconditions"? }` → `201` |
| GET | `/api/test-cases/:id` | returns test case details including `steps` |
| POST | `/api/test-cases/:id/steps` | `{ "action", "expectedResult"?, "position"? }` → `201` |
| POST | `/api/test-cases/:id/requirements` | `{ "requirementId" }` → `201` (same project only) |
| POST | `/api/test-cases/:id/clone` | `{ "title"?, "description"?, "preconditions"? }` → `201` |

## Sprints

Sprint status values: `planned`, `active`, `completed`.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/projects/:projectId/sprints` | list sprints for a project |
| POST | `/api/projects/:projectId/sprints` | `{ "name", "goal"?, "status"?, "startDate"?, "endDate"? }` → `201` |
| PATCH | `/api/sprints/:id` | update `name`, `goal`, `status`, `startDate`, `endDate` |
| GET | `/api/sprints/:id/requirements` | list requirements assigned to the sprint |
| POST | `/api/sprints/:id/requirements` | `{ "requirementId" }` → `201` (same project only) |
| DELETE | `/api/sprints/:id/requirements/:requirementId` | remove requirement from sprint |

## Test Execution

Step result status values: `not_run`, `passed`, `failed`, `blocked`.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/test-cases/:testCaseId/runs` | `{ "sprintId"?, "executedBy"? }` → `201` (initializes step results to `not_run`) |
| GET | `/api/test-runs/:id` | returns run summary, `derived_status` and `step_results` |
| PUT | `/api/test-runs/:id/results` | `{ "results": [{ "testStepId", "status", "actualResult"?, "evidencePath"? }] }` → updates run & derived requirement statuses |
| PUT | `/api/test-runs/:id/steps/:stepId/result` | `{ "status", "actual_result"?, "evidence_path"? }` → updates single step, run & derived requirement statuses |

## Sprint Board & Project History

| Method | Path | Notes |
|---|---|---|
| GET | `/api/sprints/:sprintId/board` | returns sprint requirements grouped by `waiting_for_tests`, `failed` and `verified` (`columns` and `requirements`) |
| GET | `/api/projects/:projectId/history` | `?entity_type=`, `?limit=` → chronological activity log entries |
