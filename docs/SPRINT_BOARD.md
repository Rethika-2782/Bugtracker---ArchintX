# Sprint Board — BugTrack

**Project:** BugTrack — Agile Bug Tracking & Management System
**Owner:** Rethika (Software Engineering, Batch 3, Task S1)
**Cadence:** 2 sprints × 1 week · Board tool: Trello / Jira (statuses mirrored below in Markdown so the board travels with the repo)

Board columns: `Backlog → To Do → In Progress → Review → Done`

---

## Sprint 1 — Foundations & Submission (Week 1, Days 1–5)

**Sprint goal:** A reporter can register, log in, and file a bug with screenshot evidence, persisted to the relational schema; all analysis and modelling documents are reviewed.

| ID | Story | Task | Role | Est. | Status |
| :-- | :-- | :-- | :-- | :-- | :-- |
| S1-01 | US-REP-01 | Write SRS, user stories and acceptance criteria | Analyst | 3 | Done |
| S1-02 | — | Draft use case, class and ER diagrams (UML) | Analyst | 3 | Done |
| S1-03 | — | Design relational schema: `users`, `bugs`, `bug_assignments`, `comments`, `activity_logs` | Developer | 3 | Done |
| S1-04 | — | Scaffold Flask app, SQLAlchemy models, MySQL config with SQLite fallback | Developer | 5 | Done |
| S1-05 | US-REP-01 | JWT authentication: register, login, `/me`, password hashing | Developer | 5 | Done |
| S1-06 | — | Role-based access middleware (`reporter` / `developer` / `admin`) | Developer | 3 | Done |
| S1-07 | US-REP-02 | Bug creation REST endpoint with validation and initial `OPEN` status | Developer | 5 | Done |
| S1-08 | US-REP-03 | Screenshot upload, extension validation, `uploads/` serving route | Developer | 3 | Done |
| S1-09 | — | React + Vite scaffold with the ivory/burgundy/gold design system | Developer | 3 | Done |
| S1-10 | US-REP-01 | Login and registration screens wired to the API | Developer | 3 | Done |

**Sprint 1 review (mid-review, Day 3+):** API reachable at `http://localhost:5000`, login works end-to-end, a reporter files a bug and it appears in the database with its first activity-log row.
**Sprint 1 retrospective:** First estimate of upload handling was too small (validation and path normalisation); carried the extra work into Sprint 2 planning rather than the sprint.

---

## Sprint 2 — Orchestration & Assurance (Week 2, Days 6–10)

**Sprint goal:** Complete the `OPEN → IN PROGRESS → RESOLVED → CLOSED` lifecycle with assignment and audit trail, cover it with 10 automated tests, run the suite in CI, and publish the project.

| ID | Story | Task | Role | Est. | Status |
| :-- | :-- | :-- | :-- | :-- | :-- |
| S2-01 | US-ADMIN-03 | Bug assignment endpoint (admin only) + `bug_assignments` audit row | Developer | 3 | Done |
| S2-02 | US-DEV-02 | Status transition `OPEN → IN PROGRESS` restricted to the assignee | Developer | 3 | Done |
| S2-03 | US-DEV-03 | `IN PROGRESS → RESOLVED` with mandatory resolution notes | Developer | 3 | Done |
| S2-04 | US-ADMIN-04 | `RESOLVED → CLOSED` restricted to admin verification | Developer | 2 | Done |
| S2-05 | US-REP-05 | Comment threads on tickets for all authorised roles | Developer | 3 | Done |
| S2-06 | — | Immutable `activity_logs` capture on every mutation | Developer | 3 | Done |
| S2-07 | US-ADMIN-01 | Executive dashboard: totals by status, severity split, recent activity | Developer | 5 | Done |
| S2-08 | US-ADMIN-02 | User management screen with role changes (admin only) | Developer | 3 | Done |
| S2-09 | — | Bug list with status/severity filters and case-insensitive search | Developer | 3 | Done |
| S2-10 | — | 10 Pytest unit tests covering auth, RBAC and the full workflow | QA | 5 | Done |
| S2-11 | — | GitHub Actions CI workflow running the suite on every push/PR | DevOps | 2 | Done |
| S2-12 | — | README with setup, screenshots, API reference and demo script | All | 3 | Done |
| S2-13 | — | Deploy the public demo (React build + REST API on Cloudflare Workers, D1, R2) | DevOps | 5 | Done |

**Sprint 2 review:** All 13 items accepted; 10/10 tests green locally and in CI; live demo deployed and published.
**Sprint 2 retrospective:** Token-expiry handling and screenshot URLs were the two defects found in review — both fixed by making the frontend origin-agnostic (`/api` relative base, relative upload paths).

---

## Definition of Done

- Endpoint implemented and guarded by role checks; returns the documented status codes.
- Corresponding acceptance criterion in `docs/ACCEPTANCE_CRITERIA.md` satisfied.
- Covered by at least one Pytest case where the behaviour is server-side.
- UI wired and usable at 1280 px and 390 px widths.
- Committed with a conventional message and pushed; CI green.

## Board notes

- Velocity: Sprint 1 = 36 points, Sprint 2 = 43 points (1 point ≈ half a day).
- Blocked items: none outstanding.
- All work is complete; the board is kept as a record of the two planned sprints.
