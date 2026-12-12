-- ReqTrack database schema (shared by the whole team).
--
-- Traceability chain from the project brief:
--   project -> epic -> requirement -> test case -> test step -> step result
--
-- Owners:
--   Mert   : projects, epics, requirements, acceptance_criteria, activity_log
--   Rubina : test_cases, requirement_test_cases, test_steps, sprints,
--            sprint_requirements, test_runs, test_step_results
--
-- Statuses that can be derived (test passed/failed, requirement verified/failed/
-- waiting) are NOT stored for requirements: the API computes them from results,
-- so they can never get out of date.
--
-- Never edit this file after it has been merged. Add a new file
-- (002_..., 003_...) for every later change.

CREATE TYPE priority_level AS ENUM ('low', 'medium', 'high', 'critical');

-- ---------------------------------------------------------------- Mert ----

CREATE TABLE projects (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(200) NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  archived_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE epics (
  id           SERIAL PRIMARY KEY,
  project_id   INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title        VARCHAR(200) NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  priority     priority_level NOT NULL DEFAULT 'medium',
  archived_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_epics_project ON epics(project_id);

-- Functional requirements. "number" gives each requirement a readable key
-- inside its project (REQ-1, REQ-2, ...). project_id is copied from the epic
-- so that the key can be unique per project.
CREATE TABLE requirements (
  id           SERIAL PRIMARY KEY,
  project_id   INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  epic_id      INTEGER NOT NULL REFERENCES epics(id) ON DELETE CASCADE,
  number       INTEGER NOT NULL,
  title        VARCHAR(200) NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  priority     priority_level NOT NULL DEFAULT 'medium',
  archived_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, number)
);
CREATE INDEX idx_requirements_epic ON requirements(epic_id);

CREATE TABLE acceptance_criteria (
  id              SERIAL PRIMARY KEY,
  requirement_id  INTEGER NOT NULL REFERENCES requirements(id) ON DELETE CASCADE,
  description     TEXT NOT NULL,
  position        INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_acceptance_criteria_requirement ON acceptance_criteria(requirement_id);

-- History of changes (FR-24). Any API can write here:
--   entity_type: 'project' | 'epic' | 'requirement' | 'test_case' | 'sprint' | 'test_run' ...
--   action:      'created' | 'updated' | 'archived' | 'result_set' ...
CREATE TABLE activity_log (
  id           SERIAL PRIMARY KEY,
  project_id   INTEGER REFERENCES projects(id) ON DELETE CASCADE,
  entity_type  VARCHAR(50) NOT NULL,
  entity_id    INTEGER NOT NULL,
  action       VARCHAR(50) NOT NULL,
  details      JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_activity_log_entity ON activity_log(entity_type, entity_id);
CREATE INDEX idx_activity_log_project ON activity_log(project_id, created_at DESC);

-- -------------------------------------------------------------- Rubina ----

CREATE TABLE test_cases (
  id             SERIAL PRIMARY KEY,
  project_id     INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title          VARCHAR(200) NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  preconditions  TEXT NOT NULL DEFAULT '',
  archived_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_test_cases_project ON test_cases(project_id);

-- A test case can verify several requirements, and a requirement can have
-- several test cases.
CREATE TABLE requirement_test_cases (
  requirement_id  INTEGER NOT NULL REFERENCES requirements(id) ON DELETE CASCADE,
  test_case_id    INTEGER NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (requirement_id, test_case_id)
);
CREATE INDEX idx_requirement_test_cases_test ON requirement_test_cases(test_case_id);

-- Ordered steps of a test case.
CREATE TABLE test_steps (
  id               SERIAL PRIMARY KEY,
  test_case_id     INTEGER NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
  position         INTEGER NOT NULL,
  action           TEXT NOT NULL,
  expected_result  TEXT NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_test_steps_case ON test_steps(test_case_id, position);

CREATE TYPE sprint_status AS ENUM ('planned', 'active', 'completed');

CREATE TABLE sprints (
  id          SERIAL PRIMARY KEY,
  project_id  INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        VARCHAR(200) NOT NULL,
  goal        TEXT NOT NULL DEFAULT '',
  status      sprint_status NOT NULL DEFAULT 'planned',
  start_date  DATE,
  end_date    DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);
CREATE INDEX idx_sprints_project ON sprints(project_id);

CREATE TABLE sprint_requirements (
  sprint_id       INTEGER NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
  requirement_id  INTEGER NOT NULL REFERENCES requirements(id) ON DELETE CASCADE,
  added_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (sprint_id, requirement_id)
);
CREATE INDEX idx_sprint_requirements_requirement ON sprint_requirements(requirement_id);

CREATE TYPE result_status AS ENUM ('not_run', 'passed', 'failed', 'blocked');

-- One execution of a test case (optionally inside a sprint).
-- The latest run of a test case decides whether that test passed or failed.
CREATE TABLE test_runs (
  id            SERIAL PRIMARY KEY,
  test_case_id  INTEGER NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
  sprint_id     INTEGER REFERENCES sprints(id) ON DELETE SET NULL,
  executed_by   VARCHAR(200) NOT NULL DEFAULT '',
  started_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at   TIMESTAMPTZ
);
CREATE INDEX idx_test_runs_case ON test_runs(test_case_id, started_at DESC);
CREATE INDEX idx_test_runs_sprint ON test_runs(sprint_id);

-- Result of one step in one run. evidence_path is for the optional
-- "evidence attachment" feature.
CREATE TABLE test_step_results (
  id             SERIAL PRIMARY KEY,
  test_run_id    INTEGER NOT NULL REFERENCES test_runs(id) ON DELETE CASCADE,
  test_step_id   INTEGER NOT NULL REFERENCES test_steps(id) ON DELETE CASCADE,
  status         result_status NOT NULL DEFAULT 'not_run',
  actual_result  TEXT NOT NULL DEFAULT '',
  evidence_path  TEXT,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (test_run_id, test_step_id)
);
