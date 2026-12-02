# BugTrack — Agile Bug Tracking & Operations Management System

**Internship report — Batch 3, Software Engineering (Task S1)**
**Author:** Rethika
**Submission date:** 2 December 2026

| | |
| :-- | :-- |
| **Live demo** | https://bugtrack-ab9lyz.freebuff.site |
| **Source code** | https://github.com/Rethika-2782/Bugtracker---ArchintX |
| **Stack** | React 18 + Vite + Tailwind CSS · Python 3.11 Flask REST API · MySQL 8 (SQLite fallback) · JWT · Pytest · GitHub Actions |
| **Deployed on** | Cloudflare Workers + D1 (SQL) + R2 (file storage) |

---

## 1. Abstract

BugTrack is a defect-tracking web application built as an individual Agile mini-project. It covers the defect lifecycle that a small engineering team actually uses — a reporter files a bug with evidence, an admin assigns it, a developer works on it and marks it resolved with notes, and the admin verifies and closes it — behind a strict role-based access model. Every mutation is written to an immutable activity log, so each ticket carries its own audit trail.

The project is delivered as a Python Flask REST API over a relational schema, a React single-page frontend, 10 automated Pytest cases, a GitHub Actions pipeline that runs those tests on every push, and a public live demo. Because the public host cannot run Python or MySQL, the identical REST contract was also implemented for Cloudflare Workers on D1 (SQL) and R2 (object storage); the React build is served from the same origin, so the frontend has no environment-specific URLs.

---

## 2. Problem statement and objectives

Small teams that track defects in spreadsheets and chat threads lose three things: accountability (who changed what), evidence (the screenshot that shows the crash), and permission boundaries (anyone can "fix" anything). BugTrack addresses these directly.

**Objectives**

1. **Enforce the Agile lifecycle.** `OPEN → IN PROGRESS → RESOLVED → CLOSED`, with no way to skip a stage.
2. **Real role-based access control.** Reporter, Developer and Admin capabilities are separated on the server, not only hidden in the UI.
3. **Evidence-driven reporting.** Severity, category, description and a screenshot travel with every ticket.
4. **Traceability.** Comments and every status/assignment change are stored with author and timestamp.
5. **Verifiable quality.** At least 10 automated tests and continuous integration on every push.

---

## 3. Agile process

The work was planned as **two one-week sprints**, tracked on a board with the columns `Backlog → To Do → In Progress → Review → Done`. The full board, with story IDs, estimates and status, is committed at [`docs/SPRINT_BOARD.md`](../docs/SPRINT_BOARD.md).

| Sprint | Goal | Points | Outcome |
| :-- | :-- | :-- | :-- |
| **Sprint 1** — Foundations | Requirements, UML, schema, JWT auth, bug reporting with screenshot upload, React shell | 36 | Accepted at mid-review: a reporter files a bug end to end |
| **Sprint 2** — Orchestration & assurance | Assignment, status transitions, comments, activity log, dashboard, user management, 10 tests, CI, deployment | 43 | All 14 items accepted (13 planned + the deployment demo) |

**Retrospective highlights.** Sprint 1 underestimated file-upload handling (validation plus path normalisation); the overrun was carried into planning rather than hidden. Sprint 2 review found two real defects — expired-token handling and hard-coded screenshot URLs — both fixed by making the frontend origin-agnostic.

**Commit history.** The repository carries 14 meaningful commits, one per coherent slice (`docs:`, `feat(auth):`, `feat(api):`, `test:`, `ci:`, `feat(frontend):`, `feat(deploy):`), so the build order is readable.

---

## 4. Requirements

The full SRS, user stories and acceptance criteria are committed in `docs/` (`SRS.md`, `USER_STORIES.md`, `ACCEPTANCE_CRITERIA.md`). Each acceptance criterion is phrased so it maps one-to-one onto a test or a verified manual check.

**Functional requirements (summary)**

| ID | Requirement |
| :-- | :-- |
| FR-01 | JWT authentication; passwords stored as salted hashes |
| FR-02 | Bug creation with title, category, severity, description, optional screenshot; initial status `OPEN` |
| FR-03 | Admin-only assignment to a developer, recorded in `bug_assignments` |
| FR-04 | Assignee moves `OPEN → IN PROGRESS`; resolution requires notes (`IN PROGRESS → RESOLVED`) |
| FR-05 | Admin-only verification to `CLOSED` |
| FR-06 | Comments on tickets by every role that can see the ticket |
| FR-07 | Immutable activity log for every status and assignment change |
| FR-08 | Dashboard: totals by status, severity split, recent activity |
| FR-09 | Admin user management: role changes between reporter/developer/admin |
| FR-10 | Bug list with status and severity filters and case-insensitive search |

