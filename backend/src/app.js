// Builds the Express app. server.js starts it; the tests import it directly.
const { testCaseRuns, testRuns } = require('./routes/executions');
const { sprintBoard } = require('./routes/board');
const { projectHistory } = require('./routes/history');
const { projectSprints, sprints } = require('./routes/sprints');
const express = require('express');
const cors = require('./middleware/cors');
const { errorHandler, notFoundRoute } = require('./middleware/errorHandler');
const healthRoutes = require('./routes/health');
const projectRoutes = require('./routes/projects');
const { projectEpics, epics } = require('./routes/epics');
const { projectRequirements, epicRequirements, requirements } = require('./routes/requirements');
const { requirementCriteria, criteria } = require('./routes/acceptanceCriteria');
const { projectTestCases, requirementTestCases, testCases } = require('./routes/testCases');

function createApp() {
  const app = express();
  app.disable('x-powered-by'); // don't advertise the framework

  app.use(cors);
  app.use(express.json({ limit: '100kb' }));

  app.use('/health', healthRoutes);

  app.use('/api/projects/:projectId/sprints', projectSprints);
  app.use('/api/sprints', sprints);

  app.use('/api/projects/:projectId/history', projectHistory);
  app.use('/api/test-cases/:testCaseId/runs', testCaseRuns);
  app.use('/api/test-runs', testRuns);
  app.use('/api/sprints/:sprintId/board', sprintBoard);

  // Nested routes first, so "/api/projects/:projectId/epics" reaches the epic router.
  app.use('/api/projects/:projectId/epics', projectEpics);
  app.use('/api/projects/:projectId/requirements', projectRequirements);
  app.use('/api/projects/:projectId/test-cases', projectTestCases);
  app.use('/api/projects', projectRoutes);

  app.use('/api/epics/:epicId/requirements', epicRequirements);
  app.use('/api/epics', epics);

  app.use('/api/requirements/:requirementId/acceptance-criteria', requirementCriteria);
  app.use('/api/requirements/:requirementId/test-cases', requirementTestCases);
  app.use('/api/requirements', requirements);
  app.use('/api/acceptance-criteria', criteria);

  app.use('/api/test-cases', testCases);

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };