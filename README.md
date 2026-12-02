# BUGTRACK – Agile Bug Tracking & Operations Management System

> **A Premium Agile Bug Tracking & Quality Operations System**  
> *Developed as an Individual Software Engineering Internship Project.*

**Live demo:** https://bugtrack-ab9lyz.freebuff.site  
**Repository:** https://github.com/Rethika-2782/Bugtracker---ArchintX  
**Screenshots:** [`docs/screenshots/`](docs/screenshots) · **Sprint board:** [`docs/SPRINT_BOARD.md`](docs/SPRINT_BOARD.md) · **Submission report & demo video:** [`Rethika - BugTracker/`](Rethika%20-%20BugTracker)

---

## 1. Project Overview & Objectives

**BugTrack** is a full-stack, responsive, and robust defect tracking platform designed specifically for Agile engineering teams. Inspired by private operations centers with an old-money aesthetic—featuring warm ivory (`#F5F0E6`), deep burgundy (`#641E2B`), charcoal black (`#202020`), and muted antique gold (`#B69A62`) accents—BugTrack delivers an uncluttered, authoritative experience without the noise of generic SaaS templates.

### Primary Objectives:
1. **Strict Agile Workflow Enforcement**: Ensure defects reliably progress through:
   $$\text{OPEN} \longrightarrow \text{IN PROGRESS} \longrightarrow \text{RESOLVED} \longrightarrow \text{CLOSED}$$
2. **True Role-Based Access Control (RBAC)**: Backend-guarded boundaries across **Reporter**, **Developer**, and **Admin**.
3. **Database-Driven Traceability**: Persistent relational schema in MySQL with real-time analytics, comments, and immutable activity auditing.
4. **Production Reliability**: High-coverage automated Pytest test suite with continuous integration via GitHub Actions.

---

## 2. Technologies Used

- **Frontend**:
  - React.js (v18)
  - Vite (v5)
  - Tailwind CSS (v3 with custom luxury palette)
  - React Router DOM (v6)
  - Lucide React (Icons)
- **Backend**:
  - Python (v3.11+)
  - Flask (v3.0+)
  - Flask-SQLAlchemy (v3.1+)
  - PyMySQL & Cryptography (MySQL Connector)
  - PyJWT (JWT Auth)
  - Werkzeug (Secure Password Hashing)
- **Database**:
  - MySQL 8.0+ (with automatic zero-config SQLite fallback for instant local testing)
- **Testing & Quality Assurance**:
  - Pytest (10 comprehensive test cases)
- **DevOps & CI**:
  - Git & GitHub Actions CI (`.github/workflows/tests.yml`)

---

## 3. User Roles & Capabilities

| Role | Core Capabilities |
| :--- | :--- |
| **Reporter** | Register, log in, file bug tickets with titles, categories, severities, descriptions, and screenshots; track own reported bugs; add comments. |
| **Developer** | Log in, review assigned bugs, move bugs to `IN PROGRESS`, mark fixed bugs as `RESOLVED` with mandatory resolution notes, add comments. |
| **Admin** | Log in, oversee all bugs, assign bugs to developers, manage staff roles (Reporter / Developer / Admin), verify fixes, transition bugs to `CLOSED`, monitor executive stats. |

---

## 4. Defect Status Workflow

```
[ OPEN ]  ----(Developer starts working)---->  [ IN PROGRESS ]
                                                      |
                                             (Developer fixes defect &
                                              attaches resolution notes)
                                                      |
                                                      v
[ CLOSED ] <---(Admin verifies fix & closes)--- [ RESOLVED ]
```

---

## 5. MySQL Database Structure

1. **`users`**:
   - `user_id` (PK, AUTO_INCREMENT)
   - `name` (VARCHAR)
   - `email` (VARCHAR, UNIQUE)
   - `password_hash` (VARCHAR)
   - `role` (ENUM / VARCHAR: `reporter`, `developer`, `admin`)
   - `created_at` (DATETIME)
2. **`bugs`**:
   - `bug_id` (PK, AUTO_INCREMENT)
   - `title` (VARCHAR)
   - `description` (TEXT)
   - `category` (VARCHAR)
   - `severity` (VARCHAR: `Low`, `Medium`, `High`, `Critical`)
   - `status` (VARCHAR: `OPEN`, `IN PROGRESS`, `RESOLVED`, `CLOSED`)
   - `reporter_id` (FK -> `users.user_id`)
   - `assigned_developer_id` (FK -> `users.user_id`, NULLABLE)
   - `screenshot_path` (VARCHAR, NULLABLE)
   - `created_at` (DATETIME)
   - `updated_at` (DATETIME)
3. **`bug_assignments`**:
   - `assignment_id` (PK, AUTO_INCREMENT)
   - `bug_id` (FK -> `bugs.bug_id`)
   - `developer_id` (FK -> `users.user_id`)
   - `assigned_by` (FK -> `users.user_id`)
   - `assigned_at` (DATETIME)
4. **`comments`**:
   - `comment_id` (PK, AUTO_INCREMENT)
   - `bug_id` (FK -> `bugs.bug_id`)
   - `user_id` (FK -> `users.user_id`)
   - `comment_text` (TEXT)
   - `created_at` (DATETIME)
5. **`activity_logs`**:
   - `log_id` (PK, AUTO_INCREMENT)
   - `bug_id` (FK -> `bugs.bug_id`)
   - `user_id` (FK -> `users.user_id`)
   - `action` (VARCHAR)
   - `old_value` (VARCHAR)
   - `new_value` (VARCHAR)
   - `created_at` (DATETIME)