**Non-functional requirements.** Passwords are never returned by the API; every mutation is authorised server-side; responses are JSON with meaningful HTTP status codes (200/201/400/401/403/404/409); the UI is responsive at 390 px and 1280 px; no credential or API key is committed.

---

## 5. Design

### 5.1 Architecture

```
React SPA (Vite build)  ──/api/*──►  Flask REST API  ──SQLAlchemy──►  MySQL 8 (SQLite fallback)
        │                                   │
        │                                   └── /api/bugs/uploads/<file> ──► uploads/
        │
        └── (public demo) Cloudflare Worker  ──►  D1 (SQL) + R2 (screenshots)
```

One frontend build serves both targets because the API base is the relative path `/api` and the Vite dev server proxies it to `localhost:5000`; the deployed Worker serves the API and the static build from one origin.

### 5.2 UML and data model

Committed diagrams (Mermaid source, renders on GitHub):

- [`docs/USE_CASE.md`](../docs/USE_CASE.md) — three actors, eleven use cases.
- [`docs/CLASS_DIAGRAM.md`](../docs/CLASS_DIAGRAM.md) — `User`, `Bug`, `BugAssignment`, `Comment`, `ActivityLog` with methods and multiplicities.
- [`docs/ER_DIAGRAM.md`](../docs/ER_DIAGRAM.md) — keys and relationships.

**Tables.** `users` (PK `user_id`, unique `email`, `role`), `bugs` (FK `reporter_id`, nullable FK `assigned_developer_id`, `screenshot_path`), `bug_assignments` (`bug_id`, `developer_id`, `assigned_by`, `assigned_at`), `comments` (`bug_id`, `user_id`), `activity_logs` (`bug_id`, `user_id`, `action`, `old_value`, `new_value`).

### 5.3 Role-based access matrix

| Capability | Reporter | Developer | Admin |
| :-- | :-: | :-: | :-: |
| Register / log in | ✓ | ✓ | ✓ |
| File a bug with screenshot | ✓ | ✓ | ✓ |
| View all bugs | own only | assigned + all | all |
| Assign a bug | ✗ | ✗ | ✓ |
| `OPEN → IN PROGRESS` | ✗ | ✓ (assignee) | ✗ |
| `IN PROGRESS → RESOLVED` + notes | ✗ | ✓ (assignee) | ✗ |
| `RESOLVED → CLOSED` | ✗ | ✗ | ✓ |
| Comment on a ticket | ✓ | ✓ | ✓ |
| Change user roles | ✗ | ✗ | ✓ |

Enforcement lives in a `role_required` decorator and per-object ownership checks on the API; the React router mirrors the same rules for navigation only.

### 5.4 State machine

```
OPEN ──(assignee starts)──► IN PROGRESS ──(fix + resolution notes)──► RESOLVED ──(admin verifies)──► CLOSED
  ▲                                │                                        │
  └──────── invalid transitions rejected with 400/403 ─────────────────────┘
```

A transition is accepted only from the expected current status and only by the permitted role; anything else returns `403 Forbidden` and leaves the record untouched.

---

## 6. Implementation

### 6.1 REST API

| Method | Path | Role | Purpose |
| :-- | :-- | :-- | :-- |
| GET | `/api/health` | public | Service health |
| POST | `/api/auth/register` | public | Create account (201; 409 on duplicate email) |
| POST | `/api/auth/login` | public | JWT + profile (401 on bad credentials) |
| GET | `/api/users/profile` | any auth | Current user |
| GET | `/api/users` | admin | List staff |
| PUT | `/api/users/:id/role` | admin | Change role |
| GET | `/api/bugs` | any auth | List with `status`, `severity`, `search` filters |
| POST | `/api/bugs` | any auth | Create (multipart or JSON) |
| GET | `/api/bugs/:id` | any auth | Detail + history + comments |
| PUT | `/api/bugs/:id` | admin | Edit fields |
| POST | `/api/bugs/:id/assign` | admin | Assign to developer |
| POST | `/api/bugs/:id/status` | role-dependent | Workflow transition |
| POST | `/api/bugs/:id/comments` | any auth | Add a comment |
| DELETE | `/api/bugs/:id` | admin | Delete |
| GET | `/api/dashboard/stats` | any auth | Counts, severity split, recent activity |
| GET | `/api/bugs/uploads/:file` | public | Serve screenshot evidence |

All endpoints answer JSON; the frontend never parses HTML for errors and renders a readable message for each failure path (duplicate email, wrong password, forbidden action, expired session).

### 6.2 Security decisions

