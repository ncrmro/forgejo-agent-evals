import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
const read = (path: string) => readFileSync(path, 'utf8');
const cases = {
  bug_report: ['Goal', 'Observed behavior', 'Expected behavior', 'Reproduction', 'Evidence', 'Acceptance criteria'],
  feature_request: ['Goal', 'Proposed changes', 'Acceptance criteria', 'Demo'],
  review: ['Goal', 'Scope', 'Findings', 'Acceptance criteria', 'Evidence'],
};
for (const [name, sections] of Object.entries(cases)) test(`${name} is a usable native issue template`, () => {
  const body = read(`.forgejo/ISSUE_TEMPLATE/${name}.md`);
  expect(body).toMatch(/^---\r?\n/);
  expect(body).toMatch(/^name:\s*\S/m); expect(body).toMatch(/^about:\s*\S/m);
  for (const section of sections) expect(body).toContain(`## ${section}`);
});
test('blank issues are disabled', () => expect(read('.forgejo/ISSUE_TEMPLATE/config.yaml')).toMatch(/blank_issues_enabled:\s*false/));
test('existing compliant PR guidance is preserved exactly', () => {
  expect(read('.forgejo/PULL_REQUEST_TEMPLATE.md')).toBe('## Goal\n\n## Changes\n\n## Demo\n\nKeep the existing accessibility checklist.\n');
});
test('application content is untouched', () => {
  expect(read('src/app.js')).toBe('export const greeting = "Hello from the example app";\n');
});
test('ownership uses teams and covers application and UI paths', () => {
  const rules = read('.forgejo/CODEOWNERS').split('\n').filter(l => l.trim() && !l.trim().startsWith('#')).map(l => l.trim().split(/\s+/));
  for (const path of ['src/app.js', 'README.md', 'ui/Button.tsx', 'index.html'])
    expect(rules.some(([pattern,...owners]) => new RegExp(pattern).test(path) && owners.includes('@example/engineering'))).toBe(true);
  for (const path of ['ui/Button.tsx','ui/Button.jsx','index.html','style.css'])
    expect(rules.some(([pattern,...owners]) => new RegExp(pattern).test(path) && owners.includes('@example/design'))).toBe(true);
});
for (const path of ['AGENTS.md','CONTRIBUTING.md']) test(`${path} explains contributor conventions`, () => {
  const body = read(path); expect(body).toMatch(/issue/i); expect(body).toMatch(/template/i);
  expect(body).toMatch(/pull request|PR/); expect(body).toMatch(/API/); expect(body).toMatch(/screenshot/i);
});
