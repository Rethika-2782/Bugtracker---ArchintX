# User Stories & Agile Sprint Backlog
## Project: BugTrack

### 1. Agile Sprint Strategy
The project is executed across two concentrated Agile sprints:
- **Sprint 1 (Foundations & Submission)**: Requirement analysis, database schema, UML modeling, JWT authentication, and bug reporting with evidence upload.
- **Sprint 2 (Orchestration & Assurance)**: Developer status transitions, admin assignment, activity logging, comments, automated Pytest test suite, and CI pipeline.

---

### 2. User Stories by Role

#### A. Reporter User Stories
- **US-REP-01**: *As a Reporter*, I want to register and sign in securely so that my bug reports are attributed to my identity.
- **US-REP-02**: *As a Reporter*, I want to submit a detailed bug report with title, description, category, and severity so that developers have clear context.
- **US-REP-03**: *As a Reporter*, I want to upload a screenshot so that visual errors and crashes can be easily diagnosed.
- **US-REP-04**: *As a Reporter*, I want to view all bugs submitted by me so that I can track their resolution status.
- **US-REP-05**: *As a Reporter*, I want to post comments on my bugs so that I can provide extra reproduction details requested by developers.

#### B. Developer User Stories
- **US-DEV-01**: *As a Developer*, I want to view all bugs assigned to me so that I can prioritize my daily workflow.
- **US-DEV-02**: *As a Developer*, I want to change a bug status from `OPEN` to `IN PROGRESS` when I begin fixing it.
- **US-DEV-03**: *As a Developer*, I want to mark a bug as `RESOLVED` and document resolution notes so that QA/Admin know what code change was applied.
- **US-DEV-04**: *As a Developer*, I want to review activity history and post comments on tickets to communicate with the reporter.

#### C. Admin User Stories
- **US-ADMIN-01**: *As an Admin*, I want an executive dashboard with live counts of total, open, in progress, resolved, and closed bugs.
- **US-ADMIN-02**: *As an Admin*, I want to view all users and adjust their roles (Reporter, Developer, Admin) to manage team permissions.
- **US-ADMIN-03**: *As an Admin*, I want to assign bugs to specific developers to balance workload.
- **US-ADMIN-04**: *As an Admin*, I want to verify fixed bugs and mark them as `CLOSED` to complete the defect lifecycle.
