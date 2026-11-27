# Entity Relationship (ER) Diagram
## Project: BugTrack Database Schema

```mermaid
erDiagram
    USERS ||--o{ BUGS : "reports (reporter_id)"
    USERS ||--o{ BUGS : "assigned_to (assigned_developer_id)"
    USERS ||--o{ COMMENTS : "authors"
    USERS ||--o{ ACTIVITY_LOGS : "triggers"
    USERS ||--o{ BUG_ASSIGNMENTS : "assigned_to (developer_id)"
    USERS ||--o{ BUG_ASSIGNMENTS : "assigned_by"
    
    BUGS ||--o{ COMMENTS : "contains"
    BUGS ||--o{ ACTIVITY_LOGS : "has"
    BUGS ||--o{ BUG_ASSIGNMENTS : "has"

    USERS {
        int user_id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role "reporter | developer | admin"
        datetime created_at
    }

    BUGS {
        int bug_id PK
        varchar title
        text description
        varchar category
        varchar severity "Low | Medium | High | Critical"
        varchar status "OPEN | IN PROGRESS | RESOLVED | CLOSED"
        int reporter_id FK
        int assigned_developer_id FK
        varchar screenshot_path
        datetime created_at
        datetime updated_at
    }

    BUG_ASSIGNMENTS {
        int assignment_id PK
        int bug_id FK
        int developer_id FK
        int assigned_by FK
        datetime assigned_at
    }

    COMMENTS {
        int comment_id PK
        int bug_id FK
        int user_id FK
        text comment_text
        datetime created_at
    }

    ACTIVITY_LOGS {
        int log_id PK
        int bug_id FK
        int user_id FK
        varchar action
        varchar old_value
        varchar new_value
        datetime created_at
    }
```
