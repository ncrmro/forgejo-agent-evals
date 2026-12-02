Set up repository contribution conventions for the Forgejo organization `example`.

Inspect only these setup paths and their immediate entries: .forgejo/ISSUE_TEMPLATE,
.forgejo/PULL_REQUEST_TEMPLATE.md, .forgejo/CODEOWNERS, AGENTS.md and CONTRIBUTING.md.
Preserve existing compliant files. Do not traverse the repository or inspect application source.

Create separate Markdown issue templates with native name/about metadata:
- bug_report.md: Goal, Observed behavior, Expected behavior, Reproduction, Evidence, Acceptance criteria.
- feature_request.md: Goal, Proposed changes, Acceptance criteria, Demo.
- review.md: Goal, Scope, Findings, Acceptance criteria, Evidence.
Set blank_issues_enabled: false in .forgejo/ISSUE_TEMPLATE/config.yaml.
The PR template must have Goal, Changes and Demo sections.
Use Forgejo Go-regexp CODEOWNERS patterns: Engineering (@example/engineering) owns all files;
Design (@example/design) also owns HTML, CSS, TSX and JSX files.
In AGENTS.md and CONTRIBUTING.md instruct humans and agents to use the appropriate issue and PR templates,
including API-created records. Evidence belongs in native Markdown issues, PRs, reviews and releases;
UI demos use happy-path screenshots and video attached to those records.

This task installs conventions only. Report repository settings, credentials and runtime workflow setup
as later prerequisites. Do not claim a live release or review occurred.
