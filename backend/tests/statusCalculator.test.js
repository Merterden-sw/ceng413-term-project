const {
  deriveTestRunStatus,
  deriveRequirementStatus,
} = require('../../src/services/statusCalculator');

describe('deriveTestRunStatus', () => {
  test('returns failed if any step failed (even when blocked or passed steps exist)', () => {
    expect(
      deriveTestRunStatus([
        { status: 'passed' },
        { status: 'blocked' },
        { status: 'failed' },
        { status: 'not_run' },
      ])
    ).toBe('failed');
  });

  test('returns passed when all steps passed', () => {
    expect(
      deriveTestRunStatus([{ status: 'passed' }, { status: 'passed' }])
    ).toBe('passed');
  });

  test('returns not_run when empty or all steps are not_run', () => {
    expect(deriveTestRunStatus([])).toBe('not_run');
    expect(deriveTestRunStatus(null)).toBe('not_run');
    expect(
      deriveTestRunStatus([{ status: 'not_run' }, { status: 'not_run' }])
    ).toBe('not_run');
  });

  test('returns in_progress when partially run or blocked with no failures', () => {
    expect(
      deriveTestRunStatus([{ status: 'passed' }, { status: 'not_run' }])
    ).toBe('in_progress');
    expect(
      deriveTestRunStatus([{ status: 'blocked' }, { status: 'not_run' }])
    ).toBe('in_progress');
  });
});

describe('deriveRequirementStatus', () => {
  test('returns verified when all linked test cases passed', () => {
    expect(deriveRequirementStatus(['passed', 'passed'])).toBe('verified');
  });

  test('returns failed when any linked test case failed', () => {
    expect(
      deriveRequirementStatus(['passed', 'failed', 'not_run'])
    ).toBe('failed');
  });

  test('returns waiting_for_tests when no tests or incomplete/unrun tests exist', () => {
    expect(deriveRequirementStatus([])).toBe('waiting_for_tests');
    expect(deriveRequirementStatus(null)).toBe('waiting_for_tests');
    expect(deriveRequirementStatus(['passed', 'not_run'])).toBe('waiting_for_tests');
    expect(deriveRequirementStatus(['passed', 'in_progress'])).toBe('waiting_for_tests');
  });
});