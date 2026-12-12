// Builds the Express app. server.js starts it; the tests import it directly.
const express = require('express');
const cors = require('./middleware/cors');
const { errorHandler, notFoundRoute } = require('./middleware/errorHandler');
const healthRoutes = require('./routes/health');
const projectRoutes = require('./routes/projects');
const { projectEpics, epics } = require('./routes/epics');
const { projectRequirements, epicRequirements, requirements } = require('./routes/requirements');
const { requirementCriteria, criteria } = require('./routes/acceptanceCriteria');

function createApp() {
  const app = express();
  app.disable('x-powered-by'); // don't advertise the framework

  app.use(cors);
  app.use(express.json({ limit: '100kb' }));

  app.use('/health', healthRoutes);

  // Nested routes first, so "/api/projects/:projectId/epics" reaches the epic router.
  app.use('/api/projects/:projectId/epics', projectEpics);
  app.use('/api/projects/:projectId/requirements', projectRequirements);
  app.use('/api/projects', projectRoutes);

  app.use('/api/epics/:epicId/requirements', epicRequirements);
  app.use('/api/epics', epics);

  app.use('/api/requirements/:requirementId/acceptance-criteria', requirementCriteria);
  app.use('/api/requirements', requirements);
  app.use('/api/acceptance-criteria', criteria);

  // Rubina: add test case, test step, sprint, execution, board and history
  // routers here, in the same style.

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
