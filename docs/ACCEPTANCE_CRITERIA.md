# Acceptance Criteria
## Project: BugTrack – Agile Bug Tracking System

### 1. Authentication & Security
- **AC-AUTH-01**: Submitting the registration form with unique email, valid name, and password creates a user record and responds with HTTP 201 and a valid JWT token.
- **AC-AUTH-02**: Attempting registration with an existing email address fails with HTTP 409 and error message "User with this email already exists".
- **AC-AUTH-03**: Submitting valid credentials to `/api/auth/login` returns HTTP 200 with JWT token and user profile object.
- **AC-AUTH-04**: Submitting invalid credentials to `/api/auth/login` returns HTTP 401 with "Invalid email or password".

### 2. Bug Reporting & Creation
- **AC-BUG-01**: Submitting a bug report with non-empty Title, Category, Severity (Low, Medium, High, Critical), and Description stores the bug with initial status `OPEN` and creates an initial `ActivityLog` entry.
- **AC-BUG-02**: If an image is attached, it is saved in the server's uploads folder and accessible via `/api/bugs/uploads/<filename>`.
- **AC-BUG-03**: Non-image file extensions are rejected.

### 3. Role-Based Workflow & Transitions
- **AC-WORKFLOW-01**: Only an Admin can assign a bug to a developer via `POST /api/bugs/:id/assign`. Non-admin requests receive HTTP 403 Forbidden.
- **AC-WORKFLOW-02**: An assigned Developer can update status from `OPEN` $\rightarrow$ `IN PROGRESS`, and from `IN PROGRESS` $\rightarrow$ `RESOLVED`.
- **AC-WORKFLOW-03**: Marking a bug as `RESOLVED` records resolution notes as a comment and logs the status mutation.
- **AC-WORKFLOW-04**: Only an Admin can transition a bug to `CLOSED`.
- **AC-WORKFLOW-05**: Reporters are prohibited from directly modifying bug statuses; attempts return HTTP 403.

### 4. Search & Filters
- **AC-FILTER-01**: Querying `/api/bugs?status=OPEN` returns only bugs whose status is `OPEN`.
- **AC-FILTER-02**: Querying `/api/bugs?search=<keyword>` performs a case-insensitive search across bug title and description.

### 5. Comments & History
- **AC-COMM-01**: Any authenticated user authorized to view the bug can submit a comment via `POST /api/bugs/:id/comments`.
- **AC-COMM-02**: Each comment and status modification is captured in `ActivityLog` with timestamp and user details.