---

## 6. Installation & Execution Guide

### Prerequisites
- Node.js (v18+) and npm
- Python (v3.10+)
- MySQL Server (Optional: if MySQL is not running locally, the system automatically falls back to SQLite so you can test immediately).

### Backend Setup
1. Open terminal and navigate to `backend`:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment (optional but recommended):
   ```bash
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure database credentials in `.env` (or copy from `.env.example`):
   ```env
   PORT=5000
   SECRET_KEY=bugtrack-secret-key-heist-bourbon
   JWT_SECRET_KEY=jwt-secret-key-bugtrack-luxury-opera
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=bugtrack_db
   ```
5. Run the backend server:
   ```bash
   python run.py
   ```
   *The backend starts at `http://localhost:5000` and automatically pre-seeds default demo credentials.*

### Frontend Setup
1. In a new terminal window, navigate to `frontend`:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The application will be accessible at `http://localhost:5173`.*

---

## 7. Pre-Seeded Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@bugtrack.com` | `Admin@123` |
| **Developer** | `dev@bugtrack.com` | `Dev@123` |
| **Reporter** | `reporter@bugtrack.com` | `Reporter@123` |

---

## 8. Running Automated Unit Tests

BugTrack includes 10 isolated Pytest test cases validating end-to-end functionality:
1. Successful registration
2. Duplicate email rejection
3. Successful JWT login
4. Invalid credentials handling
5. Bug creation
6. Viewing bugs
7. Bug assignment by Admin
8. Unauthorized role access prevention
9. Full status workflow progression (`OPEN` -> `IN PROGRESS` -> `RESOLVED` -> `CLOSED`)
10. Comment creation and linking

To execute tests:
```bash
cd backend
python -m pytest tests/test_api.py -v
```

---

## 9. GitHub Actions Continuous Integration (CI)

The CI workflow is configured at `.github/workflows/tests.yml`. On every `push` and `pull_request` to `main` or `master`, the workflow:
1. Spins up an Ubuntu Linux runner.
2. Checks out repository code.
3. Configures Python 3.11 with pip caching.
4. Installs `backend/requirements.txt`.
5. Executes the 10 Pytest tests in an isolated in-memory fixture.
6. Reports build badge pass/fail status.

---

## 10. 2–3 Minute Presentation Script

> **Speaker**: "Good morning evaluators. Today I present **BugTrack**, an Agile Bug Tracking and Management System engineered as my Software Engineering internship project."
>
> 1. **Theme & Brand**: "Notice the visual identity: we crafted a private operations dashboard featuring warm ivory, deep burgundy, and muted antique gold, providing a calm, executive experience."
> 2. **Roles & Permissions**: "BugTrack enforces 3 strict roles: Reporters submit issues, Developers remediate them, and Admins supervise assignments and closures. These permissions are guarded strictly on the Flask REST API."
> 3. **Reporting a Bug**: "When a Reporter logs in, they can file an incident report with severity, category, markdown description, and diagnostic screenshot evidence."
> 4. **Assignment & Status Progression**: "The Admin assigns the ticket to a developer from the dashboard. The developer logs in, moves the ticket to 'In Progress', applies the fix, and marks it 'Resolved' while entering code resolution notes."
> 5. **Closure & Dashboard**: "The Admin verifies the fix and transitions the status to 'Closed'. The main dashboard reflects live counts, severity breakdowns, and activity audit logs."
> 6. **Testing & CI**: "The project includes 10 automated unit tests using Pytest and a GitHub Actions workflow that executes the test suite on every code push. Thank you!"

---

## 11. Screenshots

| Login (role tabs + demo credentials) | Executive dashboard |
| :-- | :-- |
| ![](docs/screenshots/01-login.png) | ![](docs/screenshots/02-dashboard.png) |

| Bug registry with filters | Ticket detail: evidence, discussion, workflow, history |
| :-- | :-- |
| ![](docs/screenshots/03-bugs-list.png) | ![](docs/screenshots/04-bug-detail.png) |

| Report a defect | User management & role changes |
| :-- | :-- |
| ![](docs/screenshots/06-report-bug.png) | ![](docs/screenshots/05-users.png) |

Full-size images are in [`docs/screenshots/`](docs/screenshots); the submission copy (report + demo video) is in `Rethika - BugTracker/`.

---

## 12. Public demo deployment

The live demo at https://bugtrack-ab9lyz.freebuff.site is the same React build talking to the same REST contract, because the static host cannot run Python or MySQL. The API is implemented for Cloudflare Workers on **D1** (SQL) and **R2** (screenshot storage) from the compiled `frontend/dist`:

- `server/index.js` — Worker implementation of the REST contract (auth, RBAC, bugs, assignment, workflow, comments, dashboard, uploads) with lazy schema creation and demo seeding.
- `deploy.manifest.json` — deployment manifest (`entrypoint: index.js`, assets `frontend/dist`, SPA fallback).
- `server/wrangler.toml` — local Wrangler configuration (local D1 `DB`, R2 `FILES`) used for pre-deployment testing in workerd.
- The Flask + MySQL implementation in `backend/` remains the primary codebase and is what the Pytest suite and CI exercise.
- The frontend calls the relative base `/api` (`VITE_API_URL` overrides it) and screenshot URLs are stored relatively, so one build works behind the Vite proxy and on the deployed origin.
