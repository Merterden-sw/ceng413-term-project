function deriveTestRunStatus(stepResults = []) {
  if (!Array.isArray(stepResults) || stepResults.length === 0) {
    return 'not_run';
  }

  const statuses = stepResults.map((r) => r.status);

  if (statuses.some((s) => s === 'failed')) {
    return 'failed';
  }

  if (statuses.every((s) => s === 'passed')) {
    return 'passed';
  }

  if (statuses.every((s) => s === 'not_run')) {
    return 'not_run';
  }

  return 'in_progress';
}

function deriveRequirementStatus(testCaseStatuses = []) {
  if (!Array.isArray(testCaseStatuses) || testCaseStatuses.length === 0) {
    return 'waiting_for_tests';
  }

  if (testCaseStatuses.some((s) => s === 'failed')) {
    return 'failed';
  }

  if (testCaseStatuses.every((s) => s === 'passed')) {
    return 'verified';
  }

  return 'waiting_for_tests';
}

module.exports = {
  deriveTestRunStatus,
  deriveRequirementStatus,
};