- JWT signed with a key from the environment; tokens expire and the frontend drops a 401 session back to the login screen.
- Passwords are salted PBKDF2-SHA256 hashes — never stored or returned in plain text.
- Uploads are validated by extension and served under a generated filename from a dedicated route; the path is never echoed into the database as an absolute URL.
- Every state-changing endpoint re-checks the caller's role and ownership; the UI restriction is convenience, not the boundary.
- No secrets are committed: `.env` is ignored, and the deployment reads its signing key from the platform secret/D1 record.

### 6.3 Frontend

React 18 with Vite, React Router and Tailwind CSS. Pages: login/register, dashboard (status counters, severity split, recent activity), bug list with filters and search, bug detail (evidence, comment thread, history, workflow actions), report-bug form, and user management. The visual system is deliberately restrained — warm ivory, deep burgundy, charcoal and antique gold — so long ticket lists stay readable. Mockups and screenshots are in [`screenshots/`](screenshots/).

---

## 7. Testing and quality

**Automated tests — 10/10 passing** (`cd backend && python -m pytest tests/test_api.py -v`):

1. Successful registration — 201 and a usable token
2. Duplicate email rejected — 409
3. Successful JWT login — 200 with profile
4. Invalid credentials rejected — 401
5. Bug creation — `OPEN`, first activity-log row written
6. Bug listing with filters/search
7. Admin assigns a bug to a developer; non-admin gets 403
8. Reporter cannot change status — 403
9. Full workflow `OPEN → IN PROGRESS → RESOLVED → CLOSED` including mandatory resolution notes
10. Comment creation and linkage to the ticket

**CI.** `.github/workflows/tests.yml` runs on every push and pull request to `main`: Python 3.11, cached pip, installs `backend/requirements.txt`, executes the suite with isolated fixtures. A red test blocks the pipeline.

**Supplementary verification.** The public deployment was checked beyond the unit suite: health endpoint, static build (HTML/JS/CSS content types), SPA deep-link routing, all three seeded logins, wrong-password 401, anonymous 401, seeded data, dashboard stats, ticket history, reporter 403 on a role change, and a multipart screenshot upload round-trip (201 → file served as `image/png` → delete → 404).

---

## 8. Results and demo

**Live demo:** https://bugtrack-ab9lyz.freebuff.site — published and reachable; the React build and the API are served from the same origin.

| Role | Email | Password |
| :-- | :-- | :-- |
| Admin | `admin@bugtrack.com` | `Admin@123` |
| Developer | `dev@bugtrack.com` | `Dev@123` |
| Reporter | `reporter@bugtrack.com` | `Reporter@123` |

A short walkthrough: sign in as the reporter → file a bug with a screenshot → sign in as admin → assign it to the developer → sign in as the developer → start work, resolve with notes → back as admin → verify and close, and watch the dashboard counters and the ticket history update at each step.

**Demo video:** [`demo/bugtrack-demo.mp4`](demo/bugtrack-demo.mp4) (2–3 minutes, recorded against the live site; the narration script is in section 10 of the README).

---

## 9. Limitations and future work

- **Scope kept honest.** Single team, no multi-tenancy; no email notifications or SLA timers yet.
- **Deployment is a port, not the original server.** The public demo runs the same REST contract on Cloudflare Workers/D1 because the host cannot run Python or MySQL. The Flask + MySQL implementation remains the primary codebase in `backend/` and is what the tests and CI exercise.
- **Attachments** are images only, capped at 16 MB.
- **Next steps:** email/Slack notification on assignment and resolution, sprint and label fields on tickets, attachment versioning, and pagination for large ticket volumes.

---

## 10. Task compliance

| Task requirement (S1) | Where it is delivered |
| :-- | :-- |
| Requirements document with user stories and acceptance criteria | `docs/SRS.md`, `docs/USER_STORIES.md`, `docs/ACCEPTANCE_CRITERIA.md` |
| Sprint board, 2 one-week sprints planned | `docs/SPRINT_BOARD.md` (board columns, estimates, reviews, retros) |
| UML: use case, class, ER diagram | `docs/USE_CASE.md`, `docs/CLASS_DIAGRAM.md`, `docs/ER_DIAGRAM.md` |
| REST API with role-based access (reporter, developer, admin) | `backend/app/routes/*`, matrix in §5.3 |
| At least 10 unit tests | `backend/tests/test_api.py` — 10 tests, all passing |
| CI workflow running tests on each push | `.github/workflows/tests.yml` |
| README | `README.md` — setup, screenshots, API reference, demo script |
| Git and GitHub, ≥10 meaningful commits, no passwords/keys | 14 commits at github.com/Rethika-2782/Bugtracker---ArchintX; `.env` and build output ignored |
| 2–3 minute demo video | `demo/bugtrack-demo.mp4` |
| Live link (web/software submission) | https://bugtrack-ab9lyz.freebuff.site |
