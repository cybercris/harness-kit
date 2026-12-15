/**
 * Groups skills for `list`, the README and `add <category>`.
 * Every skill folder must appear in exactly one category (enforced by tests).
 */
export const CATEGORIES = {
  workflow: ['plan-first', 'verify-before-done', 'rule-from-mistake', 'progress-log', 'task-breakdown', 'context-budget', 'docs-sync'],
  quality: ['debug-systematically', 'write-tests', 'characterization-tests', 'flaky-test-hunter', 'e2e-tests', 'safe-refactor', 'code-review', 'performance-profile', 'error-handling'],
  security: ['security-check', 'secrets-hygiene', 'dependency-audit', 'llm-app-guardrails'],
  git: ['commit-and-pr', 'resolve-merge-conflict', 'git-recovery', 'release-notes', 'protect-main'],
  architecture: ['write-adr', 'api-design', 'database-migration', 'sql-review', 'observability'],
  frontend: ['react-ts-conventions', 'accessibility-audit', 'frontend-performance', 'css-layout-debug'],
  backend: ['node-backend-conventions', 'python-conventions'],
  devops: ['ci-pipeline', 'dockerfile-hardening'],
  ai: ['prompt-engineering', 'llm-evals', 'mcp-server'],
  docs: ['always-make-beautiful-readme'],
  product: ['market-truth-check'],
};

export function categoryOf(skill) {
  return Object.keys(CATEGORIES).find((c) => CATEGORIES[c].includes(skill)) ?? null;
}
